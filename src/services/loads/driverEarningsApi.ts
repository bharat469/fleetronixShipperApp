import axiosClient from '../../api/axiosClient';
import {
  DriverEarningsParams,
  DriverEarningsRawResponse,
} from '../../types/loads/driverEarnings';

export const driverEarningsApi = {
  /**
   * Fetch Driver Earnings for Transporter persona:
   * GET /api/loads/driver-earnings?from=2025-01-01&to=2025-01-31&page=1&per_page=20&sort_order=desc
   */
  async getDriverEarnings(
    params?: DriverEarningsParams
  ): Promise<DriverEarningsRawResponse> {
    const queryParams: Record<string, any> = {

      page: params?.page ?? 1,
      per_page: params?.per_page ?? 20,
      sort_order: params?.sort_order || 'desc',
    };

    if (params?.from) {
      queryParams.from = params.from;
    }
    if (params?.to) {
      queryParams.to = params.to;
    }
    if (params?.driver_id) {
      queryParams.driver_id = params.driver_id;
    }

    const response = await axiosClient.get<DriverEarningsRawResponse>(
      '/loads/driver-earnings',
      {
        params: queryParams,
      }
    );
    return response.data;
  },
};

export default driverEarningsApi;
