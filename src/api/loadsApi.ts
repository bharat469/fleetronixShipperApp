import axiosClient from './axiosClient';
import { UserRole } from '../types/role';
import {
  BrowseLoadsParams,
  RawBrowseLoadsResponse,
} from '../types/loads/browseLoads';
import {
  CreateLoadPayload,
  CreateLoadResponse,
} from '../types/loads/createLoad';
import {
  ChatMessage,
  SendMessagePayload,
  GetMessagesParams,
  GetMessagesResponse,
  LoadsOverviewResponse,
  QuoteRequestRespondPayload,
} from '../types/chat';
import driverSearchApi, { DriverSearchPaginationResult } from './driverSearchApi';
import { DriverSearchParams, QuoteRequestPayload } from '../types/driverSearch';

/**
 * Builds clean, normalized query parameters for Loads endpoints.
 * Omits undefined, null, or empty string values so Axios doesn't serialize empty query keys.
 */
const buildLoadsParams = (params?: BrowseLoadsParams): Record<string, any> => {
  const queryParams: Record<string, any> = {
    page: params?.page ?? 1,
    per_page: params?.per_page ?? 20,
    sort_order: params?.sort_order || 'desc',
  };

  if (params?.status && params.status.trim().length > 0) {
    queryParams.status = params.status.trim();
  }
  if (params?.load_type && params.load_type.trim().length > 0) {
    queryParams.load_type = params.load_type.trim();
  }
  if (params?.sort_by && params.sort_by.trim().length > 0) {
    queryParams.sort_by = params.sort_by.trim();
  }
  if (params?.search && params.search.trim().length > 0) {
    queryParams.search = params.search.trim();
  }
  if (params?.from_date && params.from_date.trim().length > 0) {
    queryParams.from_date = params.from_date.trim();
  }
  if (params?.to_date && params.to_date.trim().length > 0) {
    queryParams.to_date = params.to_date.trim();
  }
  if (params?.load_id && params.load_id.trim().length > 0) {
    queryParams.load_id = params.load_id.trim();
  }
  if (params?.vehicle_type && params.vehicle_type.trim().length > 0) {
    queryParams.vehicle_type = params.vehicle_type.trim();
  }
  if (params?.type_of_material && params.type_of_material.trim().length > 0) {
    queryParams.type_of_material = params.type_of_material.trim();
  }

  return queryParams;
};

let activeUserRole: string | undefined;

export const loadsApi = {
  setUserRole(role?: string) {
    activeUserRole = role ? role.toLowerCase() : undefined;
  },

  getUserRole(): string | undefined {
    return activeUserRole;
  },
  // ==========================================
  // SHIPPER ENDPOINTS (COMPLETELY UNCHANGED)
  // ==========================================

  /**
   * Shipper — Make Public / Create Load:
   * POST /api/loads/
   */
  async createLoad(payload: CreateLoadPayload): Promise<CreateLoadResponse> {
    const response = await axiosClient.post<CreateLoadResponse>('/loads/', payload, {
      headers: {
        accept: '*/*',
        'Content-Type': 'application/json',
      },
    });
    return response.data;
  },

  /**
   * Shipper — Public Loads:
   * GET /api/loads/?page=1&per_page=20&load_type=public&sort_order=desc&status=pending
   */
  async getPublicLoads(params?: BrowseLoadsParams): Promise<RawBrowseLoadsResponse> {
    const queryParams = buildLoadsParams({
      ...params,
      load_type: 'public',
      status: (params?.status && params.status.trim().length > 0) ? params.status.trim() : 'pending',
      sort_order: params?.sort_order || 'desc',
    });

    const response = await axiosClient.get<RawBrowseLoadsResponse>('/loads/', {
      params: queryParams,
    });
    return response.data;
  },

  /**
   * Shipper — Load Requests / Private Loads:
   * GET /api/loads/?page=1&per_page=20&load_type=private&sort_order=desc&status=pending
   */
  async getPrivateLoads(params?: BrowseLoadsParams): Promise<RawBrowseLoadsResponse> {
    const queryParams = buildLoadsParams({
      ...params,
      load_type: 'private',
      status: (params?.status && params.status.trim().length > 0) ? params.status.trim() : 'pending',
      sort_order: params?.sort_order || 'desc',
    });

    const response = await axiosClient.get<RawBrowseLoadsResponse>('/loads/', {
      params: queryParams,
    });
    return response.data;
  },

  /**
   * Accepted Loads (Persona-aware):
   * Shipper:     GET /api/loads/accepted/shipper?page=1&per_page=20&sort_by=created_at&sort_order=desc
   * Transporter: GET /api/loads/accepted/transporter?page=1&per_page=20&sort_by=created_at&sort_order=desc
   */
  async getAcceptedLoads(
    persona: UserRole,
    params?: BrowseLoadsParams
  ): Promise<RawBrowseLoadsResponse> {
    const acceptedEndpoint =
      persona === 'shipper'
        ? '/loads/accepted/shipper'
        : '/loads/accepted/transporter';

    const queryParams = buildLoadsParams({
      ...params,
      sort_by: params?.sort_by || 'created_at',
      sort_order: params?.sort_order || 'desc',
    });

    const response = await axiosClient.get<RawBrowseLoadsResponse>(acceptedEndpoint, {
      params: queryParams,
    });
    return response.data;
  },

  /**
   * Shipper — Declined Loads:
   * GET /api/loads/?page=1&per_page=20&status=declined&sort_order=desc
   * Note: Do not add load_type unless the backend specifically requires it.
   */
  async getDeclinedLoads(params?: BrowseLoadsParams): Promise<RawBrowseLoadsResponse> {
    const queryParams = buildLoadsParams({
      ...params,
      status: 'declined',
      sort_order: params?.sort_order || 'desc',
    });

    // Ensure load_type is not sent for declined unless explicitly provided
    if (!params?.load_type) {
      delete queryParams.load_type;
    }

    const response = await axiosClient.get<RawBrowseLoadsResponse>('/loads/', {
      params: queryParams,
    });
    return response.data;
  },

  // ==========================================
  // TRANSPORTER ENDPOINTS (NEW UPDATED APIS)
  // ==========================================

  /**
   * Transporter — Public Loads:
   * GET /api/loads/browse?page=1&per_page=20&load_type=public&sort_order=desc
   */
  async getTransporterPublicLoads(params?: BrowseLoadsParams): Promise<RawBrowseLoadsResponse> {
    const queryParams = buildLoadsParams({
      ...params,
      load_type: 'public',
      sort_order: params?.sort_order || 'desc',
    });

    if (!params?.status) {
      delete queryParams.status;
    }

    const response = await axiosClient.get<RawBrowseLoadsResponse>('/loads/browse', {
      params: queryParams,
    });
    return response.data;
  },

  /**
   * Transporter — Load Requests:
   * GET /api/loads/quote-requests/received?page=1&per_page=20&load_type=private&sort_order=desc
   */
  async getTransporterQuoteRequests(params?: BrowseLoadsParams): Promise<RawBrowseLoadsResponse> {
    const queryParams = buildLoadsParams({
      ...params,
      load_type: 'private',
      sort_order: params?.sort_order || 'desc',
    });

    if (!params?.status) {
      delete queryParams.status;
    }

    const response = await axiosClient.get<RawBrowseLoadsResponse>(
      '/loads/quote-requests/received',
      {
        params: queryParams,
      }
    );
    return response.data;
  },

  /**
   * Transporter — Rejected / Declined Loads:
   * GET /api/loads/quote-requests/received?page=1&per_page=20&status=declined&sort_order=desc
   */
  async getTransporterDeclinedLoads(params?: BrowseLoadsParams): Promise<RawBrowseLoadsResponse> {
    const queryParams = buildLoadsParams({
      ...params,
      status: 'declined',
      sort_order: params?.sort_order || 'desc',
    });

    if (!params?.load_type) {
      delete queryParams.load_type;
    }

    const response = await axiosClient.get<RawBrowseLoadsResponse>(
      '/loads/quote-requests/received',
      {
        params: queryParams,
      }
    );
    return response.data;
  },

  /**
   * Transporter — quotes sent (status "accepted" once the shipper accepts):
   * GET /api/loads/quotes/sent?page=1&per_page=100
   */
  async getTransporterSentQuotes(params?: { page?: number; per_page?: number }): Promise<any> {
    const response = await axiosClient.get('/loads/quotes/sent', {
      params: { page: params?.page ?? 1, per_page: params?.per_page ?? 100 },
    });
    return response.data;
  },

  // ==========================================
  // CHAT & MESSAGING ENDPOINTS
  // ==========================================

  /**
   * Get load overview for chat & message list
   * GET /api/loads/overview?page=1&per_page=20&sort_order=desc
   */
  async getLoadsOverview(params?: {
    page?: number;
    per_page?: number;
    sort_order?: 'asc' | 'desc';
    load_status?: 'under_request' | 'accepted';
    load_type?: 'public' | 'private' | 'spot';
    search?: string;
  }): Promise<LoadsOverviewResponse> {
    const queryParams: Record<string, any> = {
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 20,
      sort_order: params?.sort_order ?? 'desc',
    };
    if (params?.load_status) queryParams.load_status = params.load_status;
    if (params?.load_type) queryParams.load_type = params.load_type;
    if (params?.search && params.search.trim().length > 0) {
      queryParams.search = params.search.trim();
    }

    const response = await axiosClient.get<LoadsOverviewResponse>('/loads/overview', {
      params: queryParams,
      headers: {
        accept: '*/*',
      },
    });
    return response.data;
  },

  /**
   * Get load chat messages (paginated)
   * GET /api/loads/{load_id}/messages?page=1&per_page=20
   */
  async getMessages(
    load_id: string,
    params?: GetMessagesParams
  ): Promise<GetMessagesResponse | ChatMessage[]> {
    const queryParams: Record<string, any> = {
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 20,
    };
    if (params?.transporter_id) {
      queryParams.transporter_id = params.transporter_id;
    }

    const response = await axiosClient.get<GetMessagesResponse | ChatMessage[]>(
      `/loads/${load_id}/messages`,
      { params: queryParams }
    );
    return response.data;
  },

  /**
   * Send a message in load conversation
   * POST /api/loads/{load_id}/messages
   */
  async sendMessage(
    load_id: string,
    payload: SendMessagePayload
  ): Promise<ChatMessage> {
    const response = await axiosClient.post<ChatMessage>(
      `/loads/${load_id}/messages`,
      payload
    );
    return response.data;
  },

  /**
   * Respond to a quote (accept, reject, or counter)
   * POST /api/loads/{loadId}/quotes/respond
   */
  async respondToQuote(
    loadId: string,
    payload: {
      quote_id: string;
      action: 'accept' | 'reject' | 'counter';
      counter_amount?: number;
      counter_reason?: string;
      rejection_reason?: string;
    },
    role?: string
  ): Promise<any> {
    const isTransporter = (role || this.getUserRole())?.toLowerCase() === 'transporter';

    // If Transporter persona, call the Transporter endpoint directly:
    // POST /api/loads/quotes/{quote_id}/respond-counter
    if (isTransporter) {
      if ((!payload.quote_id || payload.quote_id === loadId) && payload.action === 'counter' && payload.counter_amount) {
        return await this.sendQuoteForLoad(loadId, {
          base_freight_rate: payload.counter_amount,
          vehicle_registration_no: (payload as any).vehicle_registration_no || 'MH01AB1234',
          remark: payload.counter_reason || 'Counter offer',
        });
      }

      try {
        return await this.respondToCounterOffer(payload.quote_id, {
          action: payload.action,
          counter_amount: payload.counter_amount,
          rejection_reason: payload.rejection_reason || payload.counter_reason,
          quote_load_id: loadId,
        });
      } catch (err: any) {
        const status = err?.statusCode || err?.status || err?.response?.status;
        const msg = String(err?.message || '').toLowerCase();
        // If 403/404 on respond-counter, try direct quote for load if countering
        if (status === 403 || status === 404 || msg.includes('unauthorized') || msg.includes('permission')) {
          if (payload.action === 'counter' && payload.counter_amount) {
            return await this.sendQuoteForLoad(loadId, {
              base_freight_rate: payload.counter_amount,
              vehicle_registration_no: (payload as any).vehicle_registration_no || 'MH01AB1234',
              remark: payload.counter_reason || 'Counter offer',
            });
          }
        }
        throw err;
      }
    }

    // Default (Shipper persona): POST /api/loads/{loadId}/quotes/respond
    try {
      const response = await axiosClient.post(`/loads/${loadId}/quotes/respond`, payload);
      return response.data;
    } catch (err: any) {
      const status = err?.statusCode || err?.status || err?.response?.status;
      const msg = String(err?.message || '').toLowerCase();
      // If 403 Forbidden ("Unauthorized") on shipper endpoint, automatically fallback to transporter endpoint:
      if (status === 403 || status === 404 || msg.includes('unauthorized') || msg.includes('permission')) {
        if (payload.quote_id && payload.quote_id !== loadId) {
          return await this.respondToCounterOffer(payload.quote_id, {
            action: payload.action,
            counter_amount: payload.counter_amount,
            rejection_reason: payload.rejection_reason || payload.counter_reason,
            quote_load_id: loadId,
          });
        }
        if (payload.action === 'counter' && payload.counter_amount) {
          return await this.sendQuoteForLoad(loadId, {
            base_freight_rate: payload.counter_amount,
            vehicle_registration_no: (payload as any).vehicle_registration_no || 'MH01AB1234',
            remark: payload.counter_reason || 'Counter offer',
          });
        }
      }
      throw err;
    }
  },

  /**
   * Respond to a quote request (Transporter submits quote)
   * POST /api/loads/quote-requests/{quoteRequestId}/respond
   */
  async respondToQuoteRequest(
    quoteRequestId: string,
    payload: QuoteRequestRespondPayload
  ): Promise<any> {
    const response = await axiosClient.post(
      `/loads/quote-requests/${quoteRequestId}/respond`,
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

  /**
   * Send quote directly for a load (Transporter persona):
   * POST /api/loads/{load_id}/quote
   */
  async sendQuoteForLoad(loadId: string, payload: QuoteRequestRespondPayload | any): Promise<any> {
    const rent = Number(payload.base_freight_rate ?? payload.fleet_rent ?? 0);
    const toll = Number(payload.toll_tax ?? payload.toll ?? 0);
    const driver = Number(payload.driver_allowance ?? payload.driver ?? 0);
    const taxes = Number(payload.gst_percentage ?? payload.taxes ?? 0);
    const rawDeliveryHours = Number(payload.estimated_delivery_time_hours);
    const validDeliveryHours = !isNaN(rawDeliveryHours) && rawDeliveryHours >= 1 ? rawDeliveryHours : 24;

    const vehicleReg = String(
      payload.vehicle_registration_no ??
      payload.vehicle_number ??
      payload.vehicle_reg_no ??
      payload.registration_number ??
      ''
    ).trim();

    const remarkText = String(payload.remark ?? '').trim();

    // Backend endpoint strictly validates schema:
    // Omit 'action', 'driver', 'toll', 'taxes', 'total', 'fleet_rent' (these trigger 422 Unknown field errors)
    // Always include vehicle_registration_no and remark to avoid Python KeyError in backend
    const sanitizedPayload: Record<string, any> = {
      base_freight_rate: rent,
      toll_tax: toll,
      driver_allowance: driver,
      gst_percentage: taxes,
      loading_charges: Number(payload.loading_charges || 0),
      unloading_charges: Number(payload.unloading_charges || 0),
      other_charges: Number(payload.other_charges || 0),
      advance_percentage: Number(payload.advance_percentage || 0),
      estimated_delivery_time_hours: validDeliveryHours,
      vehicle_registration_no: vehicleReg,
      remark: remarkText,
    };

    const response = await axiosClient.post(
      `/loads/${loadId}/quote`,
      sanitizedPayload,
      {
        headers: {
          accept: '*/*',
          'Content-Type': 'application/json',
        },
      }
    );
    return response.data;
  },

  /**
   * Transporter responds to shipper counter-offer:
   * POST /api/loads/quotes/{quote_id}/respond-counter
   */
  async respondToCounterOffer(
    quoteId: string,
    payload: {
      action: 'accept' | 'reject' | 'counter';
      counter_amount?: number | string;
      rejection_reason?: string;
      quote_load_id?: string;
    }
  ): Promise<any> {
    const body: Record<string, any> = {
      action: payload.action,
    };
    if (payload.action === 'counter' && payload.counter_amount != null) {
      body.counter_amount = String(payload.counter_amount);
    }
    if (payload.rejection_reason) {
      body.rejection_reason = payload.rejection_reason;
    }
    if (payload.quote_load_id) {
      body.quote_load_id = payload.quote_load_id;
    }

    const response = await axiosClient.post(
      `/loads/quotes/${quoteId}/respond-counter`,
      body,
      {
        headers: {
          accept: '*/*',
          'Content-Type': 'application/json',
        },
      }
    );
    return response.data;
  },

  /**
   * Transporter confirms a shipper-initiated payment:
   * POST /api/loads/{load_id}/confirm-payment  { payment_id, status: "success" }
   */
  async confirmPayment(loadId: string, paymentId: string, status: 'success' | 'failed' = 'success'): Promise<any> {
    const response = await axiosClient.post(`/loads/${loadId}/confirm-payment`, {
      payment_id: paymentId,
      status,
    });
    return response.data;
  },

  /**
   * Approve Payment for an accepted load:
   * POST /api/loads/{load_id}/approve-payment
   * No request body. Header: accept wildcard
   */
  async approvePayment(loadId: string): Promise<any> {
    const response = await axiosClient.post(
      `/loads/${loadId}/approve-payment`,
      {},
      {
        headers: {
          accept: '*/*',
        },
      }
    );
    return response.data;
  },

  /**
   * Fetch complete load details by ID:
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
   * Fetch all trips assigned for a load:
   * GET /api/loads/{load_id}/all_trip
   */
  async getAllTrips(loadId: string): Promise<any[]> {
    const response = await axiosClient.get<any>(`/loads/${loadId}/all_trip`, {
      headers: {
        accept: '*/*',
      },
    });
    if (
      response.data &&
      typeof response.data === 'object' &&
      'data' in response.data &&
      Array.isArray(response.data.data)
    ) {
      return response.data.data;
    }
    // Actual shape: { data: { load_id, load_number, route, trips: [...] } }
    if (Array.isArray(response.data?.data?.trips)) {
      return response.data.data.trips;
    }
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return [];
  },

  /**
   * Mark the load as assigned once its whole quantity is covered by trips:
   * POST /api/loads/{load_id}/confirm-trip-assigned  { status: "assigned" } (per API spec)
   */
  async confirmTripAssigned(loadId: string, status: string = 'assigned'): Promise<any> {
    const response = await axiosClient.post(`/loads/${loadId}/confirm-trip-assigned`, { status });
    return response.data;
  },

  /**
   * Delete an assigned trip: DELETE /api/loads/{load_id}/trip/delete  { trip_id }
   */
  async deleteTrip(loadId: string, tripId: string): Promise<any> {
    const response = await axiosClient.delete(`/loads/${loadId}/trip/delete`, {
      data: { trip_id: tripId },
    });
    return response.data;
  },

  /**
   * Assign trip with multipart/form-data:
   * POST /api/loads/{load_id}/assign-trip
   */
  async assignTrip(loadId: string, formData: FormData): Promise<any> {
    const response = await axiosClient.post(`/loads/${loadId}/assign-trip`, formData, {
      headers: {
        accept: '*/*',
      },
      transformRequest: (data) => data,
    });
    return response.data;
  },

  /**
   * Update trip status during journey (started, loading, in_transit, at_delivery, delivered, completed):
   * PUT /api/loads/{load_id}/trip-status
   */
  async updateTripStatus(
    loadId: string,
    payload: {
      status: string;
      trip_id?: string;
      location_lat?: number;
      location_lng?: number;
      notes?: string;
      photo_url?: string;
    }
  ): Promise<any> {
    const response = await axiosClient.put(`/loads/${loadId}/trip-status`, payload, {
      headers: {
        accept: '*/*',
      },
    });
    return response.data;
  },

  /**
   * Submit Trip Handover / Report Breakdown update:
   * PUT /api/loads/{load_id}/trip/update
   */
  async updateTripHandover(loadId: string, formData: FormData): Promise<any> {
    const response = await axiosClient.put(`/loads/${loadId}/trip/update`, formData, {
      headers: {
        accept: '*/*',
      },
      transformRequest: (data) => data,
    });
    return response.data;
  },

  /**
   * Fetch notifications list
   * GET /api/loads/notifications?page=1&per_page=20&type=normal
   */
  async getNotifications(params?: { page?: number; per_page?: number; type?: string }) {
    const response = await axiosClient.get('/loads/notifications', {
      params: {
        page: params?.page ?? 1,
        per_page: params?.per_page ?? 20,
        type: params?.type || 'normal',
      },
      headers: {
        accept: 'application/json',
      },
    });
    return response.data;
  },

  /**
   * Shipper Persona — Search available transporters:
   * GET /api/loads/search-transporters
   */
  async searchTransporters(params: DriverSearchParams): Promise<DriverSearchPaginationResult> {
    return driverSearchApi.searchTransporters(params);
  },

  /**
   * Shipper Persona — Send a direct quote request to selected transporters:
   * POST /api/loads/quote-requests
   */
  async createQuoteRequest(payload: QuoteRequestPayload): Promise<any> {
    // The backend reads every contract field directly (e.g. data['source_pincode']) and fails with
    // "Failed to send quote request: 'source_pincode'" when a key is missing, so always send the
    // full field set: empty text as '', unknown numbers/dates and nullable fields as null.
    const text = (v?: string | null) => (v === undefined || v === null ? '' : v);
    const orNull = <T,>(v: T | undefined | null) => (v === undefined || v === '' ? null : v);

    const body = {
      transporter_ids: payload.transporter_ids,
      fleet_id: orNull(payload.fleet_id),
      source_city: text(payload.source_city),
      source_city_id: text(payload.source_city_id),
      source_pincode: text(payload.source_pincode),
      source_address: text(payload.source_address),
      source_datetime: orNull(payload.source_datetime),
      source_contact_name: text(payload.source_contact_name),
      source_contact_mobile: text(payload.source_contact_mobile),
      destination_city: text(payload.destination_city),
      destination_city_id: text(payload.destination_city_id),
      destination_pincode: text(payload.destination_pincode),
      destination_address: text(payload.destination_address),
      destination_datetime: orNull(payload.destination_datetime),
      destination_contact_name: text(payload.destination_contact_name),
      destination_contact_mobile: text(payload.destination_contact_mobile),
      type_of_material: text(payload.type_of_material),
      nature_of_material: text(payload.nature_of_material),
      packaging_type: orNull(payload.packaging_type),
      max_payload: orNull(payload.max_payload),
      load_unit: orNull(payload.load_unit),
      quantity: payload.quantity ?? 1,
      vehicle_type: text(payload.vehicle_type),
      vehicle_body_type: orNull(payload.vehicle_body_type),
      number_of_vehicles: payload.number_of_vehicles ?? 1,
      shipper_budget_min: orNull(payload.shipper_budget_min),
      shipper_budget_max: orNull(payload.shipper_budget_max),
      shipper_budget: orNull(payload.shipper_budget),
      special_instructions: orNull(payload.special_instructions),
      message: orNull(payload.message),
    };
    const response = await axiosClient.post('/loads/quote-requests', body);
    return response.data;
  },
};

export default loadsApi;

