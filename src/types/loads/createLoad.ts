/**
 * Types and Payloads for Load Creation & Make Public Flow
 * Endpoint: POST /api/loads/
 */

export interface CreateLoadPayload {
  source_address: string;
  source_city: string;
  source_state?: string;
  source_pincode?: string;
  source_latitude?: number | null;
  source_longitude?: number | null;
  destination_address: string;
  destination_city: string;
  destination_state?: string;
  destination_pincode?: string;
  destination_latitude?: number | null;
  destination_longitude?: number | null;
  source_city_id?: string;
  destination_city_id?: string;
  type_of_material?: string;
  nature_of_material?: string;
  max_payload?: number;
  load_unit?: number | string;
  vehicle_type?: string;
  source_datetime?: string;
  shipper_budget_max?: number;
  special_instructions?: string;
  estimated_distance_km?: number;
  estimated_duration_hours?: number;
  estimated_arrival_datetime?: string;
}

export interface CreateLoadResponseData {
  _id?: string;
  id?: string;
  load_id?: string;
  load_number?: string;
  status?: string;
  load_type?: string;
  created_at?: string;
  [key: string]: any;
}

export interface CreateLoadResponse {
  success?: boolean;
  message?: string;
  data?: CreateLoadResponseData;
  load_id?: string;
  load_number?: string;
  _id?: string;
  id?: string;
}

/**
 * Calculates Haversine distance in kilometers between two geographic coordinates
 */
export function calculateHaversineDistanceKm(
  lat1?: number | null,
  lon1?: number | null,
  lat2?: number | null,
  lon2?: number | null
): number | undefined {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return undefined;
  if (isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) return undefined;

  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}
