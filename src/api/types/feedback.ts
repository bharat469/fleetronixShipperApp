export interface DriverRatingItem {
  driver_id: string;
  rating: number;
  trip_id?: string;
  driver_name?: string;
  vehicle_number?: string;
}

export interface TransporterFeedbackPayload {
  shipper_rating: number;
  shipper_comment?: string;
  drivers: DriverRatingItem[];
}

export interface TransporterFeedbackData {
  shipper_rating?: number;
  shipper_comment?: string;
  drivers?: DriverRatingItem[];
  company_name?: string;
  email?: string;
  [key: string]: any;
}

export interface TransporterFeedbackResponse {
  success?: boolean;
  message?: string;
  data?: TransporterFeedbackData;
  shipper_rating?: number;
  shipper_comment?: string;
  drivers?: DriverRatingItem[];
}
