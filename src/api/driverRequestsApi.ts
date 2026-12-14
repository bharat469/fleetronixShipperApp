import axiosClient from './axiosClient';
import {
  CreatePublicDriverRequestPayload,
  CreateDirectDriverRequestPayload,
  DriverRequestsQueryParams,
  DriverRequestsPaginationResult,
  DriverRequestsResponse,
  DriverRequestItem,
  RespondToDriverRequestPayload,
} from '../types/driverRequest';

export const driverRequestsApi = {
  /**
   * Create a public driver request
   * POST /api/transporter/driver-requests
   *
   * CRITICAL RULE: For public requests:
   * - request_type must be "public"
   * - Never include driver_id in the request body (omit completely)
   */
  async createPublicDriverRequest(
    payload: CreatePublicDriverRequestPayload
  ): Promise<any> {
    const sanitizedBody: Record<string, any> = {
      request_type: 'public',
      origin: payload.origin.trim(),
      destination: payload.destination.trim(),
      from_date: payload.from_date.trim(),
      to_date: payload.to_date.trim(),
    };

    if (payload.origin_id && payload.origin_id.trim()) {
      sanitizedBody.origin_id = payload.origin_id.trim();
    }
    if (payload.destination_id && payload.destination_id.trim()) {
      sanitizedBody.destination_id = payload.destination_id.trim();
    }
    if (payload.vehicle_type && payload.vehicle_type.trim()) {
      sanitizedBody.vehicle_type = payload.vehicle_type.trim();
    }
    if (payload.vehicle_type_id && payload.vehicle_type_id.trim()) {
      sanitizedBody.vehicle_type_id = payload.vehicle_type_id.trim();
    }
    if (payload.load_id && payload.load_id.trim()) {
      sanitizedBody.load_id = payload.load_id.trim();
    }
    if (payload.notes && payload.notes.trim()) {
      sanitizedBody.notes = payload.notes.trim();
    }

    // Explicitly ensure driver_id is never sent
    delete (sanitizedBody as any).driver_id;

    const response = await axiosClient.post('/transporter/driver-requests', sanitizedBody);
    return response.data;
  },

  /**
   * Create a direct driver request
   * POST /api/transporter/driver-requests
   */
  async createDirectDriverRequest(
    payload: CreateDirectDriverRequestPayload
  ): Promise<any> {
    const sanitizedBody: Record<string, any> = {
      request_type: 'direct',
      driver_id: payload.driver_id.trim(),
    };

    if (payload.origin && payload.origin.trim()) {
      sanitizedBody.origin = payload.origin.trim();
    }
    if (payload.origin_id && payload.origin_id.trim()) {
      sanitizedBody.origin_id = payload.origin_id.trim();
    }
    if (payload.destination && payload.destination.trim()) {
      sanitizedBody.destination = payload.destination.trim();
    }
    if (payload.destination_id && payload.destination_id.trim()) {
      sanitizedBody.destination_id = payload.destination_id.trim();
    }
    if (payload.from_date && payload.from_date.trim()) {
      sanitizedBody.from_date = payload.from_date.trim();
    }
    if (payload.to_date && payload.to_date.trim()) {
      sanitizedBody.to_date = payload.to_date.trim();
    }
    if (payload.vehicle_type && payload.vehicle_type.trim()) {
      sanitizedBody.vehicle_type = payload.vehicle_type.trim();
    }
    if (payload.vehicle_type_id && payload.vehicle_type_id.trim()) {
      sanitizedBody.vehicle_type_id = payload.vehicle_type_id.trim();
    }
    if (payload.load_id && payload.load_id.trim()) {
      sanitizedBody.load_id = payload.load_id.trim();
    }
    if (payload.notes && payload.notes.trim()) {
      sanitizedBody.notes = payload.notes.trim();
    }

    const response = await axiosClient.post('/transporter/driver-requests', sanitizedBody);
    return response.data;
  },

  /**
   * Transporter approves or rejects a driver who accepted the request
   * POST /api/transporter/driver-requests/{requestId}/respond  { action, driver_id }
   */
  async respondToDriverRequest(
    requestId: string,
    payload: RespondToDriverRequestPayload
  ): Promise<any> {
    const response = await axiosClient.post(
      `/transporter/driver-requests/${requestId}/respond`,
      { action: payload.action, driver_id: payload.driver_id }
    );
    return response.data;
  },

  /**
   * Fetch public/transporter driver requests listing
   * GET /api/transporter/driver-requests?tab=public_listing&page=1&per_page=20&sort_order=desc
   */
  async getDriverRequests(
    params: DriverRequestsQueryParams
  ): Promise<DriverRequestsPaginationResult> {
    const cleanParams: Record<string, any> = {
      tab: params.tab || 'public_listing',
      page: params.page || 1,
      per_page: params.per_page || 20,
      sort_order: params.sort_order || 'desc',
    };

    if (params.sort_by) {
      cleanParams.sort_by = params.sort_by;
    }
    if (params.search && typeof params.search === 'string' && params.search.trim()) {
      cleanParams.search = params.search.trim();
    }
    if (params.origin && typeof params.origin === 'string' && params.origin.trim()) {
      cleanParams.origin = params.origin.trim();
    }
    if (params.destination && typeof params.destination === 'string' && params.destination.trim()) {
      cleanParams.destination = params.destination.trim();
    }
    if (params.from_date && typeof params.from_date === 'string' && params.from_date.trim()) {
      cleanParams.from_date = params.from_date.trim();
    }
    if (params.to_date && typeof params.to_date === 'string' && params.to_date.trim()) {
      cleanParams.to_date = params.to_date.trim();
    }

    const response = await axiosClient.get<DriverRequestsResponse | DriverRequestItem[]>(
      '/transporter/driver-requests',
      { params: cleanParams }
    );

    let items: DriverRequestItem[] = [];
    let total = 0;
    let page = cleanParams.page;
    const perPage = cleanParams.per_page;
    let pages = 1;

    const resData = response.data;
    if (Array.isArray(resData)) {
      items = resData;
      total = items.length;
      pages = Math.max(1, Math.ceil(total / perPage));
    } else if (resData && typeof resData === 'object') {
      if (Array.isArray(resData.data)) {
        items = resData.data;
        total = typeof resData.total === 'number' ? resData.total : items.length;
        page = typeof resData.page === 'number' ? resData.page : page;
        pages =
          typeof resData.pages === 'number'
            ? resData.pages
            : Math.max(1, Math.ceil(total / perPage));
      } else if (resData.data && typeof resData.data === 'object') {
        const nested = resData.data as any;
        items = nested.items || nested.requests || nested.results || [];
        total =
          typeof nested.total === 'number'
            ? nested.total
            : typeof resData.total === 'number'
            ? resData.total
            : items.length;
        page =
          typeof nested.page === 'number'
            ? nested.page
            : typeof resData.page === 'number'
            ? resData.page
            : page;
        pages =
          typeof nested.pages === 'number'
            ? nested.pages
            : typeof resData.pages === 'number'
            ? resData.pages
            : Math.max(1, Math.ceil(total / perPage));
      } else if (Array.isArray((resData as any).items)) {
        items = (resData as any).items;
        total = typeof resData.total === 'number' ? resData.total : items.length;
        pages = Math.max(1, Math.ceil(total / perPage));
      }
    }

    return {
      items,
      total,
      page,
      per_page: perPage,
      pages,
    };
  },
};

export default driverRequestsApi;
