export interface DriverSearchParams {
  origin_id?: string;
  source_city_id?: string;
  destination_id?: string;
  destination_city_id?: string;
  from_date?: string; // YYYY-MM-DD
  source_datetime_from?: string;
  to_date?: string; // YYYY-MM-DD
  source_datetime_to?: string;
  vehicle_type_id?: string;
  vehicle_type?: string;
  source_city?: string;
  destination_city?: string;
  source_address?: string;
  destination_address?: string;
  type_of_material?: string;
  nature_of_material?: string;
  max_payload?: number | string;
  load_unit?: number | string;
  page?: number;
  per_page?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export interface DriverSearchResultItem {
  id: string;
  _id?: string;
  driver_id?: string;
  transporter_id?: string;
  transporter_name?: string;
  company_name?: string;
  driver_name?: string;
  full_name?: string;
  name?: string;
  phone?: string;
  phone_number?: string;
  mobile?: string;
  profile_image?: string;
  photo?: string;
  avatar?: string;
  vehicle?: string;
  vehicle_number?: string;
  vehicle_reg_no?: string;
  vehicle_registration_no?: string;
  vehicle_type?: string;
  vehicle_type_name?: string;
  truck_type?: string;
  fleet_type?: string;
  origin?: string;
  origin_city?: string;
  source_city?: string;
  source_address?: string;
  destination?: string;
  destination_city?: string;
  destination_address?: string;
  availability?: string;
  status?: string;
  is_available?: boolean;
  rating?: number;
  transporter_rating?: any;
  experience_years?: number;
  experience?: string | number;
  location?: string;
  current_city?: string;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export interface DriverSearchResponse {
  success?: boolean;
  message?: string;
  data:
    | DriverSearchResultItem[]
    | {
        items?: DriverSearchResultItem[];
        drivers?: DriverSearchResultItem[];
        results?: DriverSearchResultItem[];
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

/** POST /api/loads/quote-requests — shipper asks specific transporters for a quote */
export interface QuoteRequestPayload {
  transporter_ids: string[];
  fleet_id?: string | null;
  source_city?: string;
  source_city_id?: string;
  source_pincode?: string;
  source_address?: string;
  source_datetime?: string;
  source_contact_name?: string;
  source_contact_mobile?: string;
  destination_city?: string;
  destination_city_id?: string;
  destination_pincode?: string;
  destination_address?: string;
  destination_datetime?: string;
  destination_contact_name?: string;
  destination_contact_mobile?: string;
  type_of_material?: string;
  nature_of_material?: string;
  packaging_type?: string;
  max_payload?: number;
  load_unit?: number;
  quantity?: number;
  vehicle_type?: string;
  vehicle_body_type?: string;
  number_of_vehicles?: number;
  shipper_budget_min?: number;
  shipper_budget_max?: number;
  shipper_budget?: number;
  special_instructions?: string;
  message?: string;
}
