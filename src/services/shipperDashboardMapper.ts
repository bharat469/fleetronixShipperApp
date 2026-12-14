import { formatWeight } from './loads/browseLoadsMapper';
import { ShipperDashboardRawResponse, RawShipperLoadItem } from '../api/types/dashboard';

export interface ShipperMetricItem {
  value: number;
  formattedValue: string;
  changeText?: string;
  isPositive?: boolean;
}

export interface ShipperRegionItem {
  region: string;
  formattedRegion: string;
  completed: number;
  remaining: number;
  count?: number;
}

export interface ShipperPaymentSummaryViewModel {
  totalAmount: number;
  formattedTotalAmount: string;
  pendingAmount: number;
  formattedPendingAmount: string;
  receivedAmount: number;
  formattedReceivedAmount: string;
  paidPercentage: number;
  pendingPercentage: number;
  hasPaymentData: boolean;
}

export interface ShipperLoadItemViewModel {
  id: string;
  lrNumber: string;
  priority?: 'HIGH' | 'MEDIUM' | 'LOW' | string;
  material?: string;
  date?: string;
  source: string;
  destination: string;
  distance?: string;
  price?: string;
  status: string;
  eta?: string;
  maxPayload?: string;
  sourceCoordinates?: { latitude: number; longitude: number };
  destinationCoordinates?: { latitude: number; longitude: number };
}

export interface ShipperDashboardViewModel {
  totalShipments: ShipperMetricItem;
  pendingQuotes: ShipperMetricItem;
  activeShipments: ShipperMetricItem;
  totalExpenses: ShipperMetricItem;
  loadByRegion: ShipperRegionItem[];
  paymentSummary: ShipperPaymentSummaryViewModel;
  recentLoads: ShipperLoadItemViewModel[];
  hasData: boolean;
}

export const formatCurrency = (amount: number | string | undefined | null): string => {
  const numeric = typeof amount === 'number' ? amount : Number(amount) || 0;
  return `₹${numeric.toLocaleString('en-IN')}`;
};

export const formatShortCurrency = (amount: number | string | undefined | null): string => {
  const numeric = typeof amount === 'number' ? amount : Number(amount) || 0;
  if (numeric >= 10000000) {
    return `₹${(numeric / 10000000).toFixed(1)}Cr`;
  }
  if (numeric >= 100000) {
    return `₹${(numeric / 100000).toFixed(1)}L`;
  }
  if (numeric >= 1000) {
    return `₹${Math.round(numeric / 1000)}k`;
  }
  return `₹${numeric}`;
};

const formatDate = (dateStr?: string | null): string | undefined => {
  if (!dateStr) return undefined;
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }
  } catch {
    // fallback
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    return dateStr.substring(0, 10);
  }
  return dateStr;
};

const formatMetric = (metric?: { value?: number; percentage_change?: number | string | null; change_type?: string | null }, isCurrency = false): ShipperMetricItem => {
  const val = metric?.value ?? 0;
  const formattedValue = isCurrency ? formatCurrency(val) : String(val);

  let changeText: string | undefined = undefined;
  let isPositive: boolean | undefined = undefined;

  if (metric?.percentage_change !== undefined && metric.percentage_change !== null) {
    const changeVal = Number(metric.percentage_change);
    if (!isNaN(changeVal)) {
      isPositive = metric.change_type === 'increase' || changeVal >= 0;
      changeText = `${isPositive ? '+' : ''}${changeVal}%`;
    }
  }

  return {
    value: val,
    formattedValue,
    changeText,
    isPositive,
  };
};

export const mapShipperDashboardResponse = (
  rawResponse?: ShipperDashboardRawResponse | null
): ShipperDashboardViewModel => {
  const data = rawResponse?.data;

  // 1. Metrics
  const totalShipments = formatMetric(data?.total_shipments);
  const pendingQuotes = formatMetric(data?.pending_quotes);
  const activeShipments = formatMetric(data?.active_shipments);
  const totalExpenses = formatMetric(data?.total_expense, true);

  // 2. Load by Region
  const loadByRegion: ShipperRegionItem[] = [];
  if (data?.load_by_region && typeof data.load_by_region === 'object') {
    Object.entries(data.load_by_region).forEach(([regionKey, val]) => {
      let completed = 0;
      let remaining = 0;
      if (val && typeof val === 'object') {
        completed = typeof val.completed === 'number' ? val.completed : Number(val.completed) || 0;
        remaining = typeof val.remaining === 'number' ? val.remaining : Number(val.remaining) || 0;
      } else if (typeof val === 'number') {
        completed = val;
        remaining = Math.max(0, 100 - completed);
      }

      // Title Case formatting (e.g. "uttar pradesh" -> "Uttar Pradesh")
      const formattedRegion = regionKey
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');

      loadByRegion.push({
        region: regionKey,
        formattedRegion,
        completed: Math.round(completed * 10) / 10,
        remaining: Math.round(remaining * 10) / 10,
      });
    });
  }

  // 3. Payment Summary
  const rawPayment = data?.payment_summary;
  const rawTotal = Number(rawPayment?.total_amount) || 0;
  const pendingAmount = Number(rawPayment?.pending_amount) || 0;
  const receivedAmount = Number(
    rawPayment?.total_received_amount ?? rawPayment?.paid_amount ?? rawPayment?.received_amount
  ) || 0;
  const totalAmount = rawTotal > 0 ? rawTotal : (receivedAmount + pendingAmount);

  let paidPercentage = 0;
  let pendingPercentage = 0;
  if (totalAmount > 0) {
    paidPercentage = Math.min(100, Math.max(0, Math.round((receivedAmount / totalAmount) * 100)));
    pendingPercentage = Math.max(0, 100 - paidPercentage);
  }

  const hasPaymentData = Boolean(totalAmount > 0 || receivedAmount > 0 || pendingAmount > 0);

  const paymentSummary: ShipperPaymentSummaryViewModel = {
    totalAmount,
    formattedTotalAmount: formatCurrency(totalAmount),
    pendingAmount,
    formattedPendingAmount: formatCurrency(pendingAmount),
    receivedAmount,
    formattedReceivedAmount: formatCurrency(receivedAmount),
    paidPercentage,
    pendingPercentage,
    hasPaymentData,
  };

  // 4. Recent Loads
  const rawLoads: RawShipperLoadItem[] = Array.isArray(data?.recent_loads) ? data.recent_loads : [];
  const recentLoads: ShipperLoadItemViewModel[] = rawLoads.map((item, index) => {
    const id = item.id || item.load_id || item.load_number || `load-${index}`;
    const lrNumber =
      item.load_number || item.lr_number || item.reference_number || item.load_id || item.id || '--';

    // Source & Destination parsing from source_dest ("Ghaziabad->Dehradun" or "->")
    let source = item.source_city || item.source_address || item.source || '';
    let destination = item.destination_city || item.destination_address || item.destination || '';

    if (item.source_dest && typeof item.source_dest === 'string') {
      const parts = item.source_dest.split('->').map((s) => s.trim());
      if (parts[0]) source = parts[0];
      if (parts[1]) destination = parts[1];
    }
    if (!source) source = '--';
    if (!destination) destination = '--';

    // Distance calculation from estimated_distance_km or distance
    let distance: string | undefined = undefined;
    if (item.estimated_distance_km !== undefined && item.estimated_distance_km !== null) {
      const num = Number(item.estimated_distance_km);
      if (!isNaN(num)) {
        distance = `${Math.round(num)} kms`;
      }
    } else if (item.distance !== undefined && item.distance !== null && item.distance !== '') {
      const dStr = String(item.distance).trim();
      if (dStr.toLowerCase().includes('km')) {
        distance = dStr;
      } else {
        distance = `${dStr} kms`;
      }
    }

    let price: string | undefined = undefined;
    if (item.price !== undefined && item.price !== null) {
      price = formatCurrency(item.price);
    } else if (item.estimate !== undefined && item.estimate !== null) {
      price = formatCurrency(item.estimate);
    }

    let priority: string | undefined = undefined;
    if (item.priority && typeof item.priority === 'string') {
      const p = item.priority.trim().toUpperCase();
      if (p) priority = p;
    }

    const material = (
      item.type_of_material ||
      item.material ||
      item.material_type ||
      item.load_type ||
      item.goods_type ||
      item.commodity ||
      ''
    ).trim() || undefined;

    const maxPayload =
      item.max_payload !== undefined && item.max_payload !== null
        ? formatWeight(item.max_payload, item.load_unit ?? item.weight_unit ?? item.max_payload_unit)
        : undefined;

    const date = formatDate(item.date || item.created_at || item.posted_date || item.pickup_date);
    const status = item.status || 'Pending';
    const eta = item.eta || undefined;

    // Optional Coordinates
    let sourceCoordinates: { latitude: number; longitude: number } | undefined = undefined;
    const sLat = item.source_latitude ?? item.source_lat;
    const sLng = item.source_longitude ?? item.source_lng;
    if (typeof sLat === 'number' && typeof sLng === 'number' && !isNaN(sLat) && !isNaN(sLng)) {
      sourceCoordinates = { latitude: sLat, longitude: sLng };
    }

    let destinationCoordinates: { latitude: number; longitude: number } | undefined = undefined;
    const dLat = item.destination_latitude ?? item.destination_lat;
    const dLng = item.destination_longitude ?? item.destination_lng;
    if (typeof dLat === 'number' && typeof dLng === 'number' && !isNaN(dLat) && !isNaN(dLng)) {
      destinationCoordinates = { latitude: dLat, longitude: dLng };
    }

    return {
      id,
      lrNumber,
      priority,
      material,
      date,
      source,
      destination,
      distance,
      price,
      status,
      eta,
      maxPayload,
      sourceCoordinates,
      destinationCoordinates,
    };
  });

  const hasData = Boolean(
    totalShipments.value > 0 ||
    pendingQuotes.value > 0 ||
    activeShipments.value > 0 ||
    totalExpenses.value > 0 ||
    recentLoads.length > 0 ||
    loadByRegion.length > 0 ||
    hasPaymentData
  );

  return {
    totalShipments,
    pendingQuotes,
    activeShipments,
    totalExpenses,
    loadByRegion,
    paymentSummary,
    recentLoads,
    hasData,
  };
};
