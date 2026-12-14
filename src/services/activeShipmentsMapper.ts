import {
  ActiveShipmentsRawResponse,
  ActiveShipmentViewModel,
  ActiveShipmentCardViewModel,
  RawActiveShipmentItem,
  PODAttachment,
} from '../api/types/shipments';
import { getShipmentProgress } from './getShipmentProgress';
import { formatDateTimeDisplay, formatRelativeTime } from '../helpers/dateUtils';
import { getCapacityUnitLabel } from '../helpers/capacityHelper';
import { parsePodAttachments, parseEwayAttachments } from './completedShipmentsMapper';

/**
 * Checks if a string represents raw GPS coordinates, JSON garbage, or lacking letters
 */
export const isCoordinateOrGarbageLocation = (val?: any): boolean => {
  if (!val) return true;
  if (typeof val !== 'string') return true;
  const trimmed = val.trim();
  if (
    !trimmed ||
    trimmed === '-' ||
    trimmed === '--' ||
    trimmed.toLowerCase() === 'null' ||
    trimmed.toLowerCase() === 'undefined'
  ) {
    return true;
  }
  // Check if string contains JSON or object representation
  if (
    trimmed.startsWith('{') ||
    trimmed.startsWith('[') ||
    trimmed.includes('"lat"') ||
    trimmed.includes('"lng"')
  ) {
    return true;
  }
  // Check if string has virtually no words/letters (pure coordinate numbers, punctuation, symbols)
  // e.g. "19.0760, 72.8777", "28.613939, 77.209021", "(19.0760, 72.8777)"
  const strippedLetters = trimmed.replace(/[^a-zA-Z]/g, '');
  if (strippedLetters.length <= 1) {
    return true;
  }
  // Check if string matches "lat: ..., lng: ..." or similar
  if (/(^|\b)(lat|latitude|lng|longitude|coord|gps)\b/i.test(trimmed) && /\d+\.\d+/.test(trimmed)) {
    return true;
  }
  // Check regex for two floating numbers with comma/space separator
  if (/-?\d+\.\d+[\s,]+-?\d+\.\d+/.test(trimmed) && strippedLetters.length <= 4) {
    return true;
  }
  return false;
};

/**
 * Transforms raw active shipments API responses into clean, strongly typed view models for the UI.
 * Handles diverse payload formats gracefully (arrays, nested objects, pagination envelopes).
 * Data-driven progress calculation via getShipmentProgress.
 */
export interface ActiveShipmentsMapOptions {
  // Transporter: start/ETA come only from the driver's start-trip event (started_at);
  // before it the trip shows "Not started" and no ETA
  driverStartTimes?: boolean;
}

export const mapActiveShipmentsResponse = (
  rawResponse?: ActiveShipmentsRawResponse | null,
  options?: ActiveShipmentsMapOptions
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

    if (!source || !destination) {
      if (item.source_dest && typeof item.source_dest === 'string') {
        const delimiter = item.source_dest.includes('→') ? '→' : '->';
        const parts = item.source_dest.split(delimiter).map((s) => s.trim());
        if (!source && parts[0]) source = parts[0];
        if (!destination && parts[1]) destination = parts[1];
      }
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

    // Current Location Text Banner (guaranteed human-readable location name, never coordinates)
    const locAny = item.current_location as any;
    const rawLocationCandidates = [
      item.current_location_address,
      item.current_location_name,
      item.current_city,
      typeof locAny === 'object' && locAny !== null ? locAny.address : undefined,
      typeof locAny === 'object' && locAny !== null ? locAny.city : undefined,
      typeof locAny === 'object' && locAny !== null
        ? locAny.name || locAny.location_name || locAny.place_name
        : undefined,
      typeof locAny === 'string' ? locAny : undefined,
      item.current_checkpoint?.title,
      item.current_checkpoint?.location,
      Array.isArray(item.checkpoints) && item.checkpoints.length > 0
        ? item.checkpoints[item.checkpoints.length - 1]?.location ||
          item.checkpoints[item.checkpoints.length - 1]?.title ||
          item.checkpoints[item.checkpoints.length - 1]?.name ||
          item.checkpoints[item.checkpoints.length - 1]?.address
        : undefined,
    ];

    let currentLocationText: string | undefined = undefined;
    for (const candidate of rawLocationCandidates) {
      if (candidate && typeof candidate === 'string' && !isCoordinateOrGarbageLocation(candidate)) {
        currentLocationText = candidate.trim();
        break;
      }
    }

    // If still no valid human-readable location name found, synthesize from route context
    if (!currentLocationText || isCoordinateOrGarbageLocation(currentLocationText)) {
      if (source && destination && source !== 'Route Pending' && destination !== 'Route Pending') {
        currentLocationText = `En route (${source} → ${destination})`;
      } else if (source && source !== 'Route Pending') {
        currentLocationText = `Near ${source}`;
      } else if (destination && destination !== 'Route Pending') {
        currentLocationText = `En route to ${destination}`;
      } else {
        currentLocationText = 'In Transit';
      }
    }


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

    // Material & Category Name
    const material = (
      item.material ||
      item.load_material ||
      item.material_description ||
      item.type_of_material ||
      item.material_type ||
      item.goods_type ||
      item.load_type ||
      ''
    ).trim() || undefined;

    const category = (
      item.category ||
      item.type_of_material ||
      item.goods_type ||
      item.load_type ||
      item.material_type ||
      material ||
      'General Cargo'
    ).trim();


    const shipperName = (
      item.shipper_name ||
      item.company_name ||
      ''
    ).trim() || undefined;

    // Status, SOS & Delay
    const rawStatus = (item.status || item.delivery_status || 'In Transit').trim();
    const rawStatusLower = rawStatus.toLowerCase();
    const isSos =
      rawStatusLower.includes('sos') ||
      rawStatusLower.includes('breakdown') ||
      !!item.is_sos ||
      !!item.is_breakdown ||
      !!item.breakdown;

    const isDelayed = rawStatusLower.includes('delay') || isSos;

    let sosDetails: { message: string; reportedTime?: string } | undefined = undefined;
    if (isSos) {
      const msg =
        item.breakdown_message ||
        item.sos_message ||
        item.breakdown?.message ||
        item.breakdown?.description ||
        item.sos_description ||
        item.notes ||
        'Vehicle breakdown reported by Driver. Repair in progress.';
      const timeVal =
        item.breakdown?.reported_at ||
        item.breakdown?.timestamp ||
        item.sos_timestamp ||
        item.updated_at;
      sosDetails = {
        message: msg,
        reportedTime: timeVal ? formatRelativeTime(timeVal) : undefined,
      };
    }

    // Last Updated text
    const updatedTimeRaw = item.updated_at || item.current_location?.updated_at || item.last_updated;
    const lastUpdatedText = updatedTimeRaw ? `Updated ${formatRelativeTime(updatedTimeRaw)}` : undefined;

    // Route Subtitle
    const routeSubtitle = item.source_dest || `${source} → ${destination}`;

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

    // Origin pickup & started time
    const originDateTime = formatDateTimeDisplay(
      item.picked_up_at || item.assigned_at || item.trip_start_time || item.created_at
    );
    const originStartedTime = item.started_at
      ? `Started on ${formatDateTimeDisplay(item.started_at)}`
      : item.trip_start_time
      ? `Started on ${formatDateTimeDisplay(item.trip_start_time)}`
      : undefined;

    // Destination delivery & ETA display
    const destinationDateTime = formatDateTimeDisplay(
      item.delivered_at || item.expected_delivery_date || item.completed_at
    );
    const destinationEta = eta ? `ETA ${eta}` : undefined;

    // Driver start-trip event: started_at (trip_start_time); ETA = estimated_delivery_time,
    // which the backend sets from the start, else start + estimated_duration_hours
    const driverStartedAt = item.started_at || item.trip_start_time;
    let driverEtaText: string | undefined;
    if (driverStartedAt) {
      const etaFromStart =
        item.estimated_delivery_time ||
        (item.estimated_duration_hours && !isNaN(new Date(driverStartedAt).getTime())
          ? new Date(
              new Date(driverStartedAt).getTime() + Number(item.estimated_duration_hours) * 3600 * 1000
            ).toISOString()
          : undefined);
      driverEtaText = etaFromStart ? `ETA ${formatDateTimeDisplay(etaFromStart)}` : undefined;
    }
    const useDriverStart = options?.driverStartTimes === true;

    // Intermediate Checkpoint
    let checkpoint: { title?: string; dateTime?: string } | undefined = undefined;
    if (Array.isArray(item.checkpoints) && item.checkpoints.length > 0) {
      const lastCp = item.checkpoints[item.checkpoints.length - 1];
      checkpoint = {
        title: lastCp.location || lastCp.title || lastCp.name || lastCp.address,
        dateTime: formatDateTimeDisplay(lastCp.timestamp || lastCp.time || lastCp.date),
      };
    } else if (item.current_checkpoint) {
      checkpoint = {
        title: item.current_checkpoint.title || item.current_checkpoint.location,
        dateTime: formatDateTimeDisplay(item.current_checkpoint.timestamp || item.current_checkpoint.time),
      };
    }

    // Vehicle details
    const vehicleObj = (typeof item.vehicle === 'object' && item.vehicle !== null ? item.vehicle : {}) as any;
    const fleetObj = (typeof item.fleet === 'object' && item.fleet !== null ? item.fleet : {}) as any;
    const isMongoId = (val?: string) => typeof val === 'string' && /^[0-9a-fA-F]{24}$/.test(val.trim());

    const vehicleNumber =
      item.vehicle_registration_no ||
      vehicleObj.vehicle_registration_no ||
      fleetObj.vehicle_registration_no ||
      item.vehicle_reg_no ||
      vehicleObj.vehicle_reg_no ||
      item.vehicle_number ||
      vehicleObj.vehicle_number ||
      item.assigned_vehicle ||
      (!isMongoId(item.vehicle) && typeof item.vehicle === 'string' ? item.vehicle : undefined) ||
      (!isMongoId(item.vehicle_no) && typeof item.vehicle_no === 'string' ? item.vehicle_no : undefined) ||
      vehicleObj.name ||
      'Not available';
    const fleetType =
      item.fleet_type ||
      vehicleObj.fleet_type ||
      fleetObj.fleet_type ||
      item.vehicle_type ||
      vehicleObj.type ||
      'Open Fleet';
    const additionalVehicles =
      item.additional_vehicles_count ??
      (Array.isArray(item.vehicles) && item.vehicles.length > 1 ? item.vehicles.length - 1 : undefined);

    // Driver details
    const driverObj = item.driver as any;
    const driverName =
      item.driver_name ||
      driverObj?.name ||
      driverObj?.driver_name ||
      (typeof item.driver === 'string' ? item.driver : '') ||
      'Not available';
    const driverPhone =
      item.driver_phone ||
      driverObj?.phone ||
      driverObj?.mobile ||
      item.driver_mobile ||
      driverObj?.mobile_number ||
      undefined;

    // Shipper details
    const shipperCompany =
      item.company_name ||
      item.shipper_company ||
      item.shipper?.company_name ||
      item.shipper?.company ||
      item.shipper_name ||
      'Not available';
    const shipperContact =
      item.shipper_contact ||
      item.contact_person ||
      item.shipper?.name ||
      item.shipper_name ||
      undefined;

    // Load details
    const loadWeightVal =
      item.total_load ||
      item.weight ||
      item.load_weight ||
      item.quantity ||
      item.capacity ||
      '';
    const loadUnitVal = getCapacityUnitLabel(
      item.weight_unit || item.capacity_unit || item.unit || item.load_unit || 'Ton'
    );
    const totalLoad = loadWeightVal ? `${loadWeightVal} ${loadUnitVal}` : 'Not available';

    // Data-driven progress determination via getShipmentProgress
    const progressResult = getShipmentProgress(item);

    // Attached documents mapping (POD, E-Way Bill, Agreements, Attachments)
    const podDocuments = parsePodAttachments(item);
    const ewayDocuments = parseEwayAttachments(item);
    const allDocuments: PODAttachment[] = [
      ...podDocuments,
      ...ewayDocuments.filter((e) => !podDocuments.some((p) => p.url === e.url)),
    ];
    const hasPodUploaded = podDocuments.length > 0;
    const hasDocumentsUploaded = allDocuments.length > 0;

    // Pickup & Delivery Security Verification Codes
    const rawPickup =
      item.pickup_code ||
      item.pickup_otp ||
      item.pickupCode ||
      item.start_trip_otp ||
      item.start_otp ||
      item.origin_otp ||
      item.pickup_pin ||
      item.origin_code ||
      item.loading_code ||
      item.pickup_security_code ||
      item.start_code ||
      item.load?.pickup_code ||
      item.trip?.pickup_code ||
      null;
    const pickupCode = rawPickup != null ? String(rawPickup).trim() : null;

    const rawDelivery =
      item.delivery_code ||
      item.delivery_otp ||
      item.deliveryCode ||
      item.end_trip_otp ||
      item.end_otp ||
      item.destination_otp ||
      item.delivery_pin ||
      item.destination_code ||
      item.unloading_code ||
      item.delivery_security_code ||
      item.end_code ||
      item.drop_code ||
      item.drop_otp ||
      item.load?.delivery_code ||
      item.trip?.delivery_code ||
      null;
    const deliveryCode = rawDelivery != null ? String(rawDelivery).trim() : null;

    return {
      id,
      lrNumber,
      category,
      shipperName,
      material,
      source,
      destination,
      sourceCoordinates,
      destinationCoordinates,
      currentLocation,
      currentLocationText,
      distance,
      status: isSos ? 'SOS' : rawStatus,
      isSos,
      sosDetails,
      lastUpdatedText,
      routeSubtitle,
      originDetail: useDriverStart
        ? {
            city: source,
            dateTime: undefined,
            startedTime: driverStartedAt ? `Started on ${formatDateTimeDisplay(driverStartedAt)}` : 'Not started',
          }
        : {
            city: source,
            dateTime: originDateTime !== '--' ? originDateTime : undefined,
            startedTime: originStartedTime,
          },
      destinationDetail: useDriverStart
        ? {
            city: destination,
            dateTime: item.delivered_at ? formatDateTimeDisplay(item.delivered_at) : undefined,
            eta: driverEtaText,
          }
        : {
            city: destination,
            dateTime: destinationDateTime !== '--' ? destinationDateTime : undefined,
            eta: destinationEta,
          },
      checkpoint,
      vehicle: {
        number: vehicleNumber,
        fleetType,
        additionalCount: additionalVehicles,
      },
      driver: {
        name: driverName,
        phone: driverPhone,
      },
      shipper: {
        company: shipperCompany,
        contactName: shipperContact,
      },
      load: {
        material: material || 'General Cargo',
        totalLoad,
      },
      pickupCode,
      deliveryCode,
      podDocuments,
      ewayDocuments,
      documents: allDocuments,
      hasPodUploaded,
      hasDocumentsUploaded,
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

export const mapActiveShipmentCards = (
  rawResponse?: ActiveShipmentsRawResponse | null
): ActiveShipmentCardViewModel[] => {
  return mapActiveShipmentsResponse(rawResponse) as unknown as ActiveShipmentCardViewModel[];
};

export default mapActiveShipmentsResponse;


