/**
 * Types for Active Shipments API
 * Endpoint: GET /api/shipments/active
 */

export interface ActiveShipmentsParams {
  page: number;
  per_page: number;
  from_date: string;
  to_date: string;
}

export interface RawCurrentLocation {
  lat?: number | null;
  lng?: number | null;
  updated_at?: string | null;
}

export interface RawStatusHistoryItem {
  status?: string;
  notes?: string;
  timestamp?: string;
}

export interface RawActiveShipmentItem {
  id?: string | number;
  shipment_id?: string;
  load_id?: string;
  load_number?: string;
  lr_number?: string;
  reference_number?: string;
  shipper_name?: string;
  company_name?: string;
  status?: string;
  status_history?: RawStatusHistoryItem[];
  started_at?: string | null;
  assigned_at?: string | null;
  picked_up_at?: string | null;
  delivered_at?: string | null;
  completed_at?: string | null;
  trip_start_time?: string | null;
  trip_end_time?: string | null;
  source_city?: string | null;
  source_address?: string | null;
  source_latitude?: number | null;
  source_longitude?: number | null;
  destination_city?: string | null;
  destination_address?: string | null;
  destination_latitude?: number | null;
  destination_longitude?: number | null;
  current_location?: RawCurrentLocation | null;
  delivery_status?: string | null;
  pod_status?: string | null;
  estimated_distance_km?: number | string | null;
  estimated_duration_hours?: number | string | null;
  type_of_material?: string;
  material?: string;
  material_type?: string;
  load_type?: string;
  goods_type?: string;
  source?: string;
  destination?: string;
  source_dest?: string;
  origin?: string;
  eta?: string;
  estimated_time_arrival?: string;
  expected_delivery_date?: string;
  distance?: number | string;
  progress?: number;
  percentage_completed?: number;
  driver?: string;
  driver_name?: string;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export interface ActiveShipmentsRawResponse {
  success?: boolean;
  message?: string;
  data?:
    | RawActiveShipmentItem[]
    | {
        shipments?: RawActiveShipmentItem[];
        results?: RawActiveShipmentItem[];
        items?: RawActiveShipmentItem[];
        total?: number;
        page?: number;
        per_page?: number;
        [key: string]: any;
      };
  shipments?: RawActiveShipmentItem[];
  results?: RawActiveShipmentItem[];
  total?: number;
  page?: number;
  per_page?: number;
  [key: string]: any;
}

export type ShipmentStage = 'assigned' | 'in_transit' | 'delivered' | 'completed' | 'cancelled';
export type ProgressCalculationSource = 'gps' | 'status' | 'fallback';

export interface ActiveShipmentViewModel {
  id: string;
  lrNumber: string;
  shipperName?: string;
  material?: string;
  source: string;
  destination: string;
  sourceCoordinates?: { latitude: number; longitude: number } | null;
  destinationCoordinates?: { latitude: number; longitude: number } | null;
  currentLocation?: { latitude: number; longitude: number; updatedAt?: string | null } | null;
  distance?: string;
  status: string;
  statusHistory?: RawStatusHistoryItem[];
  isDelayed: boolean;
  eta?: string;
  // Progress tracking data (0 to 1)
  progress: number;
  stage: ShipmentStage;
  progressSource: ProgressCalculationSource;
  originActive: boolean;
  truckActive: boolean;
  destinationActive: boolean;
  raw?: RawActiveShipmentItem;
}
