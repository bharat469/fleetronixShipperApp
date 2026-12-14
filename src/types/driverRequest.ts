export interface CreatePublicDriverRequestPayload {
  request_type: 'public';
  origin: string;
  origin_id?: string;
  destination: string;
  destination_id?: string;
  from_date: string; // YYYY-MM-DD
  to_date: string; // YYYY-MM-DD
  load_id?: string;
  vehicle_type?: string;
  vehicle_type_id?: string;
  notes?: string;
  // NOTE: driver_id is strictly omitted from public requests
}

export interface CreateDirectDriverRequestPayload {
  request_type: 'direct';
  driver_id: string;
  origin?: string;
  origin_id?: string;
  destination?: string;
  destination_id?: string;
  from_date?: string; // YYYY-MM-DD
  to_date?: string; // YYYY-MM-DD
  load_id?: string;
  vehicle_type?: string;
  vehicle_type_id?: string;
  notes?: string;
}

export type DriverRequestTab = 'public_listing' | 'driver_requested' | 'accepted';

export interface DriverRequestsQueryParams {
  tab?: DriverRequestTab | string;
  page?: number;
  per_page?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  search?: string;
  origin?: string;
  destination?: string;
  from_date?: string;
  to_date?: string;
  [key: string]: any;
}

export interface DriverResponse {
  driver_id: string;
  driver_name?: string;
  driver_mobile?: string;
  notes?: string;
  /** Driver's own answer: pending | accepted | rejected */
  status?: string;
  responded_at?: string | null;
  /** Transporter's decision on the driver's answer: pending | approved | rejected */
  transporter_action?: string;
  transporter_actioned_at?: string | null;
}

export type DriverResponseAction = 'accept' | 'reject';

export interface RespondToDriverRequestPayload {
  action: DriverResponseAction;
  driver_id: string;
}

export interface DriverRequestItem {
  id: string;
  _id?: string;
  request_number?: string;
  request_type: 'public' | 'direct';
  origin: string;
  origin_id?: string;
  destination: string;
  destination_id?: string;
  from_date: string;
  to_date: string;
  load_id?: string;
  vehicle_type?: string;
  vehicle_type_id?: string;
  vehicle_type_name?: string;
  vehicle_number?: string;
  notes?: string;
  status?: string;
  driver_id?: string;
  driver_name?: string;
  driver_phone?: string;
  target_driver_id?: string;
  target_driver_name?: string;
  driver_responses?: DriverResponse[];
  rating?: number;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export interface DriverRequestsResponse {
  success?: boolean;
  message?: string;
  data:
    | DriverRequestItem[]
    | {
        items?: DriverRequestItem[];
        requests?: DriverRequestItem[];
        results?: DriverRequestItem[];
        total?: number;
        page?: number;
        per_page?: number;
        pages?: number;
      };
  total?: number;
  page?: number;
  per_page?: number;
  pages?: number;
}

export interface DriverRequestsPaginationResult {
  items: DriverRequestItem[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}
