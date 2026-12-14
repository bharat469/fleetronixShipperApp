import axiosClient from './axiosClient';
import {
  PaymentHistoryParams,
  PaymentHistoryResponse,
  LoadIdListItem,
  InitiatePaymentPayload,
  UpdateDetentionChargePayload,
} from './types/payments';

export const paymentsApi = {
  /**
   * Fetch payment history for loads:
   * GET /api/loads/payment_history?page=1&per_page=10
   */
  async getPaymentHistory(
    params?: PaymentHistoryParams
  ): Promise<PaymentHistoryResponse> {
    const page = params?.page ?? 1;
    const perPage = params?.per_page ?? 10;

    const queryParams: Record<string, any> = {
      page,
      per_page: perPage,
    };

    if (params?.search && params.search.trim().length > 0) {
      queryParams.search = params.search.trim();
    }
    if (params?.status && params.status.trim().length > 0) {
      queryParams.status = params.status.trim();
    }
    if (params?.payment_mode && params.payment_mode.trim().length > 0) {
      queryParams.payment_mode = params.payment_mode.trim();
    }
    if (params?.sort_order && params.sort_order.trim().length > 0) {
      queryParams.sort_order = params.sort_order.trim();
    }
    if (params?.sort_by && params.sort_by.trim().length > 0) {
      queryParams.sort_by = params.sort_by.trim();
    }

    const response = await axiosClient.get<PaymentHistoryResponse>(
      '/loads/payment_history',
      {
        params: queryParams,
        headers: {
          accept: '*/*',
        },
      }
    );

    return response.data;
  },

  /**
   * Fetch load list for load selection:
   * GET /api/loads/load_id_list
   */
  async getLoadIdList(): Promise<LoadIdListItem[]> {
    const response = await axiosClient.get('/loads/load_id_list', {
      headers: {
        accept: '*/*',
      },
    });

    if (response.data && typeof response.data === 'object' && 'data' in response.data) {
      return Array.isArray(response.data.data) ? response.data.data : [];
    }
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return [];
  },

  /**
   * Fetch details for a selected load:
   * GET /api/loads/{load_id}
   */
  async getLoadDetails(loadId: string): Promise<any> {
    const response = await axiosClient.get(`/loads/${loadId}`, {
      headers: {
        accept: '*/*',
      },
    });

    return response.data?.data || response.data;
  },

  /**
   * Initiate / Record payment for a load:
   * POST /api/loads/{load_id}/initiate-payment
   */
  async initiatePayment(
    loadId: string,
    payload: InitiatePaymentPayload | FormData
  ): Promise<any> {
    const response = await axiosClient.post(
      `/loads/${loadId}/initiate-payment`,
      payload,
      {
        headers: {
          accept: '*/*',
        },
      }
    );

    return response.data;
  },

  /**
   * Update detention charge for a load:
   * POST /api/loads/update/detention/charge
   */
  async updateDetentionCharge(
    payload: UpdateDetentionChargePayload
  ): Promise<any> {
    const response = await axiosClient.post(
      '/loads/update/detention/charge',
      payload,
      {
        headers: {
          accept: '*/*',
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data;
  },
};

export default paymentsApi;
