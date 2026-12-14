export interface FleetItemPayload {
  vehicle_type_id: string;
  fleet_count: number;
  vehicle_breakdown_l: number;
  vehicle_breakdown_b: number;
  vehicle_breakdown_h: number;
  service_radius_id: string;
  has_fleetronix_gps: boolean;
}

export interface AddFleetPayload {
  fleets: FleetItemPayload[];
}

export interface TransporterFleetItem {
  id?: string;
  _id?: string;
  fleet_id?: string;
  vehicle_type_id: string;
  vehicle_type_name?: string;
  vehicle_type?: string;
  name?: string;
  fleet_count?: number;
  vehicle_count?: number;
  vehicle_breakdown_l?: number;
  vehicle_breakdown_b?: number;
  vehicle_breakdown_h?: number;
  length?: number;
  breadth?: number;
  height?: number;
  service_radius_id?: string;
  service_radius_label?: string;
  service_radius?: string | number;
  radius?: string | number;
  radius_km?: number;
  has_fleetronix_gps?: boolean;
  has_gps?: boolean;
  is_gps_installed?: boolean;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export interface TransporterFleetResponse {
  success?: boolean;
  message?: string;
  data: TransporterFleetItem[];
}

export interface AvailableFleetItem {
  id?: string;
  _id?: string;
  vehicle_registration_no?: string;
  vehicle_reg_no?: string;
  registration_number?: string;
  vehicle_number?: string;
  vehicle_type_id?: string;
  owner_type_id?: string;
  max_payload?: number;
  max_payload_unit?: string | number;
  capacity?: number;
  capacity_unit?: string;
  status?: string;
  make?: string;
  model?: string;
  [key: string]: any;
}

export interface AvailableFleetResponse {
  success?: boolean;
  message?: string;
  data: AvailableFleetItem[];
}
