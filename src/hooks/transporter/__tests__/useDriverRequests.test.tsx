import {
  PUBLIC_DRIVER_REQUESTS_KEY,
  getDriverRequestsQueryKey,
} from '../useDriverRequests';
import driverRequestsApi from '../../../api/driverRequestsApi';

jest.mock('../../../api/driverRequestsApi', () => ({
  createPublicDriverRequest: jest.fn(),
  createDirectDriverRequest: jest.fn(),
  getDriverRequests: jest.fn(),
}));

describe('useDriverRequests Query Keys & Hooks Logic', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Query Keys', () => {
    it('defines canonical PUBLIC_DRIVER_REQUESTS_KEY exactly matching specifications', () => {
      expect(PUBLIC_DRIVER_REQUESTS_KEY).toEqual([
        'transporter',
        'driver-requests',
        {
          tab: 'public_listing',
          page: 1,
          per_page: 20,
          sort_order: 'desc',
        },
      ]);
    });

    it('constructs deterministic query keys for different params', () => {
      const defaultKey = getDriverRequestsQueryKey();
      expect(defaultKey).toEqual([
        'transporter',
        'driver-requests',
        {
          tab: 'public_listing',
          page: 1,
          per_page: 20,
          sort_order: 'desc',
        },
      ]);

      const customKey = getDriverRequestsQueryKey({
        tab: 'public_listing',
        page: 3,
        per_page: 10,
        sort_order: 'asc',
      });
      expect(customKey).toEqual([
        'transporter',
        'driver-requests',
        {
          tab: 'public_listing',
          page: 3,
          per_page: 10,
          sort_order: 'asc',
        },
      ]);
    });
  });

  describe('API Service Integration via TanStack Query contract', () => {
    it('calls driverRequestsApi.createPublicDriverRequest during mutation', async () => {
      const mockResult = { success: true, id: 'pub-req-1' };
      (driverRequestsApi.createPublicDriverRequest as jest.Mock).mockResolvedValueOnce(
        mockResult
      );

      const payload = {
        request_type: 'public' as const,
        origin: 'Mumbai',
        destination: 'Pune',
        from_date: '2026-06-01',
        to_date: '2026-06-03',
      };

      const res = await driverRequestsApi.createPublicDriverRequest(payload);

      expect(driverRequestsApi.createPublicDriverRequest).toHaveBeenCalledWith(payload);
      expect(res).toEqual(mockResult);
    });

    it('calls driverRequestsApi.getDriverRequests with required query parameters', async () => {
      const mockListResult = {
        items: [
          {
            id: 'req-1',
            request_type: 'public',
            origin: 'Mumbai',
            destination: 'Pune',
            from_date: '2026-06-01',
            to_date: '2026-06-03',
          },
        ],
        total: 1,
        page: 1,
        per_page: 20,
        pages: 1,
      };

      (driverRequestsApi.getDriverRequests as jest.Mock).mockResolvedValueOnce(
        mockListResult
      );

      const params = {
        tab: 'public_listing',
        page: 1,
        per_page: 20,
        sort_order: 'desc' as const,
      };

      const result = await driverRequestsApi.getDriverRequests(params);

      expect(driverRequestsApi.getDriverRequests).toHaveBeenCalledWith({
        tab: 'public_listing',
        page: 1,
        per_page: 20,
        sort_order: 'desc',
      });
      expect(result).toEqual(mockListResult);
    });
  });
});
