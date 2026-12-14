import axiosClient from './axiosClient';
import {
  TransporterFleetItem,
  TransporterFleetResponse,
  AddFleetPayload,
  AvailableFleetItem,
  AvailableFleetResponse,
} from '../types/fleet';

export const fleetApi = {
  /**
   * Fetch all fleet entries for the logged-in transporter:
   * GET /api/transporter/fleet
   */
  async getTransporterFleet(): Promise<TransporterFleetItem[]> {
    const response = await axiosClient.get<TransporterFleetResponse | TransporterFleetItem[]>(
      '/transporter/fleet'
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

  /**
   * Fetch available fleet filtered by vehicle_type_id (optional):
   * GET /api/fleet-master/?page=1&per_page=1000&status=available
   */
  async getAvailableFleet(params?: {
    page?: number;
    per_page?: number;
    status?: string;
    vehicle_type_id?: string;
  }): Promise<AvailableFleetItem[]> {
    const queryParams: Record<string, any> = {
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 1000,
      status: params?.status ?? 'available',
    };
    if (params?.vehicle_type_id) {
      queryParams.vehicle_type_id = params.vehicle_type_id;
    }

    const response = await axiosClient.get<AvailableFleetResponse | AvailableFleetItem[]>('/fleet-master/', {
      params: queryParams,
    });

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

  /**
   * Add new fleet entry/entries for the transporter:
   * POST /api/transporter/fleet
   */
  async addTransporterFleet(
    payload: AddFleetPayload
  ): Promise<TransporterFleetResponse> {
    const response = await axiosClient.post<TransporterFleetResponse>(
      '/transporter/fleet',
      payload
    );
    return response.data;
  },
};

export default fleetApi;

