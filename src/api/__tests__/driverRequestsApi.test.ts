import driverRequestsApi from '../driverRequestsApi';
import axiosClient from '../axiosClient';
import {
  CreatePublicDriverRequestPayload,
  CreateDirectDriverRequestPayload,
} from '../../types/driverRequest';

jest.mock('../axiosClient', () => ({
  get: jest.fn(),
  post: jest.fn(),
  interceptors: {
    request: { use: jest.fn() },
    response: { use: jest.fn() },
  },
}));

describe('driverRequestsApi', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createPublicDriverRequest', () => {
    it('calls POST /transporter/driver-requests with request_type "public" and NEVER includes driver_id', async () => {
      const mockResponse = {
        success: true,
        message: 'Public driver request created successfully',
        data: {
          id: 'req-123',
          request_type: 'public',
          origin: 'Mumbai',
          destination: 'Pune',
          from_date: '2026-06-01',
          to_date: '2026-06-03',
        },
      };

      (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: mockResponse });

      const payload: CreatePublicDriverRequestPayload = {
        request_type: 'public',
        origin: 'Mumbai',
        origin_id: '664abc000000000000000010',
        destination: 'Pune',
        destination_id: '664abc000000000000000011',
        vehicle_type: 'Open Truck',
        vehicle_type_id: '664abc000000000000000001',
        from_date: '2026-06-01',
        to_date: '2026-06-03',
        notes: 'Handle with care – fragile goods.',
        load_id: '664abc123def4567890aaa01',
      };

      const result = await driverRequestsApi.createPublicDriverRequest(payload);

      expect(axiosClient.post).toHaveBeenCalledTimes(1);
      expect(axiosClient.post).toHaveBeenCalledWith('/transporter/driver-requests', {
        request_type: 'public',
        origin: 'Mumbai',
        origin_id: '664abc000000000000000010',
        destination: 'Pune',
        destination_id: '664abc000000000000000011',
        vehicle_type: 'Open Truck',
        vehicle_type_id: '664abc000000000000000001',
        from_date: '2026-06-01',
        to_date: '2026-06-03',
        notes: 'Handle with care – fragile goods.',
        load_id: '664abc123def4567890aaa01',
      });

      // Verify driver_id is NOT in the sent payload
      const sentPayload = (axiosClient.post as jest.Mock).mock.calls[0][1];
      expect(sentPayload).not.toHaveProperty('driver_id');
      expect(sentPayload.driver_id).toBeUndefined();
      expect(sentPayload.request_type).toBe('public');
      expect(result).toEqual(mockResponse);
    });

    it('sanitizes strings and omits optional empty fields', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({
        data: { success: true },
      });

      const payload: CreatePublicDriverRequestPayload = {
        request_type: 'public',
        origin: '  Delhi  ',
        destination: '  Jaipur  ',
        from_date: '2026-10-15',
        to_date: '2026-10-18',
        origin_id: '',
        destination_id: '   ',
        vehicle_type: '',
        notes: '   ',
      };

      await driverRequestsApi.createPublicDriverRequest(payload);

      const sentPayload = (axiosClient.post as jest.Mock).mock.calls[0][1];
      expect(sentPayload).toEqual({
        request_type: 'public',
        origin: 'Delhi',
        destination: 'Jaipur',
        from_date: '2026-10-15',
        to_date: '2026-10-18',
      });
      expect(sentPayload).not.toHaveProperty('driver_id');
      expect(sentPayload).not.toHaveProperty('origin_id');
      expect(sentPayload).not.toHaveProperty('destination_id');
      expect(sentPayload).not.toHaveProperty('vehicle_type');
      expect(sentPayload).not.toHaveProperty('notes');
    });

    it('strips any accidental driver_id passed to public request', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({
        data: { success: true },
      });

      const payload: any = {
        request_type: 'public',
        origin: 'Kolkata',
        destination: 'Patna',
        from_date: '2026-11-01',
        to_date: '2026-11-05',
        driver_id: 'accidental-driver-id',
      };

      await driverRequestsApi.createPublicDriverRequest(payload);

      const sentPayload = (axiosClient.post as jest.Mock).mock.calls[0][1];
      expect(sentPayload).not.toHaveProperty('driver_id');
      expect(sentPayload.request_type).toBe('public');
    });
  });

  describe('createDirectDriverRequest', () => {
    it('calls POST /transporter/driver-requests with request_type "direct" and includes driver_id', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({
        data: { success: true },
      });

      const payload: CreateDirectDriverRequestPayload = {
        request_type: 'direct',
        driver_id: 'drv-456',
        origin: 'Chennai',
        destination: 'Bangalore',
      };

      await driverRequestsApi.createDirectDriverRequest(payload);

      expect(axiosClient.post).toHaveBeenCalledWith('/transporter/driver-requests', {
        request_type: 'direct',
        driver_id: 'drv-456',
        origin: 'Chennai',
        destination: 'Bangalore',
      });
    });
  });

  describe('getDriverRequests', () => {
    it('calls GET /transporter/driver-requests with tab=public_listing&page=1&per_page=20&sort_order=desc by default', async () => {
      const mockItems = [
        {
          id: 'req-1',
          request_type: 'public',
          origin: 'Mumbai',
          destination: 'Pune',
          from_date: '2026-06-01',
          to_date: '2026-06-03',
        },
      ];

      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          success: true,
          data: mockItems,
          total: 1,
          page: 1,
          per_page: 20,
          pages: 1,
        },
      });

      const result = await driverRequestsApi.getDriverRequests({
        tab: 'public_listing',
        page: 1,
        per_page: 20,
        sort_order: 'desc',
      });

      expect(axiosClient.get).toHaveBeenCalledWith('/transporter/driver-requests', {
        params: {
          tab: 'public_listing',
          page: 1,
          per_page: 20,
          sort_order: 'desc',
        },
      });

      expect(result.items).toEqual(mockItems);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.per_page).toBe(20);
      expect(result.pages).toBe(1);
    });

    it('handles nested data objects with items or requests', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          data: {
            items: [{ id: 'req-2', request_type: 'public', origin: 'Agra', destination: 'Noida' }],
            total: 25,
            page: 2,
            pages: 2,
          },
        },
      });

      const result = await driverRequestsApi.getDriverRequests({
        tab: 'public_listing',
        page: 2,
        per_page: 20,
        sort_order: 'desc',
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].id).toBe('req-2');
      expect(result.total).toBe(25);
      expect(result.page).toBe(2);
      expect(result.pages).toBe(2);
    });
  });

  describe('respondToDriverRequest', () => {
    it.each(['accept', 'reject'] as const)('POSTs %s to the respond endpoint', async (action) => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: { success: true } });

      const result = await driverRequestsApi.respondToDriverRequest('6adf3cec6726432941572fac', {
        action,
        driver_id: '6a605f9e42df8eb032e6994b',
      });

      expect(axiosClient.post).toHaveBeenCalledWith(
        '/transporter/driver-requests/6adf3cec6726432941572fac/respond',
        { action, driver_id: '6a605f9e42df8eb032e6994b' }
      );
      expect(result).toEqual({ success: true });
    });
  });
});
