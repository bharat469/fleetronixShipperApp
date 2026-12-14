export interface NegotiationHistoryItem {
  label: string;
  amount: number;
}

export interface QuoteBreakdown {
  quote_id?: string;
  quote_number?: string;
  load_id?: string;
  fleet_rent?: number;
  toll?: number;
  driver?: number;
  taxes?: number;
  base_rate?: number;
  fuel_surcharge?: number;
  toll_taxes?: number;
  toll_tax?: number;
  loading_charges?: number;
  unloading_charges?: number;
  loading_unloading?: number;
  waiting_charges?: number;
  driver_allowance?: number;
  other_charges?: number;
  total?: number;
  initial_ask?: number;
  your_counter?: number;
  current_quote?: number;
  status?: string;
  vehicle_registration_no?: string | null;
  estimated_delivery_hours?: number | null;
  estimated_delivery_time_hours?: number | null;
  negotiation_history?: NegotiationHistoryItem[];
  [key: string]: any;
}

export interface QuoteFormValues {
  fleet_rent: string;
  toll: string;
  driver: string;
  taxes: string;
  remark: string;
  loading_charges?: string;
  unloading_charges?: string;
  other_charges?: string;
  gst_percentage?: string;
  advance_percentage?: string;
  vehicle_registration_no?: string;
  estimated_delivery_time_hours?: string;
}

export interface QuoteRequestRespondPayload {
  action: 'quote' | 'decline' | string;
  base_freight_rate: number;
  toll_tax: number;
  loading_charges: number;
  unloading_charges: number;
  driver_allowance: number;
  other_charges: number;
  gst_percentage: number;
  advance_percentage: number;
  vehicle_registration_no: string;
  estimated_delivery_time_hours: number;
  remark: string;
  fleet_rent?: number;
  toll?: number;
  driver?: number;
  taxes?: number;
  total?: number;
}

export interface LoadChatSummary {
  origin: string;
  destination: string;
  originDate?: string;
  destinationDate?: string;
  distance?: string;
  vehicleType?: string;
  weight?: string;
  material?: string;
}

export interface QuoteRequestData {
  load_id?: string;
  load_number?: string;
  source_city?: string;
  source_address?: string;
  source_datetime?: string;
  destination_city?: string;
  destination_address?: string;
  estimated_distance_km?: number;
  max_payload?: number;
  load_unit?: number | string;
  vehicle_type?: string;
  type_of_material?: string;
}

export interface ChatMessage {
  _id?: string;
  id?: string;
  load_id?: string;
  from_user_id?: string;
  from_role?: 'shipper' | 'transporter' | 'system' | string;
  from_company?: string;
  to_user_id?: string | null;
  to_role?: string;
  to_company?: string;
  text: string;
  is_read?: boolean;
  created_at?: string;
  quote_id?: string;
  quote_request_id?: string;
  remark?: string;
  status?: string;
  attachments?: string[];

  // Message presentation & negotiation metadata
  message_type?:
    | 'text'
    | 'quote'
    | 'quote_response'
    | 'quote_request'
    | 'counter_offer'
    | 'status_event'
    | 'payment'
    | string;
  quote_data?: QuoteBreakdown;
  quote_request_data?: QuoteRequestData;
  load_summary?: LoadChatSummary;
  shipper_rating?: any;
  transporter_rating?: any;
  counter_quote_id?: string | null;
  accepted_quote_id?: string | null;
  counter_amount?: number;
  counter_offered_by?: string;

  // Optimistic client-side state
  isSending?: boolean;
  isFailed?: boolean;
  tempId?: string;
}

export interface SendMessagePayload {
  text: string;
  quote_id?: string;
  attachments?: string[];
}

export interface GetMessagesParams {
  page?: number;
  per_page?: number;
  transporter_id?: string;
}

export interface GetMessagesResponse {
  data?:
    | ChatMessage[]
    | {
        result?: ChatMessage[];
        messages?: ChatMessage[];
        items?: ChatMessage[];
        quote_data?: QuoteBreakdown;
        quote?: any;
        is_quote_detail_send?: number;
        is_bank_detail_send?: number;
        is_exact_location_send?: number;
      };
  result?: ChatMessage[];
  messages?: ChatMessage[];
  items?: ChatMessage[];
  quote_data?: QuoteBreakdown;
  quote?: any;
  latest_quote?: any;
  total?: number;
  page?: number;
  per_page?: number;
  total_pages?: number;
  has_more?: boolean;
  success?: boolean;
  message?: string;
}

export interface TransporterChatProfile {
  name: string;
  companyName?: string;
  avatarUrl?: string;
  rating?: number;
  isOnline?: boolean;
  consignmentsDelivered?: number | string;
  onTimeDeliveryRate?: string;
  supportAllTypes?: boolean;
  isFAssured?: boolean;
}

export interface LoadOverviewItem {
  _id: string;
  load_id?: string;
  load_number?: string;
  load_type?: string;
  status?: string;
  load_status?: 'under_request' | 'accepted' | string;
  quote_count?: number;
  lowest_quote_amount?: number;
  unread_messages_count?: number;
  unread_count?: number;
  chat_count?: number;
  last_message?: string;
  last_message_time?: string;
  source_city?: string;
  source_state?: string;
  destination_city?: string;
  destination_state?: string;
  pickup_datetime?: string;
  drop_datetime?: string;
  created_at?: string;
  type_of_material?: string;
  vehicle_type?: string;
  max_payload?: number;
  shipper_details?: {
    shipper_id?: string;
    name?: string;
    company_name?: string;
    phone?: string;
  };
  transporter_details?: {
    transporter_id?: string;
    name?: string;
    company_name?: string;
    phone?: string;
  };
  [key: string]: any;
}

export interface LoadsOverviewResponse {
  data?: LoadOverviewItem[];
  loads?: LoadOverviewItem[];
  items?: LoadOverviewItem[];
  total?: number;
  total_unread_count?: number;
  unread_count?: number;
  page?: number;
  per_page?: number;
  total_pages?: number;
  has_more?: boolean;
  success?: boolean;
  message?: string;
}

