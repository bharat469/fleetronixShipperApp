import axiosClient from './axiosClient';
import {
  TransporterFeedbackPayload,
  TransporterFeedbackResponse,
} from './types/feedback';

export const ratingsApi = {
  /**
   * Fetch existing transporter feedback for a specific load.
   * Endpoint: GET /api/ratings/loads/{loadId}/transporter-feedback
   */
  async getTransporterFeedback(loadId: string): Promise<TransporterFeedbackResponse> {
    if (!loadId || loadId.trim().length === 0) {
      throw new Error('Valid load ID is required to fetch feedback');
    }

    const response = await axiosClient.get<TransporterFeedbackResponse>(
      `/ratings/loads/${encodeURIComponent(loadId.trim())}/transporter-feedback`
    );
    return response.data;
  },

  /**
   * Submit transporter feedback for a specific load.
   * Endpoint: POST /api/ratings/loads/{loadId}/transporter-feedback
   * Payload: { shipper_rating: number, shipper_comment?: string, drivers: DriverRatingItem[] }
   */
  async submitTransporterFeedback(
    loadId: string,
    payload: TransporterFeedbackPayload
  ): Promise<TransporterFeedbackResponse> {
    if (!loadId || loadId.trim().length === 0) {
      throw new Error('Valid load ID is required to submit feedback');
    }

    const cleanPayload: TransporterFeedbackPayload = {
      shipper_rating: Number(payload.shipper_rating) || 5,
      shipper_comment: payload.shipper_comment?.trim() || '',
      drivers: Array.isArray(payload.drivers)
        ? payload.drivers.map((d) => ({
            driver_id: String(d.driver_id || ''),
            rating: Number(d.rating) || 5,
            ...(d.trip_id ? { trip_id: String(d.trip_id) } : {}),
          }))
        : [],
    };

    const response = await axiosClient.post<TransporterFeedbackResponse>(
      `/ratings/loads/${encodeURIComponent(loadId.trim())}/transporter-feedback`,
      cleanPayload
    );
    return response.data;
  },
};

export default ratingsApi;
