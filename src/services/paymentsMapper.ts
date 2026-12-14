import {
  RawPaymentItem,
  PaymentHistoryResponse,
  PaymentCardViewModel,
} from '../api/types/payments';

/**
 * Extracts list of RawPaymentItem from various API response shapes
 */
export const extractPaymentList = (
  response?: PaymentHistoryResponse | RawPaymentItem[] | any
): RawPaymentItem[] => {
  if (!response) return [];
  if (Array.isArray(response)) return response;
  if (Array.isArray(response.data)) return response.data;
  if (response.data && typeof response.data === 'object') {
    if (Array.isArray(response.data.items)) return response.data.items;
    if (Array.isArray(response.data.payments)) return response.data.payments;
    if (Array.isArray(response.data.history)) return response.data.history;
  }
  if (Array.isArray(response.items)) return response.items;
  if (Array.isArray(response.payments)) return response.payments;
  if (Array.isArray(response.history)) return response.history;
  return [];
};

/**
 * Formats a numeric or string amount to Indian Rupees format as shown in screenshot (e.g. "Rs. 6600")
 */
export const formatPaymentAmount = (rawAmount?: number | string | null): string => {
  if (rawAmount == null || rawAmount === '') return 'Rs. 0';
  const num = typeof rawAmount === 'number' ? rawAmount : parseFloat(String(rawAmount).replace(/[^0-9.-]+/g, ''));
  if (isNaN(num)) return 'Rs. 0';

  // Format integer values cleanly without .00 if whole number, e.g. "Rs. 6600", "Rs. 10000"
  return `Rs. ${num % 1 === 0 ? num.toString() : num.toFixed(2)}`;
};

/**
 * Normalizes payment mode to uppercase with underscores, matching screenshot e.g. "UPI", "NEFT_RTGS"
 */
export const normalizePaymentMode = (rawMode?: string | null): string => {
  if (!rawMode || rawMode.trim().length === 0) return 'UPI';
  const clean = rawMode.trim();
  const lower = clean.toLowerCase();

  if (lower.includes('upi')) return 'UPI';
  if (lower.includes('neft') || lower.includes('rtgs')) return 'NEFT_RTGS';
  if (lower.includes('bank') || lower.includes('transfer')) return 'BANK_TRANSFER';
  if (lower.includes('card') || lower.includes('debit') || lower.includes('credit')) return 'CARD';
  if (lower.includes('cash')) return 'CASH';
  if (lower.includes('net') || lower.includes('banking')) return 'NET_BANKING';

  return clean.toUpperCase().replace(/\s+/g, '_');
};

/**
 * Normalizes payment status & status type
 */
export const normalizePaymentStatus = (
  rawStatus?: string | null
): { status: string; statusType: 'completed' | 'pending' | 'failed' | 'processing' | 'other'; isCompleted: boolean } => {
  const clean = (rawStatus || 'Completed').trim();
  const lower = clean.toLowerCase();

  if (
    lower.includes('complete') ||
    lower.includes('success') ||
    lower.includes('paid') ||
    lower.includes('approve')
  ) {
    return { status: 'Completed', statusType: 'completed', isCompleted: true };
  }

  if (lower.includes('pend') || lower.includes('await') || lower.includes('unpaid')) {
    return { status: 'Pending', statusType: 'pending', isCompleted: false };
  }

  if (lower.includes('fail') || lower.includes('reject') || lower.includes('cancel')) {
    return { status: 'Failed', statusType: 'failed', isCompleted: false };
  }

  if (lower.includes('process') || lower.includes('transit')) {
    return { status: 'Processing', statusType: 'processing', isCompleted: false };
  }

  // Capitalize first letter of whatever was returned
  const formatted = clean.charAt(0).toUpperCase() + clean.slice(1);
  return { status: formatted, statusType: 'other', isCompleted: false };
};

/**
 * Maps a single RawPaymentItem into a PaymentCardViewModel
 */
export const mapPaymentItem = (item: RawPaymentItem, index: number = 0): PaymentCardViewModel => {
  const id = String(item._id || item.id || item.transaction_id || `pmt-${index + 1}`);
  const loadNumber = String(
    item.load_number ||
    item.load_no ||
    item.load_id ||
    item.loadId ||
    item.reference_id ||
    `LD${Date.now()}`
  );

  const rawAmountVal =
    item.amount_paid ??
    item.paid_amount ??
    item.amount ??
    item.total_amount ??
    item.totalLoad ??
    0;

  const numAmount =
    typeof rawAmountVal === 'number'
      ? rawAmountVal
      : parseFloat(String(rawAmountVal).replace(/[^0-9.-]+/g, '')) || 0;

  const formattedAmount = formatPaymentAmount(rawAmountVal);
  const paymentMode = normalizePaymentMode(
    item.payment_mode || item.mode || item.payment_method || item.payment_type
  );

  const { status, statusType, isCompleted } = normalizePaymentStatus(
    item.status || item.payment_status || item.approval_status
  );

  // Shipper name extraction
  let shipperName = 'Saqib Chaudhary';
  if (typeof item.shipper === 'object' && item.shipper !== null) {
    shipperName =
      item.shipper.name ||
      item.shipper.contact_person ||
      item.shipper_name ||
      shipperName;
  } else if (typeof item.shipper === 'string' && item.shipper.trim().length > 0) {
    shipperName = item.shipper.trim();
  } else if (item.shipper_name && item.shipper_name.trim().length > 0) {
    shipperName = item.shipper_name.trim();
  }

  // Organization name extraction
  let organizationName = 'Maersk Pvt Ltd';
  if (typeof item.shipper === 'object' && item.shipper !== null) {
    organizationName =
      item.shipper.company_name ||
      item.shipper.company ||
      item.org_name ||
      item.organization ||
      item.organization_name ||
      item.company_name ||
      organizationName;
  } else if (item.org_name && item.org_name.trim().length > 0) {
    organizationName = item.org_name.trim();
  } else if (item.organization && item.organization.trim().length > 0) {
    organizationName = item.organization.trim();
  } else if (item.organization_name && item.organization_name.trim().length > 0) {
    organizationName = item.organization_name.trim();
  } else if (item.company_name && item.company_name.trim().length > 0) {
    organizationName = item.company_name.trim();
  } else if (item.shipper_company_name && item.shipper_company_name.trim().length > 0) {
    organizationName = item.shipper_company_name.trim();
  } else if (item.shipper_company && item.shipper_company.trim().length > 0) {
    organizationName = item.shipper_company.trim();
  } else if (item.transporter_company_name && item.transporter_company_name.trim().length > 0) {
    organizationName = item.transporter_company_name.trim();
  }

  return {
    id,
    loadId: String(item.load_id || item._id || id),
    loadNumber,
    amount: numAmount,
    formattedAmount,
    paymentMode,
    status,
    statusType,
    isCompleted,
    shipperName,
    organizationName,
    date: item.paid_at || item.created_at || item.date || undefined,
    raw: item,
  };
};

/**
 * Maps raw PaymentHistoryResponse to an array of PaymentCardViewModel
 */
export const mapPaymentHistoryResponse = (
  response?: PaymentHistoryResponse | RawPaymentItem[] | any
): PaymentCardViewModel[] => {
  const rawList = extractPaymentList(response);
  return rawList.map((item, idx) => mapPaymentItem(item, idx));
};

export default mapPaymentHistoryResponse;
