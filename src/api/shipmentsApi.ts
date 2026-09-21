import axiosClient from './axiosClient';
import { ActiveShipmentsParams, ActiveShipmentsRawResponse } from './types/shipments';
import { getDeviceLocalDate } from '../helpers/dateUtils';

export const shipmentsApi = {
  /**
   * Fetch active shipments from GET /api/shipments/active
   * Query parameters are properly URL-encoded by the Axios HTTP client.
   * `to_date` is dynamically computed from the device's local date at request execution time if not explicitly provided.
   */
  async getActiveShipments(
    params?: Partial<ActiveShipmentsParams>
  ): Promise<ActiveShipmentsRawResponse> {
    // Generate to_date dynamically at request time using device local time (YYYY-MM-DD)
    const dynamicToDate = params?.to_date || getDeviceLocalDate();

    const queryParams: ActiveShipmentsParams = {
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 5,
      from_date: params?.from_date || '2026-08-31',
      to_date: dynamicToDate,
    };

    const response = await axiosClient.get<ActiveShipmentsRawResponse>('/shipments/active', {
      params: queryParams,
    });

    return response.data;
  },
};

export default shipmentsApi;
