/**
 * Query parameters for GET /api/loads/driver-earnings
 */
export interface DriverEarningsParams {
  from?: string;
  to?: string;
  page?: number;
  per_page?: number;
  sort_order?: 'asc' | 'desc';
  driver_id?: string;
}

/**
 * Raw item shape returned by GET /api/loads/driver-earnings
 */
export interface RawDriverEarningsItem {
  id?: string | number;
  _id?: string;
  driver?: string;
  driver_name?: string;
  name?: string;
  first_name?: string;
  last_name?: string;

  mobile?: string;
  driver_mobile?: string;
  phone?: string;
  contact_number?: string;

  earning?: number | string;
  driver_earning?: number | string;
  amount?: number | string;
  driver_payout?: number | string;
  payout?: number | string;

  trip_number?: string;
  trip_id?: string;
  trip_no?: string;
  trip?: string;

  load_number?: string;
  load_id?: string;
  lr_number?: string;

  vehicle?: string;
  vehicle_number?: string;
  truck_number?: string;
  rc_number?: string;
  vehicle_registration_no?: string;

  route?: string;
  source_dest?: string;
  source?: string;
  destination?: string;
  source_city?: string;
  destination_city?: string;

  status?: string;

  completed_at?: string;
  trip_end_time?: string;
  delivery_date?: string;
  delivered_at?: string;
  created_at?: string;
  [key: string]: any;
}

/**
 * Raw response structure from GET /api/loads/driver-earnings
 */
export interface DriverEarningsRawResponse {
  success?: boolean;
  status?: string;
  message?: string;
  data?:
    | RawDriverEarningsItem[]
    | {
        data?: RawDriverEarningsItem[];
        trips?: RawDriverEarningsItem[];
        records?: RawDriverEarningsItem[];
        results?: RawDriverEarningsItem[];
        items?: RawDriverEarningsItem[];
        earnings?: RawDriverEarningsItem[];
        total?: number;
        total_earning?: number | string;
        total_expense?: number | string;
        total_earnings?: number | string;
        page?: number;
        per_page?: number;
        [key: string]: any;
      };
  trips?: RawDriverEarningsItem[];
  records?: RawDriverEarningsItem[];
  total?: number;
  [key: string]: any;
}

/**
 * Clean UI view model for each driver earning record
 */
export interface DriverEarningsRecordViewModel {
  id: string;
  driverName: string;
  driverInitials: string;
  mobile: string;
  earning: number;
  formattedEarning: string;
  tripNumber: string;
  loadNumber: string;
  vehicle: string;
  route: string;
  completedAt: string;
  formattedCompletedAt: string;
  raw?: RawDriverEarningsItem;
}

/**
 * Summary view model for the driver expense modal and dashboard card
 */
export interface DriverEarningsSummaryViewModel {
  totalExpense: number;
  formattedTotalExpense: string;
  tripCount: number;
  records: DriverEarningsRecordViewModel[];
  hasData: boolean;
}
