export interface DashboardMetrics {
  active_loads?: number;
  pending_dispatch?: number;
  delivered_today?: number;
  daily_revenue?: number | string;
  total_shipments?: number;
  [key: string]: any;
}

export interface DashboardData {
  metrics?: DashboardMetrics;
  recent_activities?: any[];
  shipments?: any[];
  [key: string]: any;
}

export interface DashboardResponse {
  success?: boolean;
  message?: string;
  data?: DashboardData | any;
}

/**
 * Shipper Dashboard API Raw Types (/api/loads/dashboard_shipper)
 */
export interface ShipperMetricValue {
  value?: number;
  percentage_change?: number | string | null;
  change_type?: 'increase' | 'decrease' | string | null;
  [key: string]: any;
}

export interface ShipperPaymentSummary {
  total_amount?: number | string;
  pending_amount?: number | string;
  total_received_amount?: number | string;
  paid_amount?: number | string;
  received_amount?: number | string;
  currency?: string;
  [key: string]: any;
}

export interface RawRegionProgress {
  completed?: number;
  remaining?: number;
  [key: string]: any;
}

export interface RawShipperLoadItem {
  id?: string;
  load_id?: string;
  load_number?: string;
  lr_number?: string;
  reference_number?: string;
  priority?: 'HIGH' | 'MEDIUM' | 'LOW' | string;
  type_of_material?: string;
  material?: string;
  material_type?: string;
  load_type?: string;
  goods_type?: string;
  commodity?: string;
  max_payload?: number | string;
  source_dest?: string;
  source_city?: string;
  source_address?: string;
  source?: string;
  source_lat?: number;
  source_lng?: number;
  source_latitude?: number;
  source_longitude?: number;
  destination_city?: string;
  destination_address?: string;
  destination?: string;
  destination_lat?: number;
  destination_lng?: number;
  destination_latitude?: number;
  destination_longitude?: number;
  estimated_distance_km?: number | string;
  distance?: string | number;
  price?: number | string;
  estimate?: number | string;
  status?: string;
  eta?: string;
  created_at?: string;
  date?: string;
  posted_date?: string;
  pickup_date?: string;
  [key: string]: any;
}

export interface ShipperDashboardRawData {
  total_shipments?: ShipperMetricValue;
  pending_quotes?: ShipperMetricValue;
  active_shipments?: ShipperMetricValue;
  total_expense?: ShipperMetricValue;
  load_by_region?: Record<string, RawRegionProgress | number | any>;
  recent_loads?: RawShipperLoadItem[];
  payment_summary?: ShipperPaymentSummary;
  [key: string]: any;
}

export interface ShipperDashboardRawResponse {
  success?: boolean;
  message?: string;
  data?: ShipperDashboardRawData;
}

export * from '../../types/loads/transporterDashboard';


