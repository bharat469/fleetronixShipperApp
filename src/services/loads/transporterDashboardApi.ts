import axiosClient from '../../api/axiosClient';
import { TransporterDashboardRawResponse } from '../../types/loads/transporterDashboard';

export const transporterDashboardApi = {
  /**
   * Fetch Transporter Dashboard data from /loads/dashboard/transporter endpoint.
   * Specifically for TRANSPORTER persona.
   *
   * TanStack Query / Axios invocation for:
   * curl -X 'GET' \
   *   'http://163.128.208.107:8009/api/loads/dashboard/transporter' \
   *   -H 'accept: *\/*'
   */
  async getTransporterDashboard(): Promise<TransporterDashboardRawResponse> {
    const response = await axiosClient.get<TransporterDashboardRawResponse>(
      '/loads/dashboard_transporter'
    );
    return response.data;
  },
};

export default transporterDashboardApi;
