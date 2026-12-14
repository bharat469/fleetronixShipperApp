import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Image,
} from 'react-native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  TruckIcon,
  PhoneIcon,
  ChatsIcon,
} from '../../helpers';
import { ENV } from '../../config/env';
import { ActiveShipmentCardViewModel, ActiveShipmentViewModel } from '../../api/types/shipments';
import { extractShipmentCoordinates } from '../../services/getShipmentProgress';
import { getTripTrackingMode } from '../../services/tripStatusGuard';
import { PickupMarker, DeliveryMarker, DriverMarker } from './TripMapMarkers';
import { MobileMapViewProps, RouteStats } from '../../types/map';

// Safe Dynamic Loading of react-native-maps for TurboModule resilience
let NativeMapView: any = null;
let NativePolyline: any = null;
let NativeProviderGoogle: any = null;
let isNativeMapAvailable = false;

try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const RNMaps = require('react-native-maps');
  NativeMapView = RNMaps.default || RNMaps.MapView || RNMaps;
  NativePolyline = RNMaps.Polyline;
  NativeProviderGoogle = RNMaps.PROVIDER_GOOGLE;
  if (NativeMapView) {
    isNativeMapAvailable = true;
  }
} catch (_err) {
  isNativeMapAvailable = false;
}

// Safe Dynamic Loading of react-native-maps-directions
let NativeMapViewDirections: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const Directions = require('react-native-maps-directions');
  NativeMapViewDirections = Directions.default || Directions;
} catch (_err) {
  NativeMapViewDirections = null;
}

/**
 * Decodes an encoded Google Maps Polyline string into an array of {latitude, longitude} coordinates.
 */
function decodePolyline(encoded: string): { latitude: number; longitude: number }[] {
  const points: { latitude: number; longitude: number }[] = [];
  let index = 0;
  const len = encoded.length;
  let lat = 0;
  let lng = 0;

  while (index < len) {
    let b: number;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push({
      latitude: lat / 1e5,
      longitude: lng / 1e5,
    });
  }
  return points;
}

export const MobileMapView: React.FC<MobileMapViewProps> = ({
  shipments,
  initialSelectedShipmentId,
  onReportBreakdown,
  onPlanHandover,
  onDocuments,
  onSelectShipment,
  style,
}) => {
  const mapRef = useRef<any>(null);
  const scrollViewRef = useRef<any>(null);

  // Selected shipment state
  const [selectedShipment, setSelectedShipment] = useState<
    ActiveShipmentCardViewModel | ActiveShipmentViewModel | any | null
  >(() => {
    if (!shipments || shipments.length === 0) return null;
    if (initialSelectedShipmentId) {
      const match = shipments.find((s) => s.id === initialSelectedShipmentId);
      if (match) return match;
    }
    return shipments[0];
  });

  // Track state for directions distance & ETA from MapViewDirections or backend
  const [, setRouteInfo] = useState<RouteStats>({});
  const [directionsError, setDirectionsError] = useState(false);
  const [roadPolylinePoints, setRoadPolylinePoints] = useState<{ latitude: number; longitude: number }[]>([]);

  // Update selected shipment if shipments list changes or initialSelectedShipmentId updates
  useEffect(() => {
    if (initialSelectedShipmentId) {
      const match = shipments.find((s) => s.id === initialSelectedShipmentId);
      if (match) {
        setSelectedShipment(match);
        return;
      }
    }
    if (shipments.length > 0 && (!selectedShipment || !shipments.some((s) => s.id === selectedShipment.id))) {
      setSelectedShipment(shipments[0]);
    }
  }, [shipments, initialSelectedShipmentId]);

  // Extract coordinates for the currently selected shipment
  const coords = selectedShipment
    ? extractShipmentCoordinates(selectedShipment.raw || selectedShipment)
    : null;

  const hasSourceCoords = coords?.srcLat != null && coords?.srcLng != null;
  const hasDestCoords = coords?.destLat != null && coords?.destLng != null;
  const hasDriverCoords = coords?.curLat != null && coords?.curLng != null;

  const originCoord = hasSourceCoords
    ? { latitude: coords!.srcLat!, longitude: coords!.srcLng! }
    : null;
  const destCoord = hasDestCoords
    ? { latitude: coords!.destLat!, longitude: coords!.destLng! }
    : null;
  const driverCoord = hasDriverCoords
    ? { latitude: coords!.curLat!, longitude: coords!.curLng! }
    : null;

  const { isAwaitingStart, canTrackLive } = getTripTrackingMode(selectedShipment);

  // Only render driver marker when live tracking is valid and real coordinates exist
  const showDriverMarker = canTrackLive && driverCoord !== null && !isAwaitingStart;

  // Focus map on the full route with comfortable padding
  const focusFullRoute = useCallback(
    (customPoints?: { latitude: number; longitude: number }[]) => {
      if (!mapRef.current) return;

      const points: { latitude: number; longitude: number }[] = [];
      if (customPoints && customPoints.length > 0) {
        points.push(...customPoints);
      } else if (roadPolylinePoints.length > 0) {
        points.push(...roadPolylinePoints);
      } else {
        if (originCoord) points.push(originCoord);
        if (destCoord) points.push(destCoord);
        if (showDriverMarker && driverCoord) points.push(driverCoord);
      }

      if (points.length >= 2) {
        try {
          mapRef.current.fitToCoordinates(points, {
            edgePadding: { top: mvs(35), right: ms(35), bottom: mvs(35), left: ms(35) },
            animated: true,
          });
        } catch (_e) {
          let minLat = points[0].latitude;
          let maxLat = points[0].latitude;
          let minLng = points[0].longitude;
          let maxLng = points[0].longitude;
          points.forEach((p) => {
            minLat = Math.min(minLat, p.latitude);
            maxLat = Math.max(maxLat, p.latitude);
            minLng = Math.min(minLng, p.longitude);
            maxLng = Math.max(maxLng, p.longitude);
          });
          const midLat = (minLat + maxLat) / 2;
          const midLng = (minLng + maxLng) / 2;
          const deltaLat = Math.max(Math.abs(maxLat - minLat) * 1.4, 0.05);
          const deltaLng = Math.max(Math.abs(maxLng - minLng) * 1.4, 0.05);
          mapRef.current.animateToRegion(
            {
              latitude: midLat,
              longitude: midLng,
              latitudeDelta: deltaLat,
              longitudeDelta: deltaLng,
            },
            500
          );
        }
      } else if (points.length === 1) {
        try {
          mapRef.current.animateToRegion(
            {
              latitude: points[0].latitude,
              longitude: points[0].longitude,
              latitudeDelta: 0.06,
              longitudeDelta: 0.06,
            },
            500
          );
        } catch (_e) {}
      }
    },
    [originCoord, destCoord, showDriverMarker, driverCoord, roadPolylinePoints]
  );

  // Handle shipment selection: Focus Map and Scroll to top
  const handleSelectShipment = useCallback(
    (item: any) => {
      setSelectedShipment(item);
      onSelectShipment?.(item);

      // Auto-scroll the page to top so the map card above is in full view
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });

      // Calculate coordinates for newly selected shipment and fit map immediately
      const itemCoords = extractShipmentCoordinates(item.raw || item);
      const newOrigin =
        itemCoords?.srcLat != null && itemCoords?.srcLng != null
          ? { latitude: itemCoords.srcLat, longitude: itemCoords.srcLng }
          : null;
      const newDest =
        itemCoords?.destLat != null && itemCoords?.destLng != null
          ? { latitude: itemCoords.destLat, longitude: itemCoords.destLng }
          : null;

      if (newOrigin && newDest) {
        focusFullRoute([newOrigin, newDest]);
      }
    },
    [onSelectShipment, focusFullRoute]
  );

// Memory cache for road polyline directions to avoid duplicate Google API hits
const directionsCache = new Map<string, { decoded: { latitude: number; longitude: number }[]; distance?: string; duration?: string }>();

  // Fetch road directions polyline from Google Directions API with caching and abort on unmount
  useEffect(() => {
    if (!originCoord || !destCoord || !ENV.GOOGLE_MAPS_API_KEY) {
      setRoadPolylinePoints([]);
      return;
    }

    const cacheKey = `${originCoord.latitude.toFixed(4)},${originCoord.longitude.toFixed(4)}->${destCoord.latitude.toFixed(4)},${destCoord.longitude.toFixed(4)}`;

    if (directionsCache.has(cacheKey)) {
      const cached = directionsCache.get(cacheKey)!;
      setRoadPolylinePoints(cached.decoded);
      if (cached.distance || cached.duration) {
        setRouteInfo({
          distance: cached.distance,
          duration: cached.duration,
        });
      }
      focusFullRoute(cached.decoded);
      return;
    }

    let isMounted = true;
    const abortController = new AbortController();

    const fetchDirections = async () => {
      try {
        const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${originCoord.latitude},${originCoord.longitude}&destination=${destCoord.latitude},${destCoord.longitude}&mode=driving&key=${ENV.GOOGLE_MAPS_API_KEY}`;
        const response = await fetch(url, { signal: abortController.signal });
        const data = await response.json();

        if (data.status === 'OK' && data.routes && data.routes.length > 0) {
          const route = data.routes[0];
          const overviewPolyline = route.overview_polyline?.points;
          let decoded: { latitude: number; longitude: number }[] = [];
          if (overviewPolyline) {
            decoded = decodePolyline(overviewPolyline);
          }

          let dist: string | undefined;
          let dur: string | undefined;
          if (route.legs && route.legs.length > 0) {
            const leg = route.legs[0];
            dist = leg.distance?.text;
            dur = leg.duration?.text;
          }

          directionsCache.set(cacheKey, {
            decoded,
            distance: dist,
            duration: dur,
          });

          if (isMounted) {
            if (decoded.length > 0) {
              setRoadPolylinePoints(decoded);
              focusFullRoute(decoded);
            }
            if (dist || dur) {
              setRouteInfo({
                distance: dist,
                duration: dur,
              });
            }
          }
        }
      } catch (_err) {
        // Fallback to direct NativeMapViewDirections or straight polyline
      }
    };

    fetchDirections();

    return () => {
      isMounted = false;
      abortController.abort();
    };
  }, [originCoord?.latitude, originCoord?.longitude, destCoord?.latitude, destCoord?.longitude, focusFullRoute]);

  // Trigger fit whenever active shipment coordinates change
  useEffect(() => {
    setRouteInfo({});
    setDirectionsError(false);
    const timer = setTimeout(() => {
      focusFullRoute();
    }, 300);
    return () => clearTimeout(timer);
  }, [selectedShipment?.id]);

  // Zoom controls
  const handleZoomIn = () => {
    try {
      mapRef.current?.getCamera?.().then((camera: any) => {
        if (camera && camera.zoom !== undefined) {
          mapRef.current?.animateCamera({ zoom: camera.zoom + 1 }, { duration: 250 });
        }
      });
    } catch (_e) {}
  };

  const handleZoomOut = () => {
    try {
      mapRef.current?.getCamera?.().then((camera: any) => {
        if (camera && camera.zoom !== undefined) {
          mapRef.current?.animateCamera({ zoom: camera.zoom - 1 }, { duration: 250 });
        }
      });
    } catch (_e) {}
  };

  const handleCall = (phone?: string) => {
    if (phone) {
      Linking.openURL(`tel:${phone}`).catch(() => {});
    }
  };

  const initialRegion = originCoord
    ? {
        latitude: originCoord.latitude,
        longitude: originCoord.longitude,
        latitudeDelta: 0.25,
        longitudeDelta: 0.25,
      }
    : {
        latitude: 19.076,
        longitude: 72.8777,
        latitudeDelta: 0.5,
        longitudeDelta: 0.5,
      };

  return (
    <ScrollView
      ref={scrollViewRef}
      style={[styles.container, style]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Rounded Top Map Card */}
      <View style={styles.mapCard}>
        {isNativeMapAvailable && NativeMapView ? (
          <NativeMapView
            ref={mapRef}
            provider={NativeProviderGoogle}
            style={StyleSheet.absoluteFill}
            initialRegion={initialRegion}
            showsUserLocation={false}
            showsCompass={false}
            showsScale={false}
            toolbarEnabled={false}
          >
            {/* Pickup Marker */}
            {originCoord && (
              <PickupMarker
                coordinate={originCoord}
                title={`Pickup: ${selectedShipment?.source || ''}`}
              />
            )}

            {/* Delivery Marker */}
            {destCoord && (
              <DeliveryMarker
                coordinate={destCoord}
                title={`Delivery: ${selectedShipment?.destination || ''}`}
              />
            )}

            {/* Live Driver Marker */}
            {showDriverMarker && driverCoord && (
              <DriverMarker
                coordinate={driverCoord}
                title={`Driver: ${selectedShipment?.driver?.name || 'In Transit'}`}
              />
            )}

            {/* Decoded Road Following Driving Route Polyline */}
            {roadPolylinePoints.length > 0 && NativePolyline ? (
              <NativePolyline
                coordinates={roadPolylinePoints}
                strokeColor="#8B5CF6"
                strokeWidth={4.5}
                lineCap="round"
                lineJoin="round"
              />
            ) : originCoord && destCoord && ENV.GOOGLE_MAPS_API_KEY && !directionsError && NativeMapViewDirections ? (
              <NativeMapViewDirections
                origin={originCoord}
                destination={destCoord}
                apikey={ENV.GOOGLE_MAPS_API_KEY}
                mode="DRIVING"
                precision="high"
                strokeWidth={4.5}
                strokeColor="#8B5CF6"
                optimizeWaypoints={true}
                onReady={(result: any) => {
                  setRouteInfo({
                    distance: `${result.distance.toFixed(1)} km`,
                    duration: `${Math.round(result.duration)} mins`,
                  });
                }}
                onError={() => {
                  setDirectionsError(true);
                }}
              />
            ) : originCoord && destCoord && NativePolyline ? (
              <NativePolyline
                coordinates={[originCoord, destCoord]}
                strokeColor="#8B5CF6"
                strokeWidth={4}
              />
            ) : null}
          </NativeMapView>
        ) : (
          /* Clean Stylized Canvas Fallback */
          <View style={styles.canvasContainer}>
            <View style={styles.canvasCurvedRoad} />
            <View style={styles.canvasCurvedRoadDotted} />
          </View>
        )}

        {/* Top-Left Floating Origin Pill */}
        {selectedShipment && (
          <View style={styles.mapTopPill}>
            <View style={styles.greenDotPill} />
            <View style={styles.pillTextCol}>
              <Text style={styles.pillMainText} numberOfLines={1}>
                {selectedShipment.source || 'Origin'}
              </Text>
              <Text style={styles.pillSubText} numberOfLines={1}>
                {selectedShipment.originDetail?.dateTime ||
                  (selectedShipment as any).source_address ||
                  'Pickup Location'}
              </Text>
            </View>
          </View>
        )}

        {/* Bottom-Right Floating Destination Pill */}
        {selectedShipment && (
          <View style={styles.mapBottomPill}>
            <View style={styles.redDotPill} />
            <View style={styles.pillTextCol}>
              <Text style={styles.pillMainText} numberOfLines={1}>
                {selectedShipment.destination || 'Destination'}
              </Text>
              <Text style={styles.pillSubText} numberOfLines={1}>
                {selectedShipment.destinationDetail?.eta ||
                  (selectedShipment as any).destination_address ||
                  'Delivery Location'}
              </Text>
            </View>
          </View>
        )}

        {/* Top-Right Zoom In / Zoom Out Controls */}
        <View style={styles.mapZoomControls}>
          <TouchableOpacity
            style={styles.zoomBtn}
            activeOpacity={0.7}
            onPress={handleZoomIn}
          >
            <Text style={styles.zoomBtnText}>＋</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.zoomBtn}
            activeOpacity={0.7}
            onPress={handleZoomOut}
          >
            <Text style={styles.zoomBtnText}>－</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. ONGOING DELIVERY Section Header */}
      <Text style={styles.sectionHeaderTitle}>ONGOING DELIVERY</Text>

      {/* 3. List of Delivery Cards matching the Reference Screenshot */}
      <View style={styles.cardsListContainer}>
        {shipments.map((item: ActiveShipmentCardViewModel | ActiveShipmentViewModel | any, index: number) => {
          const isSelected = item.id === selectedShipment?.id;
          const shipmentNo = item.lrNumber || item.load_number || item.id || `LR-${index + 1000}`;
          const categoryName = item.category || item.material || (item as any).load?.material || 'General Cargo';
          const vehicleNo =
            item.vehicle?.number ||
            item.vehicle_registration_no ||
            item.vehicle_number ||
            'Vehicle Assigned';
          const driverName = item.driver?.name || 'Driver Assigned';
          const companyName = item.shipper?.company || item.company || 'Consignment';
          const driverPhone = item.driver?.phone || '';
          const isClient = !item.driver?.name && Boolean(item.shipper?.company);

          const srcCity = item.source || 'Origin';
          const srcAddr =
            item.originDetail?.dateTime ||
            item.source_address ||
            'Pickup Location';

          const destCity = item.destination || 'Destination';
          const destAddr =
            item.destinationDetail?.eta ||
            item.destination_address ||
            'Delivery Location';

          return (
            <TouchableOpacity
              key={`${item.id || 'shipment'}-${item.lrNumber || ''}-${index}`}
              style={[
                styles.deliveryCard,
                isSelected ? styles.deliveryCardSelected : styles.deliveryCardUnselected,
              ]}
              activeOpacity={0.9}
              onPress={() => handleSelectShipment(item)}
            >
              {/* Top Row: Shipment Number + Category + Truck Box */}
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardHeaderLeft}>
                  <Text style={styles.shipmentNumberLabel}>SHIPMENT NUMBER</Text>
                  <Text style={styles.shipmentNumberText} numberOfLines={1}>
                    {shipmentNo}
                  </Text>
                  <View style={styles.categoryBadge}>
                    <Text style={styles.categoryBadgeText} numberOfLines={1}>
                      {categoryName}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardHeaderRight}>
                  <View style={styles.truckIconBox}>
                    <TruckIcon width={ms(18)} height={mvs(18)} color="#475569" />
                  </View>
                  <Text style={styles.vehicleRegText} numberOfLines={1}>
                    {vehicleNo}
                  </Text>
                </View>
              </View>

              {/* Middle Section: Route Timeline */}
              <View style={styles.routeTimelineSection}>
                {/* Origin */}
                <View style={styles.routeTimelineRow}>
                  <View style={styles.originGreenDot} />
                  <View style={styles.routeTextGroup}>
                    <Text style={styles.routeCityTitle} numberOfLines={1}>
                      {srcCity}
                    </Text>
                    <Text style={styles.routeAddressText} numberOfLines={1}>
                      {srcAddr}
                    </Text>
                  </View>
                </View>

                {/* Vertical Dotted Track Line */}
                <View style={styles.timelineDottedLine} />

                {/* Destination */}
                <View style={styles.routeTimelineRow}>
                  <View style={styles.destRedDot} />
                  <View style={styles.routeTextGroup}>
                    <Text style={styles.routeCityTitle} numberOfLines={1}>
                      {destCity}
                    </Text>
                    <Text style={styles.routeAddressText} numberOfLines={1}>
                      {destAddr}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Bottom Row: Driver / Client Profile + Action Buttons */}
              <View style={styles.driverClientRow}>
                <View style={styles.profileLeftCol}>
                  <View style={styles.avatarCircle}>
                    <Text style={styles.avatarInitial}>
                      {(isClient ? companyName : driverName).charAt(0).toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.profileInfoCol}>
                    <Text style={styles.roleLabel}>{isClient ? 'Client' : 'Driver'}</Text>
                    <Text style={styles.personName} numberOfLines={1}>
                      {isClient ? companyName : driverName}
                    </Text>
                    <Text style={styles.companySubtext} numberOfLines={1}>
                      {companyName}
                    </Text>
                  </View>
                </View>

                <View style={styles.actionButtonsRight}>
                  {/* Direct Call Button */}
                  <TouchableOpacity
                    style={styles.circleActionBtn}
                    activeOpacity={0.7}
                    onPress={() => handleCall(driverPhone)}
                  >
                    <PhoneIcon width={ms(16)} height={mvs(16)} color="#E11D48" />
                  </TouchableOpacity>

                  {/* Chat Button with Notification Dot */}
                  <TouchableOpacity
                    style={styles.circleActionBtn}
                    activeOpacity={0.7}
                    onPress={() => onDocuments?.(item)}
                  >
                    <ChatsIcon width={ms(16)} height={mvs(16)} color="#E11D48" />
                    <View style={styles.chatBadgeDot} />
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
};

export default MobileMapView;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: ms(16),
    paddingTop: mvs(10),
    paddingBottom: mvs(100),
  },

  /* 1. Map Card Styles */
  mapCard: {
    height: mvs(210),
    borderRadius: ms(16),
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 3,
  },
  canvasContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  canvasCurvedRoad: {
    position: 'absolute',
    width: '120%',
    height: mvs(80),
    borderBottomWidth: 5,
    borderBottomColor: '#CBD5E1',
    borderRadius: ms(120),
    transform: [{ rotate: '-12deg' }],
  },
  canvasCurvedRoadDotted: {
    position: 'absolute',
    width: '70%',
    height: mvs(40),
    borderBottomWidth: 3,
    borderBottomColor: '#8B5CF6',
    borderRadius: ms(80),
    borderStyle: 'dashed',
    transform: [{ rotate: '-8deg' }],
  },
  mapTopPill: {
    position: 'absolute',
    top: mvs(12),
    left: ms(12),
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
    backgroundColor: '#FFFFFF',
    paddingHorizontal: ms(10),
    paddingVertical: mvs(6),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 4,
    maxWidth: ms(180),
    zIndex: 10,
  },
  greenDotPill: {
    width: ms(10),
    height: ms(10),
    borderRadius: ms(5),
    backgroundColor: '#10B981',
  },
  mapBottomPill: {
    position: 'absolute',
    bottom: mvs(12),
    right: ms(12),
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
    backgroundColor: '#FFFFFF',
    paddingHorizontal: ms(10),
    paddingVertical: mvs(6),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 4,
    maxWidth: ms(180),
    zIndex: 10,
  },
  redDotPill: {
    width: ms(10),
    height: ms(10),
    borderRadius: ms(5),
    backgroundColor: '#E11D48',
  },
  pillTextCol: {
    flex: 1,
  },
  pillMainText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#0F172A',
  },
  pillSubText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(9.5),
    color: '#64748B',
    marginTop: mvs(1),
  },
  mapZoomControls: {
    position: 'absolute',
    top: mvs(12),
    right: ms(12),
    gap: mvs(6),
    zIndex: 10,
  },
  zoomBtn: {
    width: ms(28),
    height: ms(28),
    borderRadius: ms(6),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 3,
  },
  zoomBtnText: {
    fontSize: rf(14),
    fontWeight: 'bold',
    color: '#334155',
  },

  /* 2. Section Header */
  sectionHeaderTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#64748B',
    letterSpacing: 0.6,
    marginTop: mvs(20),
    marginBottom: mvs(12),
  },

  /* 3. Delivery Cards List */
  cardsListContainer: {
    gap: mvs(14),
  },
  deliveryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    padding: ms(16),
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  deliveryCardSelected: {
    borderColor: '#E11D48',
    borderWidth: 1.8,
  },
  deliveryCardUnselected: {
    borderColor: '#E2E8F0',
    borderWidth: 1,
  },

  /* Top Row */
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: mvs(14),
  },
  cardHeaderLeft: {
    flex: 1,
  },
  shipmentNumberLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#94A3B8',
    letterSpacing: 0.6,
    marginBottom: mvs(2),
  },
  shipmentNumberText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15.5),
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  categoryBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(6),
    alignSelf: 'flex-start',
    marginTop: mvs(6),
  },
  categoryBadgeText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#475569',
  },
  cardHeaderRight: {
    alignItems: 'center',
  },
  truckIconBox: {
    width: ms(40),
    height: ms(36),
    backgroundColor: '#F1F5F9',
    borderRadius: ms(8),
    justifyContent: 'center',
    alignItems: 'center',
  },
  vehicleRegText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#64748B',
    marginTop: mvs(4),
  },

  /* Route Timeline */
  routeTimelineSection: {
    paddingLeft: ms(2),
    marginBottom: mvs(16),
  },
  routeTimelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ms(10),
  },
  originGreenDot: {
    width: ms(12),
    height: ms(12),
    borderRadius: ms(6),
    backgroundColor: '#10B981',
    marginTop: mvs(3),
  },
  destRedDot: {
    width: ms(12),
    height: ms(12),
    borderRadius: ms(6),
    backgroundColor: '#E11D48',
    marginTop: mvs(3),
  },
  timelineDottedLine: {
    width: 2,
    height: mvs(22),
    backgroundColor: '#E2E8F0',
    marginLeft: ms(5),
    marginVertical: mvs(2),
  },
  routeTextGroup: {
    flex: 1,
  },
  routeCityTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  routeAddressText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
    marginTop: mvs(2),
  },

  /* Bottom Row */
  driverClientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
    paddingTop: mvs(12),
  },
  profileLeftCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    flex: 1,
  },
  avatarCircle: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
  },
  profileInfoCol: {
    flex: 1,
  },
  roleLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10),
    color: '#94A3B8',
  },
  personName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
  },
  companySubtext: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#64748B',
    marginTop: mvs(1),
  },
  actionButtonsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  circleActionBtn: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FFE4E6',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  chatBadgeDot: {
    position: 'absolute',
    top: ms(4),
    right: ms(4),
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: '#E11D48',
  },
});
