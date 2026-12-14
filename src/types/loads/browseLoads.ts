/**
 * Types for Browse Loads (Transporter Persona)
 * Endpoint: GET /api/loads/browse
 */

export type LoadTabKey = 'public' | 'requested' | 'accepted' | 'rejected';

export interface BrowseLoadsParams {
  page?: number;
  per_page?: number;
  load_type?: string; // 'public' for Public Listing
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  search?: string;
  from_date?: string; // YYYY-MM-DD
  to_date?: string;   // YYYY-MM-DD
  status?: string;
  load_id?: string;
  vehicle_type?: string;
  type_of_material?: string;
}

export interface RawBrowseLoadItem {
  _id?: string;
  id?: string | number;
  load_id?: string;
  load_number?: string;
  reference_number?: string;
  lr_number?: string;
  shipper_company_name?: string;
  company_name?: string;
  transporter_company_name?: string;
  shipper_name?: string;
  transporter_name?: string;
  source_city?: string;
  source_state?: string;
  source_address?: string;
  source?: string;
  source_datetime?: string;
  pickup_datetime?: string;
  pickup_time?: string;
  destination_city?: string;
  destination_state?: string;
  destination_address?: string;
  destination?: string;
  destination_datetime?: string;
  drop_datetime?: string;
  drop_time?: string;
  type_of_material?: string;
  nature_of_material?: string;
  material?: string;
  material_type?: string;
  max_payload?: number | string;
  load_unit?: number | string;
  weight?: number | string;
  weight_unit?: string;
  max_payload_unit?: number | string;
  vehicle_type?: string;
  truck_type?: string;
  number_of_vehicles?: number;
  status?: string;
  priority?: string;
  quote_count?: number;
  lowest_quote_amount?: number;
  chat_count?: number;
  unread_messages_count?: number;
  distance?: number | string;
  estimated_distance_km?: number | string;
  distance_km?: number | string;
  source_latitude?: number | string | null;
  source_longitude?: number | string | null;
  source_lat?: number | string | null;
  source_lng?: number | string | null;
  source_long?: number | string | null;
  destination_latitude?: number | string | null;
  destination_longitude?: number | string | null;
  destination_lat?: number | string | null;
  destination_lng?: number | string | null;
  destination_long?: number | string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  lat?: number | string | null;
  long?: number | string | null;
  lng?: number | string | null;
  coordinates?: number[] | null;
  source_coordinates?: number[] | null;
  destination_coordinates?: number[] | null;
  contact_person?: string;
  contact_name?: string;
  contact_number?: string;
  user_name?: string;
  quoted_amount?: number | string;
  counter_amount?: number | string;
  quote_amount?: number | string;
  counter_offer_amount?: number | string;
  quote_id?: string;
  quote_status?: string;
  payment_status?: string;
  exact_location_status?: string;
  exact_location_received?: boolean;
  can_approve_payment?: boolean;
  request_id?: string;
  quote_request_id?: string;
  latest_quote?: any;
  quote?: any;
  quotes?: any[];
  created_at?: string;
  expires_at?: string;
}

export type RawBrowseLoadsResponse =
  | RawBrowseLoadItem[]
  | {
      data?: RawBrowseLoadItem[];
      loads?: RawBrowseLoadItem[];
      results?: RawBrowseLoadItem[];
      total?: number;
      page?: number;
      per_page?: number;
      success?: boolean;
      message?: string;
    };

export type LoadStatusType = 'accepted' | 'open' | 'requested' | 'rejected';

export interface LoadCardViewModel {
  id: string;
  load_id?: string;
  loadId?: string;
  loadNumber: string;
  companyName: string;
  transporter_company_name?: string;
  transporterCompanyName?: string;
  companyInitials: string;
  contactPerson?: string;
  // Shipper contact from `shipper_contact` (transporter quote requests); mobile is pre-masked
  shipperCompanyName?: string;
  shipperContactName?: string;
  shipperMobileMasked?: string;
  status: string;
  statusType: LoadStatusType;
  origin: string;
  originDate: string;
  destination: string;
  destinationDate: string;
  distance: string;
  material: string;
  vehicleType: string;
  weight: string;
  chatCount: number;
  hasChat: boolean;
  exactLocationStatus?: string;
  quotedAmount?: number | string;
  counterAmount?: number | string;
  amountReceived?: number | string;
  remainingAmount?: number | string;
  quoteId?: string;
  requestId?: string;
  quoteStatus?: string;
  paymentStatus?: string;
  canApprovePayment?: boolean;
  canApproveQuote?: boolean;
  needsQuote?: boolean;
  // Transporter Loads Requested: the shipper accepted this quote (from GET /loads/quotes/sent)
  isQuoteAccepted?: boolean;
  raw: RawBrowseLoadItem;
}

export interface LoadsFilterState {
  vehicleType?: string;
  material?: string;
  status?: string;
}
