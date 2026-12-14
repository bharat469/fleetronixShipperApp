export interface OperatingState {
  id?: string;
  name?: string;
}

export interface CompanyInfo {
  annual_shipping_volume?: string | number;
  brand_name?: string;
  business_type_id?: string;
  business_type?: string;
  company_legal_name?: string;
  estd_year?: string | number;
  industry_type_id?: string;
  industry_type?: string;
  operating_state_ids?: string[];
  operating_states?: (string | OperatingState)[];
  primary_goods_type?: string;
  // Transporter company fields (GET /transporter/profile)
  established_year?: string | number;
  cin_number?: string;
  industry_type_name?: string;
  business_type_name?: string;
  fleet_size_id?: string;
  fleet_size_name?: string;
}

export interface LegalInfo {
  bank_account_number?: string;
  cin_number?: string;
  gst_tax_id?: string;
  ifsc_code?: string;
  payment_preference?: string;
  upi_id?: string;
}

export interface ComplianceDocs {
  aadhar_address_proof?: string;
  business_license?: string;
  gst_document?: string;
  /** Transporter: the GST slot is uploaded/stored under this key */
  carrier_liability_insurance?: string;
}

export interface DocApproval {
  remark?: string | null;
  status?: string;
  remarks?: string | null;
  updated_at?: string | null;
  updated_by?: string | null;
}

export interface UserProfile {
  id?: string;
  user_id?: string;
  first_name: string;
  last_name: string;
  email: string;
  mobile: string;
  pan?: string;
  is_verified?: boolean;
  profile_step?: string;

  // Nested backend structures
  company_info?: CompanyInfo;
  legal_info?: LegalInfo;
  compliance?: ComplianceDocs;
  aadhaar?: DocApproval;
  gst?: DocApproval;
  permit?: DocApproval;
  kyc_approval?: DocApproval;

  // Flat fields for backward compatibility
  company_name?: string;
  company_legal_name?: string;
  brand_name?: string;
  estimated_year?: string | number;
  estd_year?: string | number;
  industry_type?: string;
  business_type?: string;
  operating_states?: (string | OperatingState)[];
  annual_shipping_volume?: string | number;
  primary_goods_type?: string;
  gst_tax_id?: string;
  cin_number?: string;
  bank_account_number?: string;
  ifsc_code?: string;
  payment_preference?: string;
  role?: string;
  document_status?: string;
  gst_document_status?: 'pending' | 'approved' | 'rejected' | string;
  business_license_status?: 'pending' | 'approved' | 'rejected' | string;
  aadhar_status?: 'pending' | 'approved' | 'rejected' | string;
  gst_document_url?: string;
  business_license_url?: string;
  aadhar_url?: string;
  kyc_status?: 'pending' | 'approved' | 'rejected' | string;
  // Transporter post-detention charges
  detention_charge_amount?: number | string;
  detention_charge_unit?: string;
  created_at?: string;
  updated_at?: string;
}

export interface UserProfileResponse {
  success?: boolean;
  message?: string;
  data?: UserProfile;
}

export interface UpdateCompanyDetailsPayload {
  company_legal_name?: string;
  brand_name?: string;
  estd_year?: number | string;
  industry_type?: string;
  industry_type_id?: string;
  business_type?: string;
  business_type_id?: string;
  operating_states?: string[];
  operating_state_ids?: string[];
  annual_shipping_volume?: string | number;
  primary_goods_type?: string;
  first_name?: string;
  last_name?: string;
  company_name?: string;
  [key: string]: any;
}

export type UpdateUserProfilePayload = UpdateCompanyDetailsPayload | FormData;

export interface DocumentUploadResponse {
  success?: boolean;
  message?: string;
  document_status?: string;
  document_url?: string;
}

