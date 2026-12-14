import { ActiveShipmentCardViewModel, ActiveShipmentViewModel, RawActiveShipmentItem } from '../api/types/shipments';

export type NormalizedTripStatus =
  | 'assigned'
  | 'in_transit'
  | 'completed'
  | 'cancelled'
  | 'unknown';

export interface TripStatusCheckResult {
  allowed: boolean;
  title: string;
  message: string;
}

export interface TripTrackingModeResult {
  mode: 'preview' | 'live' | 'completed' | 'none';
  statusLabel: string;
  isAwaitingStart: boolean;
  canTrackLive: boolean;
}

/**
 * Extracts and validates trip_start_time from a shipment object or raw string.
 * Returns null if missing, null, undefined, empty, or placeholder '--'.
 */
export const getTripStartTime = (shipmentOrTime?: any): string | null => {
  if (!shipmentOrTime) return null;

  if (typeof shipmentOrTime === 'string') {
    const trimmed = shipmentOrTime.trim();
    if (
      trimmed &&
      trimmed.toLowerCase() !== 'null' &&
      trimmed.toLowerCase() !== 'undefined' &&
      trimmed !== '--'
    ) {
      return trimmed;
    }
    return null;
  }

  if (typeof shipmentOrTime === 'object') {
    const raw = shipmentOrTime.raw || shipmentOrTime;
    const timeVal =
      raw.trip_start_time ??
      raw.started_at ??
      shipmentOrTime.trip_start_time ??
      shipmentOrTime.started_at ??
      shipmentOrTime.originDetail?.startedTime;

    if (timeVal != null && typeof timeVal === 'string') {
      const trimmed = timeVal.trim();
      if (
        trimmed &&
        trimmed.toLowerCase() !== 'null' &&
        trimmed.toLowerCase() !== 'undefined' &&
        trimmed !== '--'
      ) {
        return trimmed;
      }
    }
  }

  return null;
};

/**
 * Determines whether a trip has started.
 * Returns true strictly when trip_start_time is present and valid.
 * If trip_start_time is null or doesn't have a value, returns false.
 */
export const isTripStarted = (
  shipmentOrStatus?: any,
  startedAt?: string | null
): boolean => {
  // If a shipment object was passed
  if (typeof shipmentOrStatus === 'object' && shipmentOrStatus !== null) {
    const startTime = getTripStartTime(shipmentOrStatus);
    if (!startTime) {
      return false;
    }
    return true;
  }

  // If startedAt was explicitly passed
  if (startedAt !== undefined && startedAt !== null) {
    const startTime = getTripStartTime(startedAt);
    if (!startTime) {
      return false;
    }
    return true;
  }

  // If only a string was passed in shipmentOrStatus
  if (typeof shipmentOrStatus === 'string') {
    const startTime = getTripStartTime(shipmentOrStatus);
    if (startTime) {
      return true;
    }
  }

  return false;
};

/**
 * Normalizes any backend trip status string into consistent lifecycle stages.
 */
export const normalizeTripStatus = (status?: string | null): NormalizedTripStatus => {
  if (!status || typeof status !== 'string') return 'unknown';

  const s = status.toLowerCase().trim();

  if (s.includes('cancel') || s.includes('reject') || s.includes('abort')) {
    return 'cancelled';
  }

  if (
    s.includes('complete') ||
    s.includes('deliver') ||
    s === 'pod_verified' ||
    s === 'closed'
  ) {
    return 'completed';
  }

  if (
    s.includes('transit') ||
    s.includes('start') ||
    s.includes('mov') ||
    s.includes('progress') ||
    s.includes('dispatch') ||
    s.includes('picked') ||
    s.includes('active') ||
    s.includes('on_way') ||
    s.includes('on route') ||
    s.includes('out_for_delivery')
  ) {
    return 'in_transit';
  }

  if (
    s.includes('assign') ||
    s.includes('pend') ||
    s.includes('accept') ||
    s.includes('booked') ||
    s.includes('created') ||
    s.includes('route pending') ||
    s.includes('unassigned') ||
    s.includes('await')
  ) {
    return 'assigned';
  }

  return 'unknown';
};

/**
 * Guard check for Report Breakdown action.
 * If trip_start_time is null or doesn't have a value, blocks breakdown report.
 */
export const canReportBreakdown = (
  shipmentOrStatus?: any,
  startedAt?: string | null
): TripStatusCheckResult => {
  const started = isTripStarted(shipmentOrStatus, startedAt);

  if (!started) {
    return {
      allowed: false,
      title: 'Trip Not Started',
      message: 'You can report a vehicle breakdown only after the trip has started.',
    };
  }

  return {
    allowed: true,
    title: 'Report Breakdown',
    message: '',
  };
};

/**
 * Guard check for Plan Handover action.
 * If trip_start_time is null or doesn't have a value, blocks plan handover.
 */
export const canPlanHandover = (
  shipmentOrStatus?: any,
  startedAt?: string | null
): TripStatusCheckResult => {
  const started = isTripStarted(shipmentOrStatus, startedAt);

  if (!started) {
    return {
      allowed: false,
      title: 'Trip Not Started',
      message: 'Plan handover can be completed only after the trip has started.',
    };
  }

  return {
    allowed: true,
    title: 'Plan Handover',
    message: '',
  };
};

/**
 * Guard check for Documents section.
 * If trip_start_time is null or doesn't have a value, blocks documents access.
 */
export const canAccessDocuments = (
  shipmentOrStatus?: any,
  startedAt?: string | null
): TripStatusCheckResult => {
  // If documents are already uploaded or attached, allow immediate access
  if (typeof shipmentOrStatus === 'object' && shipmentOrStatus !== null) {
    const hasDocs = Boolean(
      shipmentOrStatus.hasDocumentsUploaded ||
      shipmentOrStatus.hasPodUploaded ||
      (Array.isArray(shipmentOrStatus.documents) && shipmentOrStatus.documents.length > 0) ||
      (Array.isArray(shipmentOrStatus.ewayDocuments) && shipmentOrStatus.ewayDocuments.length > 0) ||
      (Array.isArray(shipmentOrStatus.podDocuments) && shipmentOrStatus.podDocuments.length > 0) ||
      shipmentOrStatus.ebay_files ||
      shipmentOrStatus.eway_files
    );
    if (hasDocs) {
      return {
        allowed: true,
        title: 'Shipment Documents',
        message: '',
      };
    }
  }

  const started = isTripStarted(shipmentOrStatus, startedAt);

  if (!started) {
    return {
      allowed: false,
      title: 'Trip Not Started',
      message: 'Trip documents can be accessed only after the trip has started.',
    };
  }

  return {
    allowed: true,
    title: 'Shipment Documents',
    message: '',
  };
};

/**
 * Determines tracking mode for Live Tracking / Map View.
 * - If trip_start_time is null -> 'preview' (Route preview mode, no fake driver marker)
 * - If trip has started and active -> 'live' (Real-time tracking with actual driver position)
 * - If completed -> 'completed' (Route preview of completed trip)
 * - If cancelled -> 'none'
 */
export const getTripTrackingMode = (
  shipment?: ActiveShipmentCardViewModel | ActiveShipmentViewModel | RawActiveShipmentItem | null
): TripTrackingModeResult => {
  if (!shipment) {
    return {
      mode: 'none',
      statusLabel: 'No Shipment',
      isAwaitingStart: true,
      canTrackLive: false,
    };
  }

  const status = shipment.status;
  const normalized = normalizeTripStatus(status);
  const started = isTripStarted(shipment);

  if (normalized === 'cancelled') {
    return {
      mode: 'none',
      statusLabel: 'Cancelled',
      isAwaitingStart: false,
      canTrackLive: false,
    };
  }

  if (normalized === 'completed') {
    return {
      mode: 'completed',
      statusLabel: 'Completed',
      isAwaitingStart: false,
      canTrackLive: false,
    };
  }

  if (!started) {
    return {
      mode: 'preview',
      statusLabel: 'Awaiting Trip Start',
      isAwaitingStart: true,
      canTrackLive: false,
    };
  }

  return {
    mode: 'live',
    statusLabel: status || 'In Transit',
    isAwaitingStart: false,
    canTrackLive: true,
  };
};

export default {
  getTripStartTime,
  isTripStarted,
  normalizeTripStatus,
  canReportBreakdown,
  canPlanHandover,
  canAccessDocuments,
  getTripTrackingMode,
};
