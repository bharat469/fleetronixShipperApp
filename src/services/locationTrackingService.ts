import { Platform, PermissionsAndroid } from 'react-native';

export interface GeoPosition {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number | null;
  heading?: number | null;
  speed?: number | null;
  timestamp?: number;
}

export type LocationSuccessCallback = (position: GeoPosition) => void;
export type LocationErrorCallback = (error: { code: number; message: string }) => void;

// Dynamic loader for react-native-geolocation-service to ensure resilience
let Geolocation: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const GeoModule = require('react-native-geolocation-service');
  Geolocation = GeoModule.default || GeoModule;
} catch (_e) {
  Geolocation = null;
}

class LocationTrackingService {
  private watchId: number | null = null;
  private activeTripId: string | null = null;
  private lastKnownPosition: GeoPosition | null = null;
  private isTracking = false;

  /**
   * Request native location permissions for Android and iOS.
   */
  public async requestLocationPermission(): Promise<boolean> {
    try {
      if (Platform.OS === 'ios') {
        if (!Geolocation) return false;
        const auth = await Geolocation.requestAuthorization('whenInUse');
        return auth === 'granted';
      }

      if (Platform.OS === 'android') {
        const fineLocationGranted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'Shipper/Transporter App requires location access for live route tracking.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );

        if (fineLocationGranted === PermissionsAndroid.RESULTS.GRANTED) {
          return true;
        }

        const coarseLocationGranted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION
        );
        return coarseLocationGranted === PermissionsAndroid.RESULTS.GRANTED;
      }

      return false;
    } catch (_err) {
      return false;
    }
  }

  /**
   * Get current device position once.
   */
  public async getCurrentPosition(
    onSuccess: LocationSuccessCallback,
    onError?: LocationErrorCallback
  ): Promise<void> {
    const hasPermission = await this.requestLocationPermission();
    if (!hasPermission) {
      onError?.({ code: 1, message: 'Location permission denied' });
      return;
    }

    if (!Geolocation) {
      onError?.({ code: 2, message: 'Geolocation module not available' });
      return;
    }

    Geolocation.getCurrentPosition(
      (position: any) => {
        const geoPos: GeoPosition = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          altitude: position.coords.altitude,
          heading: position.coords.heading,
          speed: position.coords.speed,
          timestamp: position.timestamp,
        };
        this.lastKnownPosition = geoPos;
        onSuccess(geoPos);
      },
      (error: any) => {
        onError?.({ code: error.code, message: error.message });
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
        distanceFilter: 10,
        forceRequestLocation: true,
      }
    );
  }

  /**
   * Start watching device location for an active trip.
   * Cleans up any prior watcher before initiating.
   */
  public async startTripTracking(
    tripId: string,
    onLocationUpdate: LocationSuccessCallback,
    onError?: LocationErrorCallback
  ): Promise<boolean> {
    if (!tripId) return false;

    // If already tracking this exact trip, do not duplicate watcher
    if (this.isTracking && this.activeTripId === tripId && this.watchId !== null) {
      return true;
    }

    // Stop any existing tracking
    this.stopTripTracking();

    const hasPermission = await this.requestLocationPermission();
    if (!hasPermission) {
      onError?.({ code: 1, message: 'Location permission denied for trip tracking.' });
      return false;
    }

    if (!Geolocation) {
      onError?.({ code: 2, message: 'Geolocation service unavailable.' });
      return false;
    }

    this.activeTripId = tripId;
    this.isTracking = true;

    try {
      this.watchId = Geolocation.watchPosition(
        (position: any) => {
          // Guard: If trip changed while watcher fired, ignore stale update
          if (this.activeTripId !== tripId) return;

          const geoPos: GeoPosition = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            altitude: position.coords.altitude,
            heading: position.coords.heading,
            speed: position.coords.speed,
            timestamp: position.timestamp,
          };

          this.lastKnownPosition = geoPos;
          onLocationUpdate(geoPos);
        },
        (error: any) => {
          onError?.({ code: error.code, message: error.message });
        },
        {
          enableHighAccuracy: true,
          distanceFilter: 10, // Minimum 10 meters change
          interval: 5000, // Android interval 5 seconds
          fastestInterval: 2500,
          showsBackgroundLocationIndicator: true,
        }
      );
      return true;
    } catch (_err) {
      this.isTracking = false;
      this.activeTripId = null;
      return false;
    }
  }

  /**
   * Stop active trip location tracking and clear watchers.
   */
  public stopTripTracking(): void {
    if (this.watchId !== null && Geolocation) {
      try {
        Geolocation.clearWatch(this.watchId);
      } catch (_e) {}
    }
    this.watchId = null;
    this.activeTripId = null;
    this.isTracking = false;
  }

  public getActiveTripId(): string | null {
    return this.activeTripId;
  }

  public getLastKnownPosition(): GeoPosition | null {
    return this.lastKnownPosition;
  }

  public isLocationTrackingActive(): boolean {
    return this.isTracking;
  }
}

export const locationTrackingService = new LocationTrackingService();
export default locationTrackingService;
