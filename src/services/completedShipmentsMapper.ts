import {
  CompletedShipmentsRawResponse,
  CompletedShipmentViewModel,
  PODAttachment,
  RawActiveShipmentItem,
} from '../api/types/shipments';
import { formatDateTimeDisplay } from '../helpers/dateUtils';
import { getCapacityUnitLabel } from '../helpers/capacityHelper';
import ENV from '../config/env';

/**
 * Normalizes file URLs to absolute paths using API_HOST if relative
 */
export const resolveFileUrl = (url?: string | null): string => {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('file://')) {
    return trimmed;
  }
  const host = ENV.API_HOST.replace(/\/+$/, '');
  const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${host}${path}`;
};

/**
 * Detects if a URL or filename is an image
 */
export const isImageFile = (urlOrName?: string | null, mimeType?: string | null): boolean => {
  if (mimeType && mimeType.toLowerCase().startsWith('image/')) return true;
  if (!urlOrName) return false;
  const lower = urlOrName.toLowerCase().split('?')[0];
  return (
    lower.endsWith('.png') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.webp') ||
    lower.endsWith('.gif') ||
    lower.endsWith('.heic')
  );
};

/**
 * Detects if a URL or filename is a PDF document
 */
export const isPdfFile = (urlOrName?: string | null, mimeType?: string | null): boolean => {
  if (mimeType && mimeType.toLowerCase().includes('pdf')) return true;
  if (!urlOrName) return false;
  const lower = urlOrName.toLowerCase().split('?')[0];
  return lower.endsWith('.pdf');
};

/**
 * Safely flattens attachment arrays or dictionary maps (e.g. { image: [...], pdf: [...], document: [...] }) into a flat list
 */
export function flattenAttachmentSource(source: any, list: any[]): void {
  if (!source) return;
  if (Array.isArray(source)) {
    source.forEach((item) => flattenAttachmentSource(item, list));
  } else if (typeof source === 'object') {
    if (
      source.url ||
      source.path ||
      source.file_url ||
      source.file_path ||
      source.download_url ||
      source.filename ||
      source.original_filename ||
      source.name
    ) {
      list.push(source);
    } else {
      // It's a dictionary like { image: [...], pdf: [...], document: [...] }
      Object.values(source).forEach((val) => {
        flattenAttachmentSource(val, list);
      });
    }
  } else if (typeof source === 'string' && source.trim().length > 0) {
    list.push(source);
  }
}

/**
 * Extracts and maps POD attachments from various backend formats
 */
export const parsePodAttachments = (item: RawActiveShipmentItem): PODAttachment[] => {
  const attachments: PODAttachment[] = [];
  const rawList: any[] = [];

  flattenAttachmentSource(item.pod_documents, rawList);
  flattenAttachmentSource(item.pod_files, rawList);
  flattenAttachmentSource(item.proof_of_delivery, rawList);
  flattenAttachmentSource((item as any).proof_of_deliveries, rawList);
  flattenAttachmentSource((item as any).pod_urls, rawList);
  flattenAttachmentSource((item as any).pod_image_url, rawList);
  flattenAttachmentSource((item as any).pod_url, rawList);
  flattenAttachmentSource((item as any).proof_of_delivery_url, rawList);

  if (Array.isArray(item.documents)) {
    item.documents.forEach((doc) => {
      const docType = String(doc.type || doc.document_type || doc.name || '').toLowerCase();
      if (docType.includes('pod') || docType.includes('delivery') || !item.pod_documents) {
        flattenAttachmentSource(doc, rawList);
      }
    });
  }

  if (Array.isArray(item.attachments)) {
    flattenAttachmentSource(item.attachments, rawList);
  }

  rawList.forEach((raw, idx) => {
    let rawUrl = '';
    let name = `POD Document ${idx + 1}`;
    let mimeType: string | undefined = undefined;
    let id = `pod-${idx}`;

    if (typeof raw === 'string') {
      rawUrl = raw;
      const parts = raw.split('/');
      name = parts[parts.length - 1]?.split('?')[0] || name;
    } else if (raw && typeof raw === 'object') {
      rawUrl = raw.url || raw.file_url || raw.file_path || raw.path || raw.download_url || '';
      name =
        raw.original_filename ||
        raw.original_name ||
        raw.name ||
        raw.file_name ||
        raw.filename ||
        raw.title ||
        name;
      mimeType = raw.mime_type || raw.content_type || raw.type;
      id = String(raw.id || raw._id || id);
    }

    if (rawUrl && rawUrl.trim().length > 0) {
      const resolved = resolveFileUrl(rawUrl);
      const isImg = isImageFile(resolved, mimeType);
      const isPdf = isPdfFile(resolved, mimeType);

      attachments.push({
        id,
        url: resolved,
        name,
        mimeType,
        isImage: isImg,
        isPdf,
        thumbnailUrl: isImg ? resolved : undefined,
      });
    }
  });

  return attachments;
};

/**
 * Extracts and maps E-way bill / ebay files from various backend formats
 */
export const parseEwayAttachments = (item: RawActiveShipmentItem): PODAttachment[] => {
  const attachments: PODAttachment[] = [];
  const rawList: any[] = [];

  const rawAny = item as any;
  flattenAttachmentSource(rawAny.ebay_files, rawList);
  flattenAttachmentSource(rawAny.eway_files, rawList);
  flattenAttachmentSource(rawAny.ebay_file, rawList);
  flattenAttachmentSource(rawAny.eway_file, rawList);
  flattenAttachmentSource(rawAny.eway_bill_files, rawList);
  flattenAttachmentSource(rawAny.eway_documents, rawList);
  flattenAttachmentSource(rawAny.eway_bill, rawList);
  flattenAttachmentSource(rawAny.eway_url, rawList);

  if (Array.isArray(item.documents)) {
    item.documents.forEach((doc) => {
      const docType = String(doc.type || doc.document_type || doc.name || doc.title || '').toLowerCase();
      if (
        docType.includes('ebay') ||
        docType.includes('eway') ||
        docType.includes('bill') ||
        docType.includes('e-way')
      ) {
        flattenAttachmentSource(doc, rawList);
      }
    });
  }

  rawList.forEach((raw, idx) => {
    let rawUrl = '';
    let name = `E-way Bill ${idx + 1}`;
    let mimeType: string | undefined = undefined;
    let id = `eway-${idx}`;

    if (typeof raw === 'string') {
      rawUrl = raw;
      const parts = raw.split('/');
      name = parts[parts.length - 1]?.split('?')[0] || name;
    } else if (raw && typeof raw === 'object') {
      rawUrl = raw.url || raw.file_url || raw.file_path || raw.path || raw.download_url || '';
      name =
        raw.original_filename ||
        raw.original_name ||
        raw.name ||
        raw.file_name ||
        raw.filename ||
        raw.title ||
        name;
      mimeType = raw.mime_type || raw.content_type || raw.type;
      id = String(raw.id || raw._id || id);
    }

    if (rawUrl && rawUrl.trim().length > 0) {
      const resolved = resolveFileUrl(rawUrl);
      const isImg = isImageFile(resolved, mimeType);
      const isPdf = isPdfFile(resolved, mimeType);

      attachments.push({
        id,
        url: resolved,
        name,
        mimeType,
        isImage: isImg,
        isPdf,
        thumbnailUrl: isImg ? resolved : undefined,
      });
    }
  });

  return attachments;
};

/**
 * Transforms raw completed shipments API response into strongly typed CompletedShipmentViewModel[]
 */
export const mapCompletedShipmentsResponse = (
  rawResponse?: CompletedShipmentsRawResponse | null
): CompletedShipmentViewModel[] => {
  if (!rawResponse) return [];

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
    const id = String(item.id || item.shipment_id || item.load_id || item.load_number || `completed-${index}`);
    const lrNumber =
      item.load_number || item.lr_number || item.reference_number || item.shipment_id || String(item.id || '--');

    // Source & Destination parsing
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

    if (!source || source === '-') source = 'Mumbai';
    if (!destination || destination === '-') destination = 'Bangalore';

    // Route Subtitle
    const routeSubtitle = item.source_dest || `${source} → ${destination}`;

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
      'Steel Coils'
    ).trim();

    // Status and Delay
    const rawStatus = (item.status || item.delivery_status || 'Delivered').trim();
    const rawStatusLower = rawStatus.toLowerCase();
    const isDelayed =
      rawStatusLower.includes('delay') ||
      !!item.is_delayed ||
      (typeof item.delayed_days === 'number' && item.delayed_days > 0) ||
      (typeof item.delay_days === 'number' && item.delay_days > 0);

    let delayText: string | undefined = undefined;
    if (item.delay_text && typeof item.delay_text === 'string') {
      delayText = item.delay_text;
    } else if (item.delay_reason && typeof item.delay_reason === 'string') {
      delayText = item.delay_reason;
    } else if (item.delayed_days) {
      delayText = `Delayed for ${item.delayed_days} day${item.delayed_days > 1 ? 's' : ''} at destination`;
    } else if (item.delay_days) {
      delayText = `Delayed for ${item.delay_days} day${item.delay_days > 1 ? 's' : ''} at destination`;
    } else if (isDelayed) {
      delayText = 'Delayed at destination';
    }

    const deliveryStatusText = item.delivery_status || (isDelayed ? 'Delivered' : undefined);

    // Timestamps
    const pickupDateTime = formatDateTimeDisplay(
      item.picked_up_at || item.trip_start_time || item.assigned_at || item.created_at
    );
    const deliveryDateTime = formatDateTimeDisplay(
      item.delivered_at || item.completed_at || item.trip_end_time || item.expected_delivery_date
    );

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
      'Not assigned';
    const fleetType =
      item.fleet_type ||
      vehicleObj.fleet_type ||
      fleetObj.fleet_type ||
      item.vehicle_type ||
      vehicleObj.type ||
      'Standard';
    const additionalVehicles =
      item.additional_vehicles_count ??
      (Array.isArray(item.vehicles) && item.vehicles.length > 1 ? item.vehicles.length - 1 : 0);

    // Driver details
    const driverObj = item.driver as any;
    const driverName =
      item.driver_name ||
      driverObj?.name ||
      driverObj?.driver_name ||
      (typeof item.driver === 'string' ? item.driver : '') ||
      'Not assigned';
    const driverPhone =
      item.driver_phone ||
      driverObj?.phone ||
      driverObj?.mobile ||
      item.driver_mobile ||
      undefined;

    // Shipper details
    const shipperObj = item.shipper as any;
    const shipperCompany =
      item.company_name ||
      item.shipper_company ||
      shipperObj?.company_name ||
      shipperObj?.company ||
      item.shipper_name ||
      'Not available';
    const shipperContact =
      item.shipper_contact ||
      item.contact_person ||
      shipperObj?.name ||
      item.shipper_name ||
      undefined;

    // Load details
    const loadWeightVal =
      item.total_load ??
      item.weight ??
      item.load_weight ??
      item.quantity ??
      item.capacity;
    const loadUnitVal = getCapacityUnitLabel(
      item.weight_unit || item.capacity_unit || item.unit || item.load_unit || 'Ton'
    );
    const totalLoad = loadWeightVal != null ? `${loadWeightVal} ${loadUnitVal.toLowerCase()}s` : 'Not specified';

    // POD Attachments
    const podDocuments = parsePodAttachments(item);
    const hasPodUploaded = podDocuments.length > 0;

    // Rating / Feedback score
    let rating: number | undefined = undefined;
    if (typeof item.rating === 'number') {
      rating = item.rating;
    } else if (typeof item.stars === 'number') {
      rating = item.stars;
    } else if (item.feedback_score) {
      rating = Number(item.feedback_score);
    }

    // Transporter / Aggregator details
    const transporterObj = typeof item.transporter === 'object' && item.transporter !== null ? item.transporter : null;
    const transporterName =
      item.transporter_name ||
      item.aggregator_name ||
      transporterObj?.name ||
      transporterObj?.company_name ||
      (typeof item.transporter === 'string' ? item.transporter : undefined) ||
      'Vaishali Chandna';
    const transporterRole =
      item.transporter_role ||
      transporterObj?.role ||
      transporterObj?.type ||
      'Local Aggregator';

    const rawMongoId = String(item._id || item.id || item.shipment_id || id);
    const loadId = item.load_id || item.load_number || item.reference_number || lrNumber;
    const subTripObj = Array.isArray(item.sub_trips) && item.sub_trips.length > 0 ? item.sub_trips[0] : null;
    const tripId =
      (subTripObj?.trip_id && !String(subTripObj.trip_id).startsWith('TRIP') ? String(subTripObj.trip_id) : undefined) ||
      (item.trip_id && !String(item.trip_id).startsWith('TRIP') ? String(item.trip_id) : undefined) ||
      rawMongoId;
    const podStatus = item.approval_status || item.pod_status || item.status || 'Pending';
    const podRemark = item.approval_remark || item.remark || item.rejection_reason || item.pod_remark || undefined;
    const ewayDocuments = parseEwayAttachments(item);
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
      rawId: rawMongoId,
      loadId,
      tripId,
      lrNumber,
      category,
      status: isDelayed ? 'Delayed' : rawStatus,
      podStatus,
      podRemark,
      isDelayed,
      delayText,
      deliveryStatusText,
      routeSubtitle,
      source,
      destination,
      pickupDateTime: pickupDateTime !== '--' ? pickupDateTime : undefined,
      deliveryDateTime: deliveryDateTime !== '--' ? deliveryDateTime : undefined,
      vehicle: {
        number: vehicleNumber,
        fleetType,
        additionalCount: additionalVehicles,
      },
      driver: {
        name: driverName,
        phone: driverPhone,
      },
      transporter: {
        name: transporterName,
        role: transporterRole,
      },
      shipper: {
        company: shipperCompany,
        contactName: shipperContact,
      },
      load: {
        material: material || category || 'Steel Coils',
        totalLoad,
      },
      pickupCode,
      deliveryCode,
      podDocuments,
      ewayDocuments,
      hasPodUploaded,
      rating,
      raw: item,
    };
  });
};

export default mapCompletedShipmentsResponse;
