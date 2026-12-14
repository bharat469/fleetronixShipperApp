/**
 * Types for Active Shipments API
 * Endpoint: GET /api/shipments/active
 */

export interface ActiveShipmentsParams {
  page?: number;
  per_page?: number;
  sort_order?: 'asc' | 'desc' | string;
  search?: string;
  from_date?: string;
  to_date?: string;
  [key: string]: any;
}


export interface RawCurrentLocation {
  lat?: number | null;
  lng?: number | null;
  updated_at?: string | null;
}

export interface RawStatusHistoryItem {
  status?: string;
  notes?: string;
  timestamp?: string;
}

export interface RawActiveShipmentItem {
  _id?: string;
  id?: string | number;
  shipment_id?: string;
  load_id?: string;
  load_number?: string;
  trip_id?: string;
  trip_number?: string;
  lr_number?: string;
  reference_number?: string;
  shipper_name?: string;
  company_name?: string;
  status?: string;
  approval_status?: string;
  approval_remark?: string;
  rejection_reason?: string;
  remark?: string;
  transporter_name?: string;
  aggregator_name?: string;
  transporter?: any;
  ebay_files?: any;
  eway_files?: any;
  eway_bill?: any;
  ebay_file?: any;
  status_history?: RawStatusHistoryItem[];
  started_at?: string | null;
  assigned_at?: string | null;
  picked_up_at?: string | null;
  delivered_at?: string | null;
  completed_at?: string | null;
  trip_start_time?: string | null;
  trip_end_time?: string | null;
  source_city?: string | null;
  source_address?: string | null;
  source_latitude?: number | null;
  source_longitude?: number | null;
  destination_city?: string | null;
  destination_address?: string | null;
  destination_latitude?: number | null;
  destination_longitude?: number | null;
  current_location?: RawCurrentLocation | null;
  delivery_status?: string | null;
  pod_status?: string | null;
  estimated_distance_km?: number | string | null;
  estimated_duration_hours?: number | string | null;
  type_of_material?: string;
  material?: string;
  material_type?: string;
  load_type?: string;
  goods_type?: string;
  source?: string;
  destination?: string;
  source_dest?: string;
  origin?: string;
  eta?: string;
  estimated_time_arrival?: string;
  expected_delivery_date?: string;
  distance?: number | string;
  progress?: number;
  percentage_completed?: number;
  driver?: string;
  driver_name?: string;
  pickup_code?: string | number | null;
  delivery_code?: string | number | null;
  pickup_otp?: string | number | null;
  delivery_otp?: string | number | null;
  start_trip_otp?: string | number | null;
  end_trip_otp?: string | number | null;
  pickupCode?: string | number | null;
  deliveryCode?: string | number | null;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export interface ActiveShipmentsRawResponse {
  success?: boolean;
  message?: string;
  data?:
    | RawActiveShipmentItem[]
    | {
        shipments?: RawActiveShipmentItem[];
        results?: RawActiveShipmentItem[];
        items?: RawActiveShipmentItem[];
        total?: number;
        page?: number;
        per_page?: number;
        [key: string]: any;
      };
  shipments?: RawActiveShipmentItem[];
  results?: RawActiveShipmentItem[];
  total?: number;
  page?: number;
  per_page?: number;
  [key: string]: any;
}

export type ShipmentStage = 'assigned' | 'in_transit' | 'delivered' | 'completed' | 'cancelled';
export type ProgressCalculationSource = 'gps' | 'status' | 'fallback';

export interface ActiveShipmentCardViewModel {
  id: string;
  lrNumber: string;
  category?: string;
  status: string;
  isSos: boolean;
  sosDetails?: {
    message: string;
    reportedTime?: string;
  };
  lastUpdatedText?: string;
  routeSubtitle?: string;
  currentLocationText?: string;
  source: string;
  destination: string;
  originDetail?: {
    city: string;
    dateTime?: string;
    startedTime?: string;
  };
  destinationDetail?: {
    city: string;
    dateTime?: string;
    eta?: string;
  };
  checkpoint?: {
    title?: string;
    dateTime?: string;
  };
  vehicle: {
    number: string;
    fleetType: string;
    additionalCount?: number;
  };
  driver: {
    name: string;
    phone?: string;
  };
  shipper: {
    company: string;
    contactName?: string;
  };
  load: {
    material: string;
    totalLoad: string;
  };
  podDocuments?: PODAttachment[];
  ewayDocuments?: PODAttachment[];
  documents?: PODAttachment[];
  hasPodUploaded?: boolean;
  hasDocumentsUploaded?: boolean;
  progress: number;
  stage: ShipmentStage;
  progressSource?: ProgressCalculationSource;
  originActive?: boolean;
  truckActive?: boolean;
  destinationActive?: boolean;
  pickupCode?: string | null;
  deliveryCode?: string | null;
  raw?: RawActiveShipmentItem;
}

export interface ActiveShipmentViewModel extends Partial<ActiveShipmentCardViewModel> {
  id: string;
  lrNumber: string;
  shipperName?: string;
  material?: string;
  source: string;
  destination: string;

  sourceCoordinates?: { latitude: number; longitude: number } | null;
  destinationCoordinates?: { latitude: number; longitude: number } | null;
  currentLocation?: { latitude: number; longitude: number; updatedAt?: string | null } | null;
  distance?: string;
  status: string;
  statusHistory?: RawStatusHistoryItem[];
  isDelayed: boolean;
  eta?: string;
  podDocuments?: PODAttachment[];
  ewayDocuments?: PODAttachment[];
  documents?: PODAttachment[];
  hasPodUploaded?: boolean;
  hasDocumentsUploaded?: boolean;
  pickupCode?: string | null;
  deliveryCode?: string | null;
  // Progress tracking data (0 to 1)
  progress: number;
  stage: ShipmentStage;
  progressSource: ProgressCalculationSource;
  originActive: boolean;
  truckActive: boolean;
  destinationActive: boolean;
  raw?: RawActiveShipmentItem;
}

export type CompletedShipmentsParams = ActiveShipmentsParams;
export type CompletedShipmentsRawResponse = ActiveShipmentsRawResponse;

export interface PODAttachment {
  id: string;
  url: string;
  name: string;
  mimeType?: string;
  isImage: boolean;
  isPdf: boolean;
  thumbnailUrl?: string;
  uploadedAt?: string;
}

export interface CompletedShipmentViewModel {
  id: string;
  rawId?: string;
  loadId?: string;
  tripId?: string;
  lrNumber: string;
  category: string;
  status: string; // e.g. "Delayed", "Delivered", "Completed", "Pending", "Approved", "Rejected"
  podStatus?: 'Pending' | 'Approved' | 'Rejected' | string;
  podRemark?: string;
  isDelayed: boolean;
  delayText?: string; // e.g. "Delayed for 2 days at destination"
  deliveryStatusText?: string; // e.g. "Delivered"
  routeSubtitle?: string; // e.g. "Delhi → Mumbai"
  source: string;
  destination: string;
  pickupDateTime?: string; // e.g. "25 Dec, 8:00 AM"
  deliveryDateTime?: string; // e.g. "31 Dec, 18:30 PM"
  vehicle: {
    number: string;
    fleetType: string;
    additionalCount?: number;
  };
  driver: {
    name: string;
    phone?: string;
  };
  transporter?: {
    name: string;
    role?: string;
  };
  shipper: {
    company: string;
    contactName?: string;
  };
  load: {
    material: string;
    totalLoad: string;
  };
  pickupCode?: string | null;
  deliveryCode?: string | null;
  podDocuments: PODAttachment[];
  ewayDocuments?: PODAttachment[];
  documents?: PODAttachment[];
  hasPodUploaded: boolean;
  rating?: number; // e.g. 4.5
  raw?: RawActiveShipmentItem;
}

export interface PODActionParams {
  action: 'approve' | 'reject';
  remark?: string;
}

export interface PODActionResponse {
  success?: boolean;
  message?: string;
  data?: any;
  [key: string]: any;
}



