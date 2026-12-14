import {
  TransporterDashboardRawResponse,
  TransporterDashboardViewModel,
  TransporterMetricCardViewModel,
  MetricInput,
} from '../../types/loads/transporterDashboard';
import { RawActiveShipmentItem, ActiveShipmentViewModel } from '../../api/types/shipments';
import { RawShipperLoadItem } from '../../api/types/dashboard';
import { mapActiveShipmentsResponse } from '../activeShipmentsMapper';
import { formatWeight } from './browseLoadsMapper';
import {
  formatCurrency,
  ShipperRegionItem,
  ShipperLoadItemViewModel,
  ShipperPaymentSummaryViewModel,
} from '../shipperDashboardMapper';

/**
 * Safely extracts a numeric value from diverse backend payloads:
 * e.g. 5, "5", "₹86,100", { value: 5 }, { count: 5 }
 */
export const extractNumericValue = (input: MetricInput): number => {
  if (input === null || input === undefined) return 0;
  if (typeof input === 'number') return isNaN(input) ? 0 : input;
  if (typeof input === 'string') {
    const cleaned = input.replace(/[^0-9.-]+/g, '');
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : parsed;
  }
  if (typeof input === 'object') {
    if (input.value !== undefined && input.value !== null) {
      return extractNumericValue(input.value);
    }
    if (input.count !== undefined && input.count !== null) {
      return extractNumericValue(input.count);
    }
    if (input.total !== undefined && input.total !== null) {
      return extractNumericValue(input.total);
    }
    if (input.amount !== undefined && input.amount !== null) {
      return extractNumericValue(input.amount);
    }
  }
  return 0;
};

/**
 * Extracts percentage change and growth direction if returned by backend
 */
export const extractChangeInfo = (
  input: MetricInput
): { changeText?: string; isPositive?: boolean } => {
  if (input && typeof input === 'object') {
    const rawChange = input.percentage_change ?? input.change ?? input.growth;
    if (rawChange !== undefined && rawChange !== null) {
      const num = Number(rawChange);
      if (!isNaN(num)) {
        const isPositive =
          input.change_type === 'increase' || input.change_type === 'positive' || num >= 0;
        return {
          changeText: `${isPositive ? '+' : ''}${num}%`,
          isPositive,
        };
      }
    }
  }
  return {};
};

/**
 * Maps raw Transporter Dashboard API response to clean, strongly typed view model.
 * Active Shipments are extracted exclusively from the SAME dashboard response.
 */
export const mapTransporterDashboardResponse = (
  rawResponse?: TransporterDashboardRawResponse | null
): TransporterDashboardViewModel => {
  const data = rawResponse?.data;

  // 1. Total Fleets
  const rawFleets =
    data?.total_fleets ?? data?.total_fleet ?? data?.fleets ?? data?.fleet_count;
  const fleetsVal = extractNumericValue(rawFleets);
  const fleetsChange = extractChangeInfo(rawFleets);
  const totalFleets: TransporterMetricCardViewModel = {
    key: 'total_fleets',
    title: 'Total Fleets',
    value: fleetsVal,
    formattedValue: String(fleetsVal),
    changeText: fleetsChange.changeText,
    isPositive: fleetsChange.isPositive,
    iconType: 'fleet',
    backgroundColor: '#EFF6FF', // Soft Sky Blue
    borderColor: '#DBEAFE',
    accentColor: '#1D4ED8',
  };

  // 2. Pending Quotations
  const rawQuotes =
    data?.pending_quotations ??
    data?.pending_quotes ??
    data?.pending_quotation ??
    data?.quotes_pending;
  const quotesVal = extractNumericValue(rawQuotes);
  const quotesChange = extractChangeInfo(rawQuotes);
  const pendingQuotations: TransporterMetricCardViewModel = {
    key: 'pending_quotations',
    title: 'Pending Quotations',
    value: quotesVal,
    formattedValue: String(quotesVal),
    changeText: quotesChange.changeText,
    isPositive: quotesChange.isPositive,
    iconType: 'quotation',
    backgroundColor: '#EEF2FF', // Soft Indigo / Lavender
    borderColor: '#E0E7FF',
    accentColor: '#4338CA',
  };

  // 3. Active Shipments (Extract items first to reconcile count)
  let rawShipmentsList: RawActiveShipmentItem[] = [];
  if (Array.isArray(data?.active_shipments)) {
    rawShipmentsList = data.active_shipments;
  } else if (data?.active_shipments && typeof data.active_shipments === 'object') {
    const inner = (data.active_shipments as any).shipments || (data.active_shipments as any).items;
    if (Array.isArray(inner)) {
      rawShipmentsList = inner;
    }
  }

  // If no shipments in active_shipments array, inspect other potential shipment arrays in data
  if (rawShipmentsList.length === 0) {
    if (Array.isArray(data?.shipments)) {
      rawShipmentsList = data.shipments;
    } else if (Array.isArray(data?.loads)) {
      rawShipmentsList = data.loads;
    } else if (Array.isArray(data?.recent_loads)) {
      // Filter only active / in-transit loads
      rawShipmentsList = data.recent_loads.filter((l) => {
        const s = (l.status || '').toLowerCase();
        return !s.includes('completed') && !s.includes('delivered') && !s.includes('cancelled');
      });
    }
  }

  // Filter out completed/cancelled records if status is provided
  const activeShipmentsList = rawShipmentsList.filter((item) => {
    const s = (item.status || item.delivery_status || '').toLowerCase().trim();
    if (!s) return true; // Keep if status not explicitly completed
    return s !== 'completed' && s !== 'delivered' && s !== 'cancelled';
  });

  const activeShipments: ActiveShipmentViewModel[] = mapActiveShipmentsResponse(activeShipmentsList);

  const rawActiveCount =
    data?.active_shipments && !Array.isArray(data.active_shipments)
      ? data.active_shipments
      : data?.active_shipment ?? data?.active_loads;
  const countVal = extractNumericValue(rawActiveCount);
  const finalActiveCount = countVal > 0 ? countVal : activeShipments.length;
  const activeChange = extractChangeInfo(rawActiveCount);

  const activeShipmentsCount: TransporterMetricCardViewModel = {
    key: 'active_shipments',
    title: 'Active Shipments',
    value: finalActiveCount,
    formattedValue: String(finalActiveCount),
    changeText: activeChange.changeText,
    isPositive: activeChange.isPositive,
    iconType: 'active_shipment',
    backgroundColor: '#F0FDF4', // Soft Mint Green
    borderColor: '#DCFCE7',
    accentColor: '#15803D',
  };

  // 4. Total Earnings
  const rawEarnings =
    data?.total_earnings ??
    data?.total_earning ??
    data?.earnings ??
    data?.payment_summary?.total_received_amount ??
    data?.payment_summary?.paid_amount ??
    data?.payment_summary?.received_amount;
  const earningsVal = extractNumericValue(rawEarnings);
  const earningsChange = extractChangeInfo(rawEarnings);
  const totalEarnings: TransporterMetricCardViewModel = {
    key: 'total_earnings',
    title: 'Total Earnings',
    value: earningsVal,
    formattedValue: formatCurrency(earningsVal),
    changeText: earningsChange.changeText,
    isPositive: earningsChange.isPositive,
    iconType: 'earning',
    backgroundColor: '#ECFDF5', // Soft Emerald
    borderColor: '#D1FAE5',
    accentColor: '#047857',
  };

  // 5. Driver Expense / Independent Driver Earning
  const rawExpense =
    data?.total_earning ??
    data?.driver_earning ??
    data?.driver_earnings ??
    data?.driver_expense ??
    data?.driver_expenses ??
    data?.driver_cost ??
    data?.total_expense ??
    data?.expenses;
  const expenseVal = extractNumericValue(rawExpense);
  const expenseChange = extractChangeInfo(rawExpense);
  const driverExpense: TransporterMetricCardViewModel = {
    key: 'driver_expense',
    title: 'Independent Driver Expense',
    value: expenseVal,
    formattedValue: formatCurrency(expenseVal),
    changeText: expenseChange.changeText,
    isPositive: expenseChange.isPositive,
    iconType: 'driver_expense',
    backgroundColor: '#FFF7ED', // Soft Peach / Warm Orange
    borderColor: '#FFEDD5',
    accentColor: '#C2410C',
  };

  // Five ordered horizontal cards for Transporter persona
  const cards: TransporterMetricCardViewModel[] = [
    totalFleets,
    pendingQuotations,
    activeShipmentsCount,
    totalEarnings,
    driverExpense,
  ];

  // Optional: Regional loads mapping if returned by backend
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

  // Optional: Recent loads mapping if returned by backend
  let recentLoads: ShipperLoadItemViewModel[] | undefined = undefined;
  if (Array.isArray(data?.recent_loads) && data.recent_loads.length > 0) {
    recentLoads = data.recent_loads.map((item: RawShipperLoadItem, index: number) => {
      const id = String(item.id || item.load_id || item.load_number || `load-${index}`);
      const lrNumber =
        item.load_number || item.lr_number || item.reference_number || item.load_id || item.id || '--';

      let source = item.source_city || item.source_address || item.source || '';
      let destination = item.destination_city || item.destination_address || item.destination || '';
      if (item.source_dest && typeof item.source_dest === 'string') {
        const parts = item.source_dest.split('->').map((s: string) => s.trim());
        if (parts[0]) source = parts[0];
        if (parts[1]) destination = parts[1];
      }
      if (!source) source = '--';
      if (!destination) destination = '--';

      let distance: string | undefined = undefined;
      if (item.estimated_distance_km !== undefined && item.estimated_distance_km !== null) {
        const num = Number(item.estimated_distance_km);
        if (!isNaN(num)) distance = `${Math.round(num)} kms`;
      } else if (item.distance) {
        distance = String(item.distance).toLowerCase().includes('km')
          ? String(item.distance)
          : `${item.distance} kms`;
      }

      let price: string | undefined = undefined;
      if (item.price !== undefined && item.price !== null) {
        price = formatCurrency(item.price);
      } else if (item.estimate !== undefined && item.estimate !== null) {
        price = formatCurrency(item.estimate);
      }

      return {
        id,
        lrNumber,
        priority: item.priority ? String(item.priority).trim().toUpperCase() : undefined,
        material: item.type_of_material || item.material || item.commodity || undefined,
        source,
        destination,
        distance,
        price,
        status: item.status || 'Pending',
        eta: item.eta ? String(item.eta) : undefined,
        // Unit from the API when present; recent_loads currently sends no unit, so no guessed "Tons"
        maxPayload: item.max_payload
          ? formatWeight(item.max_payload, item.load_unit ?? item.weight_unit)
          : undefined,
      };
    });
  }

  // Optional: Payment summary mapping if returned by backend
  let paymentSummary: ShipperPaymentSummaryViewModel | undefined = undefined;
  if (data?.payment_summary) {
    const rawPayment = data.payment_summary;
    const rawTotal = Number(rawPayment.total_amount) || 0;
    const pendingAmount = Number(rawPayment.pending_amount) || 0;
    const receivedAmount = Number(
      rawPayment.total_received_amount ?? rawPayment.paid_amount ?? rawPayment.received_amount
    ) || 0;
    const totalAmount = rawTotal > 0 ? rawTotal : receivedAmount + pendingAmount;
    let paidPercentage = 0;
    let pendingPercentage = 0;
    if (totalAmount > 0) {
      paidPercentage = Math.min(100, Math.max(0, Math.round((receivedAmount / totalAmount) * 100)));
      pendingPercentage = Math.max(0, 100 - paidPercentage);
    }
    paymentSummary = {
      totalAmount,
      formattedTotalAmount: formatCurrency(totalAmount),
      pendingAmount,
      formattedPendingAmount: formatCurrency(pendingAmount),
      receivedAmount,
      formattedReceivedAmount: formatCurrency(receivedAmount),
      paidPercentage,
      pendingPercentage,
      hasPaymentData: Boolean(totalAmount > 0 || receivedAmount > 0 || pendingAmount > 0),
    };
  }

  const hasData = Boolean(
    data &&
      (fleetsVal > 0 ||
        quotesVal > 0 ||
        finalActiveCount > 0 ||
        earningsVal > 0 ||
        expenseVal > 0 ||
        activeShipments.length > 0)
  );

  return {
    totalFleets,
    pendingQuotations,
    activeShipmentsCount,
    totalEarnings,
    driverExpense,
    cards,
    activeShipments,
    loadByRegion: loadByRegion.length > 0 ? loadByRegion : undefined,
    recentLoads,
    paymentSummary,
    hasData,
  };
};

export default mapTransporterDashboardResponse;
