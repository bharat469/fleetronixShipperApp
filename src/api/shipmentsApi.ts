import axiosClient from './axiosClient';
import {
  ActiveShipmentsParams,
  ActiveShipmentsRawResponse,
  PODActionParams,
  PODActionResponse,
} from './types/shipments';

export const shipmentsApi = {
  /**
   * Fetch active shipments from GET /api/shipments/active
   * Query parameters: page=1, per_page=10, sort_order=desc
   */
  async getActiveShipments(
    params?: Partial<ActiveShipmentsParams>
  ): Promise<ActiveShipmentsRawResponse> {
    const queryParams: Record<string, any> = {
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 10,
      sort_order: params?.sort_order ?? 'desc',
    };

    if (params?.search && params.search.trim().length > 0) {
      queryParams.search = params.search.trim();
    }
    if (params?.from_date) {
      queryParams.from_date = params.from_date;
    }
    if (params?.to_date) {
      queryParams.to_date = params.to_date;
    }

    const response = await axiosClient.get<ActiveShipmentsRawResponse>('/shipments/active', {
      params: queryParams,
    });

    return response.data;
  },

  /**
   * Fetch completed shipments from GET /api/shipments/completed
   * Query parameters: page=1, per_page=10, sort_order=desc
   */
  async getCompletedShipments(
    params?: Partial<ActiveShipmentsParams>
  ): Promise<ActiveShipmentsRawResponse> {
    const queryParams: Record<string, any> = {
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 10,
      sort_order: params?.sort_order ?? 'desc',
    };

    if (params?.search && params.search.trim().length > 0) {
      queryParams.search = params.search.trim();
    }
    if (params?.from_date) {
      queryParams.from_date = params.from_date;
    }
    if (params?.to_date) {
      queryParams.to_date = params.to_date;
    }

    const response = await axiosClient.get<ActiveShipmentsRawResponse>('/shipments/completed', {
      params: queryParams,
    });

    return response.data;
  },

  /**
   * Fetch Proof of Delivery (POD) shipments from GET /api/shipments/pod
   * Query parameters: page=1, per_page=10, sort_order=desc
   */
  async getPODShipments(
    params?: Partial<ActiveShipmentsParams>
  ): Promise<ActiveShipmentsRawResponse> {
    const queryParams: Record<string, any> = {
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 10,
      sort_order: params?.sort_order ?? 'desc',
    };

    if (params?.search && params.search.trim().length > 0) {
      queryParams.search = params.search.trim();
    }
    if (params?.from_date) {
      queryParams.from_date = params.from_date;
    }
    if (params?.to_date) {
      queryParams.to_date = params.to_date;
    }

    const response = await axiosClient.get<ActiveShipmentsRawResponse>('/shipments/pod', {
      params: queryParams,
    });

    return response.data;
  },

  /**
   * Approve or Reject a POD for a given shipment _id.
   * Endpoint: POST /api/shipments/{shipmentId}/pod/action
   * Payload: { action: 'approve' | 'reject', remark?: string }
   */
  async postPODAction(
    shipmentId: string,
    payload: PODActionParams
  ): Promise<PODActionResponse> {
    if (!shipmentId || shipmentId.trim().length === 0) {
      throw new Error('Valid shipment ID is required for POD action');
    }

    const cleanPayload: PODActionParams = {
      action: payload.action,
    };
    if (payload.remark && payload.remark.trim().length > 0) {
      cleanPayload.remark = payload.remark.trim();
    }

    const response = await axiosClient.post<PODActionResponse>(
      `/shipments/${encodeURIComponent(shipmentId.trim())}/pod/action`,
      cleanPayload
    );

    return response.data;
  },

  /**
   * Fetch shipments Map View from GET /api/shipments/map-view
   * Parameters: strictly page and per_page (no sort_order)
   */
  async getShipmentsMapView(
    page: number = 1,
    perPage: number = 10
  ): Promise<ActiveShipmentsRawResponse> {
    const response = await axiosClient.get<ActiveShipmentsRawResponse>('/shipments/map-view', {
      params: {
        page,
        per_page: perPage,
      },
      headers: {
        accept: '*/*',
      },
    });

    return response.data;
  },
};

export const getActiveShipments = shipmentsApi.getActiveShipments;
export const getCompletedShipments = shipmentsApi.getCompletedShipments;
export const getPODShipments = shipmentsApi.getPODShipments;
export const postPODAction = shipmentsApi.postPODAction;
export const getShipmentsMapView = shipmentsApi.getShipmentsMapView;

export default shipmentsApi;

