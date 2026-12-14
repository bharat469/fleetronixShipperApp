/** GET /api/independent/shippers item */
export interface IndependentShipper {
  shipper_id: string;
  shipper_profile_id?: string;
  company_name?: string;
  contact_person?: string;
  mobile?: string;
  email?: string;
  is_placeholder?: boolean;
  created_by_transporter?: boolean;
}

/** POST /api/independent/trips body (CreateIndependentTrip); only fields the form fills */
export interface CreateIndependentTripPayload {
  shipper_id?: string;
  shipper_company_name: string;
  shipper_contact_person: string;
  shipper_mobile: string;
  shipper_email?: string;
  source_city_id: string;
  destination_city_id: string;
  source_address: string;
  destination_address: string;
  source_pincode: string;
  destination_pincode: string;
  type_of_material: string;
  nature_of_material: string;
  max_payload: number;
  load_unit: number;
  source_datetime: string;
  fleet_rent: number;
  toll: number;
  driver: number;
  taxes: number;
  other_charges: number;
  gst_percentage: number;
  advance_percentage: number;
  total_amount_agreed: number;
}
