import axiosClient from './axiosClient';
import { DashboardResponse, ShipperDashboardRawResponse } from './types/dashboard';

export const dashboardApi = {
  /**
   * Fetch admin dashboard metrics and overview from /admin/dashboard/?dashboard_type=all endpoint.
   * Authorization header with bearer access token is automatically attached by axiosClient interceptor.
   */
  async getDashboard(dashboardType: string = 'all'): Promise<DashboardResponse> {
    const response = await axiosClient.get<DashboardResponse>(
      `/admin/dashboard/?dashboard_type=${dashboardType}`
    );
    return response.data;
  },

  /**
   * Fetch Shipper Dashboard data from /loads/dashboard_shipper endpoint.
   * Specifically for SHIPPER persona.
   */
  async getShipperDashboard(): Promise<ShipperDashboardRawResponse> {
    const response = await axiosClient.get<ShipperDashboardRawResponse>(
      '/loads/dashboard_shipper'
    );
    return response.data;
  },

  /**
   * Fetch Transporter Dashboard data from /loads/dashboard/transporter endpoint.
   * Specifically for TRANSPORTER persona.
   */
  async getTransporterDashboard(): Promise<any> {
    const response = await axiosClient.get('/loads/dashboard_transporter');
    return response.data;
  },
};

export default dashboardApi;

