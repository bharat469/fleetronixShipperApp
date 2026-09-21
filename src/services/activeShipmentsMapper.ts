import {
  ActiveShipmentsRawResponse,
  ActiveShipmentViewModel,
  RawActiveShipmentItem,
} from '../api/types/shipments';
import { getShipmentProgress } from './getShipmentProgress';

/**
 * Transforms raw active shipments API responses into clean, strongly typed view models for the UI.
 * Handles diverse payload formats gracefully (arrays, nested objects, pagination envelopes).
 * Data-driven progress calculation via getShipmentProgress.
 */
export const mapActiveShipmentsResponse = (
  rawResponse?: ActiveShipmentsRawResponse | null
): ActiveShipmentViewModel[] => {
  if (!rawResponse) return [];

  // Robust array extraction handling diverse backend wrapper shapes
  let rawList: RawActiveShipmentItem[] = [];
  if (Array.isArray(rawResponse)) {
    rawList = rawResponse;
  } else if (Array.isArray(rawResponse.data)) {
    rawList = rawResponse.data;
  } else if (rawResponse.data && typeof rawResponse.data === 'object') {
    if (Array.isArray(rawResponse.data.shipments)) {
      rawList = rawResponse.data.shipments;
    } else if (Array.isArray(rawResponse.data.results)) {
      rawList = rawResponse.data.results;
    } else if (Array.isArray(rawResponse.data.items)) {
      rawList = rawResponse.data.items;
    }
  } else if (Array.isArray(rawResponse.shipments)) {
    rawList = rawResponse.shipments;
  } else if (Array.isArray(rawResponse.results)) {
    rawList = rawResponse.results;
  }

  return rawList.map((item, index) => {
    const id = String(item.id || item.shipment_id || item.load_id || item.load_number || `shipment-${index}`);
    const lrNumber =
      item.load_number || item.lr_number || item.reference_number || item.shipment_id || String(item.id || '--');

    // Source & Destination parsing (source_city, source_address, source_dest)
    let source = item.source_city || item.source_address || item.source || item.origin || '';
    let destination = item.destination_city || item.destination_address || item.destination || '';

    if (item.source_dest && typeof item.source_dest === 'string') {
      const parts = item.source_dest.split('->').map((s) => s.trim());
      if (parts[0]) source = parts[0];
      if (parts[1]) destination = parts[1];
    }

    if (!source || source === '-') source = 'Route Pending';
    if (!destination || destination === '-') destination = 'Route Pending';

    // Source coordinates
    const sourceCoordinates =
      typeof item.source_latitude === 'number' && typeof item.source_longitude === 'number'
        ? { latitude: item.source_latitude, longitude: item.source_longitude }
        : null;

    // Destination coordinates
    const destinationCoordinates =
      typeof item.destination_latitude === 'number' && typeof item.destination_longitude === 'number'
        ? { latitude: item.destination_latitude, longitude: item.destination_longitude }
        : null;

    // Current GPS Location
    const currentLocation =
      item.current_location &&
      typeof item.current_location.lat === 'number' &&
      typeof item.current_location.lng === 'number'
        ? {
            latitude: item.current_location.lat,
            longitude: item.current_location.lng,
            updatedAt: item.current_location.updated_at,
          }
        : null;

    // Distance parsing
    let distance: string | undefined = undefined;
    if (item.estimated_distance_km !== undefined && item.estimated_distance_km !== null) {
      const num = Number(item.estimated_distance_km);
      if (!isNaN(num)) {
        distance = `${Math.round(num)} kms`;
      }
    } else if (item.distance !== undefined && item.distance !== null && item.distance !== '') {
      const dStr = String(item.distance).trim();
      distance = dStr.toLowerCase().includes('km') ? dStr : `${dStr} kms`;
    }

    // Material & Shipper Name
    const material = (
      item.type_of_material ||
      item.material ||
      item.material_type ||
      item.load_type ||
      item.goods_type ||
      ''
    ).trim() || undefined;

    const shipperName = (
      item.shipper_name ||
      item.company_name ||
      ''
    ).trim() || undefined;

    // Status & Delay
    const rawStatus = (item.status || item.delivery_status || 'Assigned').trim();
    const isDelayed = rawStatus.toLowerCase().includes('delay');

    // ETA formatting
    let eta: string | undefined = undefined;
    if (item.eta) {
      eta = String(item.eta).trim();
    } else if (item.estimated_time_arrival) {
      eta = String(item.estimated_time_arrival).trim();
    } else if (item.expected_delivery_date) {
      eta = String(item.expected_delivery_date).trim();
    } else if (item.estimated_duration_hours) {
      eta = `${item.estimated_duration_hours} hours`;
    }

    // Data-driven progress determination via getShipmentProgress
    const progressResult = getShipmentProgress(item);

    return {
      id,
      lrNumber,
      shipperName,
      material,
      source,
      destination,
      sourceCoordinates,
      destinationCoordinates,
      currentLocation,
      distance,
      status: rawStatus,
      statusHistory: item.status_history,
      isDelayed,
      eta,
      progress: progressResult.progress,
      stage: progressResult.stage,
      progressSource: progressResult.source,
      originActive: progressResult.originActive,
      truckActive: progressResult.truckActive,
      destinationActive: progressResult.destinationActive,
      raw: item,
    };
  });
};

export default mapActiveShipmentsResponse;
