import { RawActiveShipmentItem, ActiveShipmentViewModel } from '../../api/types/shipments';
import { RawShipperLoadItem } from '../../api/types/dashboard';
import { ShipperRegionItem, ShipperPaymentSummaryViewModel, ShipperLoadItemViewModel } from '../../services/shipperDashboardMapper';

/**
 * Raw metric item from Transporter Dashboard API
 */
export interface TransporterMetricValue {
  value?: number | string;
  percentage_change?: number | string | null;
  change_type?: 'increase' | 'decrease' | string | null;
  [key: string]: any;
}

export type MetricInput = number | string | TransporterMetricValue | null | undefined;

export interface TransporterPaymentSummary {
  total_amount?: number | string;
  pending_amount?: number | string;
  total_received_amount?: number | string;
  paid_amount?: number | string;
  received_amount?: number | string;
  currency?: string;
  [key: string]: any;
}

/**
 * Raw data payload returned by GET /api/loads/dashboard/transporter
 */
export interface TransporterDashboardRawData {
  // 1. Total Fleets
  total_fleets?: MetricInput;
  total_fleet?: MetricInput;
  fleets?: MetricInput;
  fleet_count?: MetricInput;

  // 2. Pending Quotations
  pending_quotations?: MetricInput;
  pending_quotes?: MetricInput;
  pending_quotation?: MetricInput;
  quotes_pending?: MetricInput;

  // 3. Active Shipments
  active_shipments?: MetricInput | RawActiveShipmentItem[];
  active_shipment?: MetricInput;
  active_loads?: MetricInput | RawActiveShipmentItem[];

  // 4. Total Earnings
  total_earnings?: MetricInput;
  total_earning?: MetricInput;
  earnings?: MetricInput;

  // 5. Driver Expense
  driver_expense?: MetricInput;
  driver_expenses?: MetricInput;
  driver_cost?: MetricInput;
  total_expense?: MetricInput;

  // Shipment collections
  shipments?: RawActiveShipmentItem[];
  loads?: RawActiveShipmentItem[];
  recent_loads?: RawShipperLoadItem[];

  // Additional sections if provided by backend
  load_by_region?: Record<string, any>;
  payment_summary?: TransporterPaymentSummary;
  [key: string]: any;
}

export interface TransporterDashboardRawResponse {
  success?: boolean;
  status?: string;
  message?: string;
  data?: TransporterDashboardRawData;
  [key: string]: any;
}

export type MetricIconType = 'fleet' | 'quotation' | 'active_shipment' | 'earning' | 'driver_expense';

export interface TransporterMetricCardViewModel {
  key: string;
  title: string;
  value: number;
  formattedValue: string;
  changeText?: string;
  isPositive?: boolean;
  iconType: MetricIconType;
  backgroundColor: string;
  borderColor: string;
  accentColor: string;
}

export interface TransporterDashboardViewModel {
  totalFleets: TransporterMetricCardViewModel;
  pendingQuotations: TransporterMetricCardViewModel;
  activeShipmentsCount: TransporterMetricCardViewModel;
  totalEarnings: TransporterMetricCardViewModel;
  driverExpense: TransporterMetricCardViewModel;
  cards: TransporterMetricCardViewModel[];
  activeShipments: ActiveShipmentViewModel[];
  loadByRegion?: ShipperRegionItem[];
  recentLoads?: ShipperLoadItemViewModel[];
  paymentSummary?: ShipperPaymentSummaryViewModel;
  hasData: boolean;
}
