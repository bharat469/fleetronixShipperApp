import axiosClient from './axiosClient';
import { CreateIndependentTripPayload, IndependentShipper } from '../types/independentTrip';

export const independentApi = {
  /**
   * Shippers linked to the transporter (Independent Trip dropdown):
   * GET /api/independent/shippers?search={text}&all=true
   */
  async searchShippers(search: string): Promise<IndependentShipper[]> {
    const response = await axiosClient.get('/independent/shippers', {
      params: { search, all: true },
    });
    const data = response.data?.data;
    return Array.isArray(data) ? data : [];
  },

  /**
   * Create an independent trip (load + auto-accepted quote): POST /api/independent/trips
   */
  async createTrip(payload: CreateIndependentTripPayload): Promise<any> {
    const response = await axiosClient.post('/independent/trips', payload, {
      headers: { accept: '*/*', 'Content-Type': 'application/json' },
    });
    return response.data;
  },
};

export default independentApi;
