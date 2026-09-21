import {
  RawActiveShipmentItem,
  ShipmentStage,
  ProgressCalculationSource,
} from '../api/types/shipments';

export interface ShipmentProgressResult {
  progress: number; // Clamped strictly between 0.0 and 1.0
  stage: ShipmentStage;
  source: ProgressCalculationSource;
  originActive: boolean;
  truckActive: boolean;
  destinationActive: boolean;
}

/**
 * Calculates geographic distance in kilometers using the Haversine formula.
 */
export const calculateDistanceKm = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371; // Radius of the Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Safely parses any coordinate from number, string, float, or nested structure.
 * Returns null if missing, NaN, or placeholder 0.
 */
export const parseCoordinate = (val: any): number | null => {
  if (val === null || val === undefined || val === '') return null;
  const num = typeof val === 'number' ? val : parseFloat(String(val).trim());
  if (isNaN(num) || num === 0) return null;
  return num;
};

/**
 * Extracts coordinates from any possible API naming conventions.
 */
export const extractShipmentCoordinates = (shipment: any) => {
  const srcLat = parseCoordinate(
    shipment?.source_latitude ??
      shipment?.source_lat ??
      shipment?.pickup_latitude ??
      shipment?.pickup_lat ??
      shipment?.origin_latitude ??
      shipment?.origin_lat ??
      shipment?.source_coordinates?.latitude ??
      shipment?.source_coordinates?.lat ??
      shipment?.source_location?.latitude ??
      shipment?.source_location?.lat ??
      shipment?.source?.latitude ??
      shipment?.source?.lat
  );

  const srcLng = parseCoordinate(
    shipment?.source_longitude ??
      shipment?.source_lng ??
      shipment?.source_lon ??
      shipment?.pickup_longitude ??
      shipment?.pickup_lng ??
      shipment?.origin_longitude ??
      shipment?.origin_lng ??
      shipment?.source_coordinates?.longitude ??
      shipment?.source_coordinates?.lng ??
      shipment?.source_location?.longitude ??
      shipment?.source_location?.lng ??
      shipment?.source?.longitude ??
      shipment?.source?.lng
  );

  const destLat = parseCoordinate(
    shipment?.destination_latitude ??
      shipment?.destination_lat ??
      shipment?.dest_latitude ??
      shipment?.dest_lat ??
      shipment?.drop_latitude ??
      shipment?.drop_lat ??
      shipment?.destination_coordinates?.latitude ??
      shipment?.destination_coordinates?.lat ??
      shipment?.destination_location?.latitude ??
      shipment?.destination_location?.lat ??
      shipment?.destination?.latitude ??
      shipment?.destination?.lat
  );

  const destLng = parseCoordinate(
    shipment?.destination_longitude ??
      shipment?.destination_lng ??
      shipment?.destination_lon ??
      shipment?.dest_longitude ??
      shipment?.dest_lng ??
      shipment?.drop_longitude ??
      shipment?.drop_lng ??
      shipment?.destination_coordinates?.longitude ??
      shipment?.destination_coordinates?.lng ??
      shipment?.destination_location?.longitude ??
      shipment?.destination_location?.lng ??
      shipment?.destination?.longitude ??
      shipment?.destination?.lng
  );

  const curLat = parseCoordinate(
    shipment?.current_location?.lat ??
      shipment?.current_location?.latitude ??
      shipment?.current_lat ??
      shipment?.current_latitude ??
      shipment?.latitude ??
      shipment?.lat ??
      shipment?.live_location?.lat ??
      shipment?.live_location?.latitude ??
      shipment?.vehicle_location?.lat ??
      shipment?.vehicle_location?.latitude ??
      shipment?.truck_location?.lat ??
      shipment?.truck_location?.latitude ??
      shipment?.location?.lat ??
      shipment?.location?.latitude
  );

  const curLng = parseCoordinate(
    shipment?.current_location?.lng ??
      shipment?.current_location?.lon ??
      shipment?.current_location?.longitude ??
      shipment?.current_lng ??
      shipment?.current_longitude ??
      shipment?.longitude ??
      shipment?.lng ??
      shipment?.live_location?.lng ??
      shipment?.live_location?.longitude ??
      shipment?.vehicle_location?.lng ??
      shipment?.vehicle_location?.longitude ??
      shipment?.truck_location?.lng ??
      shipment?.truck_location?.longitude ??
      shipment?.location?.lng ??
      shipment?.location?.longitude
  );

  return { srcLat, srcLng, destLat, destLng, curLat, curLng };
};

/**
 * Derives accurate, data-driven shipment progress and stage.
 *
 * Priority order:
 * 1. GPS coordinates:
 *    - source_latitude, source_longitude
 *    - destination_latitude, destination_longitude
 *    - current_location.lat, current_location.lng
 *    Calculates progress via orthogonal vector projection along the journey axis.
 * 2. Explicit progress fields provided by the API (e.g. progress, percentage_completed).
 * 3. Shipment lifecycle timestamps & status mapping:
 *    - completed: 1.0 (100%)
 *    - delivered: 0.9 (90%)
 *    - in_transit / started / picked_up / active: 0.5 (50%)
 *    - assigned / accepted / route pending: 0.25 (25%)
 */
export const getShipmentProgress = (
  shipment?: RawActiveShipmentItem | null
): ShipmentProgressResult => {
  if (!shipment) {
    return {
      progress: 0.25,
      stage: 'assigned',
      source: 'fallback',
      originActive: true,
      truckActive: true,
      destinationActive: false,
    };
  }

  const rawStatus = (shipment.status || shipment.delivery_status || '').toLowerCase().trim();

  // Cancelled shipments
  if (rawStatus.includes('cancel')) {
    return {
      progress: 0,
      stage: 'cancelled',
      source: 'status',
      originActive: false,
      truckActive: false,
      destinationActive: false,
    };
  }

  // Completed shipments
  if (
    rawStatus.includes('complete') ||
    rawStatus === 'pod_verified' ||
    (shipment.completed_at !== null && shipment.completed_at !== undefined)
  ) {
    return {
      progress: 1.0,
      stage: 'completed',
      source: 'status',
      originActive: true,
      truckActive: true,
      destinationActive: true,
    };
  }

  // 1. PRIORITY 1: GPS coordinates calculation
  const { srcLat, srcLng, destLat, destLng, curLat, curLng } = extractShipmentCoordinates(shipment);

  if (
    curLat !== null &&
    curLng !== null &&
    srcLat !== null &&
    srcLng !== null &&
    destLat !== null &&
    destLng !== null
  ) {
    // Vector projection along the route vector (S -> D)
    const midLat = ((srcLat + destLat) / 2) * (Math.PI / 180);
    const dx = (destLng - srcLng) * Math.cos(midLat);
    const dy = destLat - srcLat;
    const vMagSq = dx * dx + dy * dy;

    let gpsProgress = 0;

    if (vMagSq > 0) {
      const ux = (curLng - srcLng) * Math.cos(midLat);
      const uy = curLat - srcLat;
      const dot = ux * dx + uy * dy;
      gpsProgress = dot / vMagSq;
    } else {
      const totalDist = calculateDistanceKm(srcLat, srcLng, destLat, destLng);
      const completedDist = calculateDistanceKm(srcLat, srcLng, curLat, curLng);
      gpsProgress = totalDist > 0 ? completedDist / totalDist : 0.5;
    }

    // Clamp strictly between 0.05 and 0.98 if in-transit to keep the truck visible on the track
    gpsProgress = Math.max(0, Math.min(1, gpsProgress));

    let stage: ShipmentStage = 'in_transit';
    if (gpsProgress >= 0.95 || rawStatus.includes('deliver')) {
      stage = 'delivered';
    } else if (gpsProgress <= 0.05 && rawStatus.includes('assign')) {
      stage = 'assigned';
    }

    return {
      progress: gpsProgress,
      stage,
      source: 'gps',
      originActive: true,
      truckActive: true,
      destinationActive: stage === 'delivered' || gpsProgress >= 0.9,
    };
  }

  // 2. PRIORITY 2: Explicit progress fields in API payload
  if (typeof shipment.progress === 'number' && !isNaN(shipment.progress) && shipment.progress > 0) {
    const p = shipment.progress > 1 ? shipment.progress / 100 : shipment.progress;
    const clamped = Math.max(0, Math.min(1, p));
    return {
      progress: clamped,
      stage: clamped >= 1 ? 'completed' : clamped >= 0.9 ? 'delivered' : 'in_transit',
      source: 'status',
      originActive: true,
      truckActive: true,
      destinationActive: clamped >= 0.9,
    };
  }

  if (
    typeof shipment.percentage_completed === 'number' &&
    !isNaN(shipment.percentage_completed) &&
    shipment.percentage_completed > 0
  ) {
    const p = shipment.percentage_completed > 1 ? shipment.percentage_completed / 100 : shipment.percentage_completed;
    const clamped = Math.max(0, Math.min(1, p));
    return {
      progress: clamped,
      stage: clamped >= 1 ? 'completed' : clamped >= 0.9 ? 'delivered' : 'in_transit',
      source: 'status',
      originActive: true,
      truckActive: true,
      destinationActive: clamped >= 0.9,
    };
  }

  // 3. PRIORITY 3: Lifecycle status & timestamp mapping
  if (
    rawStatus.includes('deliver') ||
    (shipment.delivered_at !== null && shipment.delivered_at !== undefined)
  ) {
    return {
      progress: 0.9,
      stage: 'delivered',
      source: 'status',
      originActive: true,
      truckActive: true,
      destinationActive: true,
    };
  }

  // In Transit / Active / Picked Up / Dispatched
  const hasMoved =
    rawStatus.includes('transit') ||
    rawStatus.includes('picked') ||
    rawStatus.includes('start') ||
    rawStatus.includes('active') ||
    rawStatus.includes('progress') ||
    rawStatus.includes('dispatch') ||
    rawStatus.includes('route') ||
    rawStatus.includes('moving') ||
    (shipment.started_at !== null && shipment.started_at !== undefined) ||
    (shipment.picked_up_at !== null && shipment.picked_up_at !== undefined) ||
    (shipment.trip_start_time !== null && shipment.trip_start_time !== undefined);

  if (hasMoved) {
    return {
      progress: 0.5,
      stage: 'in_transit',
      source: 'status',
      originActive: true,
      truckActive: true,
      destinationActive: false,
    };
  }

  // Check status_history for latest movement
  if (Array.isArray(shipment.status_history) && shipment.status_history.length > 0) {
    const latestHistory = shipment.status_history[shipment.status_history.length - 1];
    const histStatus = (latestHistory?.status || '').toLowerCase();

    if (histStatus.includes('complete')) {
      return {
        progress: 1.0,
        stage: 'completed',
        source: 'status',
        originActive: true,
        truckActive: true,
        destinationActive: true,
      };
    }
    if (histStatus.includes('deliver')) {
      return {
        progress: 0.9,
        stage: 'delivered',
        source: 'status',
        originActive: true,
        truckActive: true,
        destinationActive: true,
      };
    }
    if (
      histStatus.includes('transit') ||
      histStatus.includes('picked') ||
      histStatus.includes('start') ||
      histStatus.includes('progress') ||
      histStatus.includes('dispatch')
    ) {
      return {
        progress: 0.5,
        stage: 'in_transit',
        source: 'status',
        originActive: true,
        truckActive: true,
        destinationActive: false,
      };
    }
  }

  // Assigned / Accepted stage for Active Shipments:
  // Give an active initial progress of 25% so active shipments visibly display tracking progress
  return {
    progress: 0.25,
    stage: 'assigned',
    source: 'status',
    originActive: true,
    truckActive: true,
    destinationActive: false,
  };
};

export default getShipmentProgress;
