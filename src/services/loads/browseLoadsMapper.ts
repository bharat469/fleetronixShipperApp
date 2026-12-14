import { getCapacityUnitLabel } from '../../helpers/capacityHelper';
import {
  RawBrowseLoadItem,
  RawBrowseLoadsResponse,
  LoadCardViewModel,
  LoadStatusType,
} from '../../types/loads/browseLoads';
import { formatDateTimeDisplay, formatShortDate } from '../../helpers/dateUtils';

/**
 * Extracts initials from company or shipper name (e.g. "Maersk Pvt Ltd" -> "MP", "Delhivery" -> "DE")
 */
export const extractCompanyInitials = (name?: string | null): string => {
  if (!name || name.trim() === '' || name.trim() === '--') {
    return '--';
  }
  const cleanName = name.trim();
  const words = cleanName.split(/\s+/).filter((w) => w.length > 0);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  if (cleanName.length >= 2) {
    return cleanName.slice(0, 2).toUpperCase();
  }
  return cleanName[0].toUpperCase();
};

/**
 * Maps raw backend status to normalized UI status type
 */
export const mapStatusType = (rawStatus?: string | null): LoadStatusType => {
  if (!rawStatus) return 'open';
  const lower = rawStatus.toLowerCase().trim();
  if (lower.includes('accept') || lower.includes('confirmed') || lower.includes('assigned') || lower.includes('transit')) {
    return 'accepted';
  }
  if (lower.includes('reject') || lower.includes('cancel') || lower.includes('dispute')) {
    return 'rejected';
  }
  if (lower.includes('request') || lower.includes('pending') || lower.includes('quote') || lower.includes('applied')) {
    return 'requested';
  }
  return 'open';
};

/**
 * Formats distance with "kms" unit
 */
export const formatDistance = (
  rawDistance?: number | string | null
): string => {
  if (rawDistance === null || rawDistance === undefined || rawDistance === '') {
    return '-- kms';
  }
  if (typeof rawDistance === 'number') {
    return `${Math.round(rawDistance)} kms`;
  }
  const clean = String(rawDistance).trim();
  if (/kms?$/i.test(clean)) {
    return clean;
  }
  const num = parseFloat(clean);
  if (!isNaN(num)) {
    return `${Math.round(num)} kms`;
  }
  return `${clean} kms`;
};

/**
 * Formats weight and payload into displayable unit string (e.g. "900 Ton", "100 KG").
 * The API sends `load_unit` as a code (1 KG, 2 Ton, 3 Quintal, 4 LBS) or a name;
 * with no unit at all the bare value is shown rather than guessing one.
 */
export const formatWeight = (
  payload?: number | string | null,
  unit?: string | number | null,
  weight?: number | string | null
): string => {
  const hasUnit = unit !== undefined && unit !== null && String(unit).trim() !== '';
  const unitLabel = hasUnit ? getCapacityUnitLabel(unit) : '';
  const value =
    payload !== undefined && payload !== null && payload !== ''
      ? payload
      : weight !== undefined && weight !== null && weight !== ''
      ? weight
      : undefined;

  if (value === undefined) return '--';
  return unitLabel ? `${value} ${unitLabel}` : String(value);
};

/**
 * Formats location text (combining city, state or address)
 */
export const formatLocation = (
  city?: string | null,
  state?: string | null,
  address?: string | null,
  fallback = '--'
): string => {
  if (address && address.trim().length > 0) {
    return address.trim();
  }
  if (city && state && city.trim() !== state.trim()) {
    return `${city.trim()}, ${state.trim()}`;
  }
  if (city && city.trim().length > 0) {
    return city.trim();
  }
  if (state && state.trim().length > 0) {
    return state.trim();
  }
  return fallback;
};

/**
 * Checks if the load has valid latitude and longitude coordinates.
 * Only loads with confirmed lat/long coordinates are eligible for "EXACT LOCATION RECEIVED".
 */
export const hasCoordinates = (item?: RawBrowseLoadItem | any): boolean => {
  if (!item) return false;

  const isValidCoord = (val: any): boolean => {
    if (val === undefined || val === null || val === '') return false;
    const num = Number(val);
    return !isNaN(num) && num !== 0;
  };

  // 1. Explicit source/origin latitude & longitude
  const hasSource =
    isValidCoord(
      item.source_latitude ??
        item.source_lat ??
        item.pickup_latitude ??
        item.origin_latitude
    ) &&
    isValidCoord(
      item.source_longitude ??
        item.source_lng ??
        item.source_long ??
        item.pickup_longitude ??
        item.origin_longitude
    );

  // 2. Explicit destination latitude & longitude
  const hasDestination =
    isValidCoord(
      item.destination_latitude ??
        item.destination_lat ??
        item.drop_latitude
    ) &&
    isValidCoord(
      item.destination_longitude ??
        item.destination_lng ??
        item.destination_long ??
        item.drop_longitude
    );

  // 3. Generic latitude & longitude
  const hasGeneric =
    isValidCoord(item.latitude ?? item.lat) &&
    isValidCoord(item.longitude ?? item.long ?? item.lng ?? item.lon);

  // 4. Array coordinates: [lng, lat] or [lat, lng]
  const hasArrayCoords =
    (Array.isArray(item.coordinates) &&
      item.coordinates.length >= 2 &&
      item.coordinates.every(isValidCoord)) ||
    (Array.isArray(item.source_coordinates) &&
      item.source_coordinates.length >= 2 &&
      item.source_coordinates.every(isValidCoord)) ||
    (Array.isArray(item.destination_coordinates) &&
      item.destination_coordinates.length >= 2 &&
      item.destination_coordinates.every(isValidCoord)) ||
    (Array.isArray(item.location?.coordinates) &&
      item.location.coordinates.length >= 2 &&
      item.location.coordinates.every(isValidCoord));

  return hasSource || hasDestination || hasGeneric || hasArrayCoords;
};

export type PublicQuoteState = 'new' | 'quoted' | 'accepted' | 'none';

/**
 * Transporter Public Listing (GET /loads/browse): where this transporter stands on a load.
 * accepted: own quote accepted (my_quote_status) or this transporter is the selected one;
 * quoted: own quote sent, not accepted; new: not quoted and still open to quotes;
 * none: the load went to another transporter.
 */
export const getPublicQuoteState = (item: LoadCardViewModel, currentUserId?: string): PublicQuoteState => {
  const raw = (item.raw || {}) as any;
  const myQuoteStatus = String(raw.my_quote_status || '').toLowerCase();
  const selectedId = raw.selected_transporter_id ? String(raw.selected_transporter_id) : undefined;
  if (myQuoteStatus === 'accepted' || (selectedId && currentUserId && selectedId === String(currentUserId))) {
    return 'accepted';
  }
  if (item.statusType === 'accepted' || selectedId) {
    return 'none';
  }
  if (raw.has_quoted === true || raw.my_quote_id) {
    return 'quoted';
  }
  return 'new';
};

/**
 * Masks a mobile number keeping the first two and last two digits (e.g. "8302526512" -> "83******12")
 */
export const maskMobileNumber = (mobile?: string | number | null): string | undefined => {
  const digits = String(mobile ?? '').replace(/\D/g, '');
  if (digits.length < 5) return undefined;
  return `${digits.slice(0, 2)}${'*'.repeat(digits.length - 4)}${digits.slice(-2)}`;
};

export interface BrowseLoadsMapOptions {
  // GET /loads/quote-requests/received echoes the transporter's own quote back as
  // counter_amount, so a counter equal to the quoted amount is not a shipper counter
  transporterQuoteRequests?: boolean;
  // Transporter Loads: the trip has not started, so show only the planned dates (no times)
  dateOnly?: boolean;
}

// "2026-10-28T14:30:00+05:30" -> "28 Oct 2026" (the date as the API wrote it, no time)
const formatDateOnly = (dateStr?: string | null): string => {
  const datePart = dateStr ? String(dateStr).slice(0, 10) : '';
  return /^\d{4}-\d{2}-\d{2}$/.test(datePart) ? formatShortDate(datePart) : formatDateTimeDisplay(dateStr);
};

/**
 * Normalizes and maps a single raw load item from backend into LoadCardViewModel
 */
export const mapBrowseLoadItem = (
  item: RawBrowseLoadItem,
  index = 0,
  options?: BrowseLoadsMapOptions
): LoadCardViewModel => {
  const loadId = item.load_id || (item as any)?.loadId || item._id || (item.id !== undefined ? String(item.id) : undefined);
  const id = String(item.load_id || (item as any)?.loadId || item._id || item.id || `load-${index}`);
  const loadNumber = item.load_number || item.reference_number || item.lr_number || item.load_id || id;
  const companyName =
    item.shipper_company_name ||
    item.company_name ||
    item.transporter_company_name ||
    item.shipper_name ||
    item.transporter_name ||
    '--';
  const companyInitials = extractCompanyInitials(companyName);

  const rawStatus = item.status || 'Open';
  const statusType = mapStatusType(rawStatus);

  // Capitalize display status: e.g. "accepted" -> "Accepted", "open" -> "Open"
  const formattedStatus =
    rawStatus.length > 0
      ? rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1)
      : 'Open';

  const origin = formatLocation(
    item.source_city,
    item.source_state,
    item.source_address || item.source,
    '--'
  );
  const formatLoadDate = options?.dateOnly ? formatDateOnly : formatDateTimeDisplay;
  const originDate = formatLoadDate(
    item.source_datetime || item.pickup_datetime || item.pickup_time || item.created_at
  );

  const destination = formatLocation(
    item.destination_city,
    item.destination_state,
    item.destination_address || item.destination,
    '--'
  );
  const destinationDate = formatLoadDate(
    item.destination_datetime || item.drop_datetime || item.drop_time || item.expires_at
  );

  const distance = formatDistance(
    item.distance ?? item.estimated_distance_km ?? item.distance_km
  );

  const material =
    item.type_of_material ||
    item.nature_of_material ||
    item.material ||
    item.material_type ||
    '--';

  const vehicleType =
    item.vehicle_type || item.truck_type || '--';

  const weight = formatWeight(
    item.max_payload,
    item.load_unit ?? item.weight_unit ?? item.max_payload_unit,
    item.weight
  );

  const chatCount = Number(item.chat_count ?? item.unread_messages_count ?? 0);
  const hasChat = chatCount > 0;

  const contactPerson =
    item.contact_person ||
    item.contact_name ||
    item.user_name ||
    (item as any)?.contact ||
    (item as any)?.shipper_details?.name ||
    undefined;

  const shipperContact = (item as any)?.shipper_contact;
  const shipperCompanyName = shipperContact?.company || item.shipper_company_name || undefined;
  const shipperContactName = shipperContact?.name || undefined;
  const shipperMobileMasked = maskMobileNumber(shipperContact?.mobile);

  const quoteId =
    item.quote_id ||
    (item as any)?.quoteId ||
    item.latest_quote?._id ||
    item.quote?._id ||
    item.quotes?.[0]?._id ||
    undefined;

  const requestId =
    item.request_id ||
    item.quote_request_id ||
    (item as any)?.requestId ||
    undefined;

  const quoteStatus =
    item.quote_status ||
    (item as any)?.quoteStatus ||
    item.latest_quote?.status ||
    item.quote?.status ||
    undefined;

  const paymentStatus =
    item.payment_status ||
    (item as any)?.paymentStatus ||
    (item as any)?.payment_details?.status ||
    undefined;

  const quotedAmount =
    item.quoted_amount ??
    item.quote_amount ??
    item.latest_quote?.total_amount ??
    item.latest_quote?.base_freight_rate ??
    item.quote?.total_amount ??
    item.quote?.base_freight_rate ??
    item.lowest_quote_amount ??
    undefined;

  const rawCounterAmount =
    item.counter_amount ??
    item.counter_offer_amount ??
    item.latest_quote?.counter_amount ??
    item.quote?.counter_amount ??
    undefined;
  // The API sends counter_amount: 0 on fresh requests; zero is "no counter", not a ₹0 offer
  const isOwnQuoteEcho =
    options?.transporterQuoteRequests === true &&
    quotedAmount !== undefined &&
    Number(rawCounterAmount) === Number(quotedAmount);
  const counterAmount = Number(rawCounterAmount) > 0 && !isOwnQuoteEcho ? rawCounterAmount : undefined;

  const amountReceived =
    (item as any)?.amount_received ??
    (item as any)?.paid_amount ??
    (item as any)?.advance_amount ??
    (item as any)?.advance_payment ??
    (item as any)?.payment_details?.amount_paid ??
    undefined;

  const remainingAmount =
    (item as any)?.remaining_amount ??
    (item as any)?.pending_amount ??
    (item as any)?.balance_amount ??
    (quotedAmount !== undefined && amountReceived !== undefined
      ? Math.max(0, Number(quotedAmount) - Number(amountReceived))
      : undefined);

  // Exact location status: ONLY when actual lat and long coordinates exist
  let exactLocationStatus: string | undefined = undefined;
  if (hasCoordinates(item)) {
    exactLocationStatus = 'EXACT LOCATION RECEIVED';
  }

  // Payment approval eligibility
  const rawPaymentStatusStr = String(paymentStatus || '').toLowerCase();
  const rawLoadStatusStr = String(item.status || '').toLowerCase();
  const canApprovePayment =
    item.can_approve_payment === true ||
    rawPaymentStatusStr === 'initiated' ||
    rawPaymentStatusStr === 'pending_approval' ||
    rawPaymentStatusStr === 'unapproved' ||
    rawLoadStatusStr === 'payment_initiated' ||
    rawLoadStatusStr.includes('approve payment');

  // Quote approval eligibility (transporter needs to approve/reject shipper counter or offer)
  const rawQuoteStatusStr = String(quoteStatus || '').toLowerCase();
  const hasCounter = Boolean(counterAmount);
  const canApproveQuote =
    !canApprovePayment &&
    (hasCounter ||
      rawQuoteStatusStr === 'countered' ||
      rawQuoteStatusStr === 'pending_transporter' ||
      rawQuoteStatusStr === 'transporter_action_required' ||
      rawLoadStatusStr.includes('counter'));

  // Transporter needs to send quote
  const needsQuote =
    !canApprovePayment &&
    !canApproveQuote &&
    (statusType === 'requested' || rawLoadStatusStr.includes('request')) &&
    (!quotedAmount || item.quote_count === 0);

  return {
    id,
    load_id: loadId,
    loadId,
    loadNumber,
    companyName,
    transporter_company_name: item.transporter_company_name || item.transporter_name || undefined,
    transporterCompanyName: item.transporter_company_name || item.transporter_name || undefined,
    companyInitials,
    contactPerson,
    shipperCompanyName,
    shipperContactName,
    shipperMobileMasked,
    status: formattedStatus,
    statusType,
    origin,
    originDate,
    destination,
    destinationDate,
    distance,
    material,
    vehicleType,
    weight,
    chatCount,
    hasChat,
    exactLocationStatus,
    quotedAmount,
    counterAmount,
    amountReceived,
    remainingAmount,
    quoteId,
    requestId,
    quoteStatus,
    paymentStatus,
    canApprovePayment,
    canApproveQuote,
    needsQuote,
    raw: item,
  };
};

/**
 * Maps raw backend response (array or wrapped object) into LoadCardViewModel[]
 */
export const mapBrowseLoadsResponse = (
  response: RawBrowseLoadsResponse | any,
  options?: BrowseLoadsMapOptions
): LoadCardViewModel[] => {
  if (!response) return [];

  let rawList: RawBrowseLoadItem[] = [];

  if (Array.isArray(response)) {
    rawList = response;
  } else if (response && typeof response === 'object') {
    if (Array.isArray(response.data)) {
      rawList = response.data;
    } else if (Array.isArray(response.loads)) {
      rawList = response.loads;
    } else if (Array.isArray(response.results)) {
      rawList = response.results;
    } else if (Array.isArray(response.items)) {
      rawList = response.items;
    }
  }

  return rawList.map((item, index) => mapBrowseLoadItem(item, index, options));
};

export default {
  extractCompanyInitials,
  mapStatusType,
  formatDistance,
  formatWeight,
  formatLocation,
  mapBrowseLoadItem,
  mapBrowseLoadsResponse,
};
