export interface RawPaymentItem {
  _id?: string;
  id?: string;
  /** Payment record id (GET /loads/payment_history), used by confirm-payment */
  payment_id?: string;
  load_id?: string;
  load_number?: string;
  load_no?: string;
  amount?: number | string;
  amount_paid?: number | string;
  total_amount?: number | string;
  paid_amount?: number | string;
  payment_mode?: string;
  mode?: string;
  payment_method?: string;
  payment_type?: string;
  status?: string;
  payment_status?: string;
  approval_status?: string;
  shipper?: {
    name?: string;
    company_name?: string;
    company?: string;
    contact_person?: string;
  } | string;
  shipper_name?: string;
  shipper_company?: string;
  shipper_company_name?: string;
  company_name?: string;
  org_name?: string;
  organization?: string;
  organization_name?: string;
  transporter_company_name?: string;
  created_at?: string;
  paid_at?: string;
  date?: string;
  reference_id?: string;
  transaction_id?: string;
  [key: string]: any;
}

export interface PaymentPagination {
  page: number;
  per_page: number;
  total?: number;
  pages?: number;
  total_pages?: number;
}

export interface PaymentHistoryResponse {
  data?: RawPaymentItem[] | {
    items?: RawPaymentItem[];
    payments?: RawPaymentItem[];
    history?: RawPaymentItem[];
    total?: number;
    page?: number;
    per_page?: number;
    pages?: number;
  };
  pagination?: PaymentPagination;
  success?: boolean;
  message?: string;
  total?: number;
}

export interface PaymentCardViewModel {
  id: string;
  loadId: string;
  loadNumber: string;
  amount: number;
  formattedAmount: string;
  paymentMode: string;
  status: string;
  statusType: 'completed' | 'pending' | 'failed' | 'processing' | 'other';
  isCompleted: boolean;
  shipperName: string;
  organizationName: string;
  date?: string;
  raw: RawPaymentItem;
}

export interface PaymentHistoryParams {
  page?: number;
  per_page?: number;
  search?: string;
  status?: string;
  payment_mode?: string;
  sort_order?: 'asc' | 'desc';
  sort_by?: string;
}

export interface LoadIdListItem {
  _id?: string;
  id?: string;
  load_id?: string;
  load_number?: string;
  load_no?: string;
  reference_number?: string;
  company_name?: string;
  shipper_name?: string;
  status?: string;
  [key: string]: any;
}

export interface InitiatePaymentPayload {
  loadId: string;
  payment_type?: string;
  payment_method?: string;
  amount: number;
  screenshot?: any;
  notes?: string;
}

export interface UpdateDetentionChargePayload {
  load_id: string;
  charge_type: string;
  total_extra_charge: string | number;
}

export interface PaymentBreakdownInfo {
  quotedAmount: number;
  detentionAmount: number;
  amountPaid: number;
  remainingAmount: number;
}

