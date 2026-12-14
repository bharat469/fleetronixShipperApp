export interface MasterVehicleType {
  id: string;
  name: string;
  description?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface MasterServiceRadius {
  id: string;
  label: string;
  radius_km?: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface MasterIndustryType {
  id: string;
  name: string;
  description?: string;
  is_active?: boolean;
}

export interface MasterBusinessType {
  id: string;
  name: string;
  description?: string;
  is_active?: boolean;
}

export interface MasterFleetSize {
  id: string;
  label?: string;
  min_count?: number;
  max_count?: number;
  is_active?: boolean;
}

export interface MasterState {
  id: string;
  name: string;
  code?: string;
  is_active?: boolean;
}

export interface MasterListResponse<T> {
  success?: boolean;
  message?: string;
  data: T[];
}

export interface MasterOwnerType {
  id: string;
  name: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface MasterMaterialType {
  id: string;
  name: string;
  is_active?: boolean;
  is_hazardous?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface MasterCity {
  id: string;
  _id?: string;
  name?: string;
  city_name?: string;
  label?: string;
  state?: string;
  state_id?: string;
  state_name?: string;
  pincode?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

/** GET /api/master/industry-types and /api/master/business-types */
export interface MasterNamedItem {
  id: string;
  name: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

/** GET /api/master/states */
export interface MasterState extends MasterNamedItem {
  code?: string;
  country_id?: string;
}
