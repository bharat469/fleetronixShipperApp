import axiosClient from './axiosClient';

export interface AvailableDriverItem {
  id: string;
  _id?: string;
  full_name?: string;
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  driver_source?: string; // "self" | "managed"
  driver_type?: string;
  status?: string;
  kyc_status?: string;
  rating?: number;
  [key: string]: any;
}

export interface AvailableDriversResponse {
  success?: boolean;
  message?: string;
  data: AvailableDriverItem[];
}

export const driverApi = {
  /**
   * Fetch available drivers:
   * GET /api/driver/available
   */
  async getAvailableDrivers(): Promise<AvailableDriverItem[]> {
    const response = await axiosClient.get<AvailableDriversResponse | AvailableDriverItem[]>(
      '/driver/available'
    );
    if (
      response.data &&
      typeof response.data === 'object' &&
      'data' in response.data &&
      Array.isArray(response.data.data)
    ) {
      return response.data.data;
    }
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return [];
  },
};

export default driverApi;
