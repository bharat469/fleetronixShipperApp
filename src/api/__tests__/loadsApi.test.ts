import loadsApi from '../loadsApi';
import axiosClient from '../axiosClient';

jest.mock('../axiosClient', () => ({
  get: jest.fn(),
  post: jest.fn(),
  interceptors: {
    request: { use: jest.fn() },
    response: { use: jest.fn() },
  },
}));

describe('loadsApi', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getPublicLoads', () => {
    it('calls /loads/ with public load_type and pending status by default', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: [] });

      await loadsApi.getPublicLoads();

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/', {
        params: {
          page: 1,
          per_page: 20,
          load_type: 'public',
          sort_order: 'desc',
          status: 'pending',
        },
      });
    });

    it('passes search, pagination, and date filters', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: [] });

      await loadsApi.getPublicLoads({
        page: 2,
        per_page: 20,
        search: 'Mumbai',
        from_date: '2026-09-01',
        to_date: '2026-09-28',
      });

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/', {
        params: {
          page: 2,
          per_page: 20,
          load_type: 'public',
          sort_order: 'desc',
          status: 'pending',
          search: 'Mumbai',
          from_date: '2026-09-01',
          to_date: '2026-09-28',
        },
      });
    });

    it('retains load_type=public and status=pending even when params contains undefined fields', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: [] });

      await loadsApi.getPublicLoads({
        page: 1,
        per_page: 20,
        status: undefined,
        load_type: undefined,
      });

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/', {
        params: {
          page: 1,
          per_page: 20,
          load_type: 'public',
          sort_order: 'desc',
          status: 'pending',
        },
      });
    });
  });

  describe('getPrivateLoads', () => {
    it('calls /loads/ with private load_type, desc sort_order, and pending status', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: [] });

      await loadsApi.getPrivateLoads();

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/', {
        params: {
          page: 1,
          per_page: 20,
          load_type: 'private',
          sort_order: 'desc',
          status: 'pending',
        },
      });
    });
  });

  describe('getAcceptedLoads', () => {
    it('calls /loads/accepted/shipper for shipper persona', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: [] });

      await loadsApi.getAcceptedLoads('shipper');

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/accepted/shipper', {
        params: {
          page: 1,
          per_page: 20,
          sort_by: 'created_at',
          sort_order: 'desc',
        },
      });
    });

    it('calls /loads/accepted/transporter for transporter persona', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: [] });

      await loadsApi.getAcceptedLoads('transporter', { page: 3 });

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/accepted/transporter', {
        params: {
          page: 3,
          per_page: 20,
          sort_by: 'created_at',
          sort_order: 'desc',
        },
      });
    });
  });

  describe('getDeclinedLoads', () => {
    it('calls /loads/ with status=declined and does not include load_type by default', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: [] });

      await loadsApi.getDeclinedLoads();

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/', {
        params: {
          page: 1,
          per_page: 20,
          status: 'declined',
          sort_order: 'desc',
        },
      });
    });
  });

  describe('Transporter Endpoints', () => {
    it('getTransporterPublicLoads calls /loads/browse with load_type=public and desc sort_order without status=pending', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: [] });

      await loadsApi.getTransporterPublicLoads();

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/browse', {
        params: {
          page: 1,
          per_page: 20,
          load_type: 'public',
          sort_order: 'desc',
        },
      });
    });

    it('getTransporterQuoteRequests calls /loads/quote-requests/received with load_type=private and desc sort_order', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: [] });

      await loadsApi.getTransporterQuoteRequests();

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/quote-requests/received', {
        params: {
          page: 1,
          per_page: 20,
          load_type: 'private',
          sort_order: 'desc',
        },
      });
    });

    it('getTransporterDeclinedLoads calls /loads/quote-requests/received with status=declined and desc sort_order', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: [] });

      await loadsApi.getTransporterDeclinedLoads();

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/quote-requests/received', {
        params: {
          page: 1,
          per_page: 20,
          status: 'declined',
          sort_order: 'desc',
        },
      });
    });

    it('getLoadsOverview calls /loads/overview with default params and accept: */* header', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: { loads: [] } });

      await loadsApi.getLoadsOverview();

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/overview', {
        params: {
          page: 1,
          per_page: 20,
          sort_order: 'desc',
        },
        headers: {
          accept: '*/*',
        },
      });
    });

    it('getLoadsOverview passes custom pagination, sort_order, load_status, load_type, and search', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({ data: { loads: [] } });

      await loadsApi.getLoadsOverview({
        page: 2,
        per_page: 8,
        sort_order: 'asc',
        load_status: 'accepted',
        load_type: 'public',
        search: 'Pune',
      });

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/overview', {
        params: {
          page: 2,
          per_page: 8,
          sort_order: 'asc',
          load_status: 'accepted',
          load_type: 'public',
          search: 'Pune',
        },
        headers: {
          accept: '*/*',
        },
      });
    });

    it('approvePayment calls /loads/{loadId}/approve-payment with empty body and accept: */* header', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: { success: true } });

      const loadId = '6a7b1bc74fa1326d7151ca83';
      const result = await loadsApi.approvePayment(loadId);

      expect(axiosClient.post).toHaveBeenCalledWith(
        `/loads/${loadId}/approve-payment`,
        {},
        {
          headers: {
            accept: '*/*',
          },
        }
      );
      expect(result).toEqual({ success: true });
    });

    it('respondToQuote posts to /loads/{loadId}/quotes/respond', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: { success: true, message: 'Responded' } });

      const loadId = '6a7b1bc74fa1326d7151ca83';
      const payload = {
        quote_id: 'quote-101',
        action: 'counter' as const,
        counter_amount: 3500,
      };

      loadsApi.setUserRole('shipper');
      const result = await loadsApi.respondToQuote(loadId, payload);
      expect(axiosClient.post).toHaveBeenCalledWith(`/loads/${loadId}/quotes/respond`, payload);
      expect(result).toEqual({ success: true, message: 'Responded' });
    });

    it('respondToQuote directly calls /loads/quotes/{quoteId}/respond-counter when role is transporter', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: { success: true, message: 'Counter accepted' } });

      const loadId = '6adede4c3659a6160513b140';
      const payload = {
        quote_id: 'quote-transporter-1',
        action: 'counter' as const,
        counter_amount: 45000,
      };
      loadsApi.setUserRole('transporter');
      const result = await loadsApi.respondToQuote(loadId, payload);

      expect(axiosClient.post).toHaveBeenCalledWith(
        `/loads/quotes/quote-transporter-1/respond-counter`,
        {
          action: 'counter',
          counter_amount: '45000',
          quote_load_id: loadId,
        },
        expect.any(Object)
      );
      expect(result).toEqual({ success: true, message: 'Counter accepted' });
    });

    it('respondToQuote automatically falls back to /loads/quotes/{quoteId}/respond-counter when 403 Forbidden is returned for transporter', async () => {
      // First call (/loads/{loadId}/quotes/respond) fails with 403
      (axiosClient.post as jest.Mock).mockRejectedValueOnce({
        response: { status: 403, data: { message: 'Unauthorized', success: false } },
      });
      // Second call (/loads/quotes/{quoteId}/respond-counter) succeeds
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({
        data: { success: true, message: 'Counter submitted via transporter endpoint' },
      });

      const loadId = '6adede4c3659a6160513b140';
      const payload = {
        quote_id: 'quote-transporter-1',
        action: 'counter' as const,
        counter_amount: 45000,
      };

      loadsApi.setUserRole('shipper');
      const result = await loadsApi.respondToQuote(loadId, payload);

      expect(axiosClient.post).toHaveBeenNthCalledWith(
        1,
        `/loads/${loadId}/quotes/respond`,
        payload
      );
      expect(axiosClient.post).toHaveBeenNthCalledWith(
        2,
        `/loads/quotes/quote-transporter-1/respond-counter`,
        {
          action: 'counter',
          counter_amount: '45000',
          quote_load_id: loadId,
        },
        expect.any(Object)
      );
      expect(result).toEqual({ success: true, message: 'Counter submitted via transporter endpoint' });
    });

    it('respondToQuoteRequest posts to /loads/quote-requests/{quoteRequestId}/respond with full typed payload', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: { success: true, message: 'Quote submitted' } });

      const quoteRequestId = '6ac72da131c21d25c46cb025';
      const payload = {
        action: 'quote',
        base_freight_rate: 1000,
        toll_tax: 20,
        loading_charges: 0,
        unloading_charges: 0,
        driver_allowance: 0,
        other_charges: 0,
        gst_percentage: 0,
        advance_percentage: 30,
        vehicle_registration_no: 'DL01AB1234',
        estimated_delivery_time_hours: 24,
        remark: 'Ready for pickup',
        fleet_rent: 1000,
        toll: 20,
        driver: 0,
        taxes: 0,
        total: 1020,
      };

      const result = await loadsApi.respondToQuoteRequest(quoteRequestId, payload);

      expect(axiosClient.post).toHaveBeenCalledWith(
        `/loads/quote-requests/${quoteRequestId}/respond`,
        payload,
        {
          headers: {
            accept: '*/*',
            'Content-Type': 'application/json',
          },
        }
      );
      expect(result).toEqual({ success: true, message: 'Quote submitted' });
    });

    it('sendQuoteForLoad posts to /loads/{loadId}/quote with sanitized payload omitting unknown fields and ensuring estimated_delivery_time_hours >= 1', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: { success: true, message: 'Quote submitted for load' } });

      const loadId = '6adede4c3659a6160513b140';
      const unSanitizedPayload = {
        action: 'quote',
        base_freight_rate: 1500,
        toll_tax: 50,
        loading_charges: 0,
        unloading_charges: 0,
        driver_allowance: 100,
        other_charges: 0,
        gst_percentage: 18,
        advance_percentage: 20,
        vehicle_registration_no: 'UP32AB1234',
        estimated_delivery_time_hours: 0, // Should be corrected to >= 1
        remark: 'Direct quote',
        fleet_rent: 1500, // Should be omitted
        toll: 50,         // Should be omitted
        driver: 100,      // Should be omitted
        taxes: 18,        // Should be omitted
        total: 1668,      // Should be omitted
      };

      const result = await loadsApi.sendQuoteForLoad(loadId, unSanitizedPayload);

      expect(axiosClient.post).toHaveBeenCalledWith(
        `/loads/${loadId}/quote`,
        {
          base_freight_rate: 1500,
          toll_tax: 50,
          driver_allowance: 100,
          gst_percentage: 18,
          loading_charges: 0,
          unloading_charges: 0,
          other_charges: 0,
          advance_percentage: 20,
          estimated_delivery_time_hours: 24,
          vehicle_registration_no: 'UP32AB1234',
          remark: 'Direct quote',
        },
        {
          headers: {
            accept: '*/*',
            'Content-Type': 'application/json',
          },
        }
      );
      expect(result).toEqual({ success: true, message: 'Quote submitted for load' });
    });

    it('sendQuoteForLoad always includes vehicle_registration_no and remark keys even when empty to prevent backend KeyError', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: { success: true, message: 'Quote submitted for load' } });

      const loadId = '6adede4c3659a6160513b140';
      const payloadWithoutReg = {
        base_freight_rate: 2000,
      };

      await loadsApi.sendQuoteForLoad(loadId, payloadWithoutReg);

      expect(axiosClient.post).toHaveBeenCalledWith(
        `/loads/${loadId}/quote`,
        expect.objectContaining({
          base_freight_rate: 2000,
          vehicle_registration_no: '',
          remark: '',
          estimated_delivery_time_hours: 24,
        }),
        expect.any(Object)
      );
    });
  });

  describe('createLoad', () => {
    it('submits create-load payload to /loads/ with proper headers', async () => {
      const mockResponse = {
        success: true,
        message: 'Load created successfully',
        data: {
          load_id: '6ac4da6731c21d25c46ca96a',
          load_number: 'LD20261023001',
          status: 'pending',
        },
      };
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: mockResponse });

      const payload = {
        source_address: 'Connaught Place, New Delhi, Delhi 110001',
        source_city: 'New Delhi',
        source_state: 'Delhi',
        source_pincode: '110001',
        source_latitude: 28.6315,
        source_longitude: 77.2167,
        destination_address: 'Marine Drive, Mumbai, Maharashtra 400020',
        destination_city: 'Mumbai',
        destination_state: 'Maharashtra',
        destination_pincode: '400020',
        destination_latitude: 18.9438,
        destination_longitude: 72.8231,
        source_city_id: 'city-delhi-01',
        destination_city_id: 'city-mumbai-02',
        type_of_material: 'Electronics',
        nature_of_material: 'Fragile',
        max_payload: 500,
        load_unit: 1,
        vehicle_type: 'Closed Truck',
        source_datetime: '2026-05-01T08:00:00',
        shipper_budget_max: 50000,
        special_instructions: 'Handle with care',
        estimated_distance_km: 1420.5,
        estimated_duration_hours: 28.4,
        estimated_arrival_datetime: '2026-05-02T12:24:00',
      };

      const result = await loadsApi.createLoad(payload);

      expect(axiosClient.post).toHaveBeenCalledWith('/loads/', payload, {
        headers: {
          accept: '*/*',
          'Content-Type': 'application/json',
        },
      });
      expect(result).toEqual(mockResponse);
    });
  });

  describe('respondToCounterOffer', () => {
    it('calls POST /loads/quotes/{quoteId}/respond-counter with action accept', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: { success: true, message: 'Accepted' } });

      const res = await loadsApi.respondToCounterOffer('quote-123', { action: 'accept' });

      expect(axiosClient.post).toHaveBeenCalledWith(
        '/loads/quotes/quote-123/respond-counter',
        { action: 'accept' },
        expect.any(Object)
      );
      expect(res).toEqual({ success: true, message: 'Accepted' });
    });

    it('calls POST /loads/quotes/{quoteId}/respond-counter with action counter and counter_amount', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: { success: true, message: 'Counter submitted' } });

      const res = await loadsApi.respondToCounterOffer('quote-123', {
        action: 'counter',
        counter_amount: 45000,
        quote_load_id: 'load-456',
      });

      expect(axiosClient.post).toHaveBeenCalledWith(
        '/loads/quotes/quote-123/respond-counter',
        {
          action: 'counter',
          counter_amount: '45000',
          quote_load_id: 'load-456',
        },
        expect.any(Object)
      );
      expect(res).toEqual({ success: true, message: 'Counter submitted' });
    });
  });
});

