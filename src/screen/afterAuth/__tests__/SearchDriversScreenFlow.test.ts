import driverSearchApi from '../../../api/driverSearchApi';
import driverRequestsApi from '../../../api/driverRequestsApi';
import axiosClient from '../../../api/axiosClient';
import {
  PUBLIC_DRIVER_REQUESTS_KEY,
  getDriverRequestsQueryKey,
} from '../../../hooks/transporter/useDriverRequests';

jest.mock('../../../api/axiosClient', () => ({
  get: jest.fn(),
  post: jest.fn(),
  interceptors: {
    request: { use: jest.fn() },
    response: { use: jest.fn() },
  },
}));

describe('Search Drivers & Make Public Request End-to-End Workflow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Search Flow Scenarios', () => {
    it('1. Search results with matching drivers return normally and do not require public request', async () => {
      const mockDrivers = [
        {
          id: 'drv-1',
          driver_name: 'Vikram Singh',
          phone: '+91-9876543210',
          vehicle_number: 'HR26CZ9090',
        },
      ];

      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          success: true,
          data: mockDrivers,
          total: 1,
          page: 1,
          per_page: 20,
        },
      });

      const searchResult = await driverSearchApi.searchDrivers({
        origin_id: 'city-1',
        destination_id: 'city-2',
        from_date: '2026-06-01',
        to_date: '2026-06-03',
      });

      expect(searchResult.items).toHaveLength(1);
      expect(searchResult.total).toBe(1);
      // POST API should never be called when drivers are found
      expect(axiosClient.post).not.toHaveBeenCalled();
    });

    it('2. Successful search returning zero drivers qualifies for public driver request', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          success: true,
          data: [],
          total: 0,
          page: 1,
          per_page: 20,
        },
      });

      const searchResult = await driverSearchApi.searchDrivers({
        origin_id: 'city-1',
        destination_id: 'city-2',
        from_date: '2026-06-01',
        to_date: '2026-06-03',
      });

      expect(searchResult.items).toHaveLength(0);
      expect(searchResult.total).toBe(0);
    });

    it('3. Search API failure throws error and does not submit public request', async () => {
      (axiosClient.get as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      await expect(
        driverSearchApi.searchDrivers({
          origin_id: 'city-1',
          destination_id: 'city-2',
        })
      ).rejects.toThrow('Network error');

      expect(axiosClient.post).not.toHaveBeenCalled();
    });
  });

  describe('Public Request Creation & Validation Flow', () => {
    it('4. Make It Public sends request_type: "public" and strictly omits driver_id', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({
        data: { success: true, message: 'Created' },
      });

      const payload = {
        request_type: 'public' as const,
        origin: 'Mumbai',
        origin_id: '664abc000000000000000010',
        destination: 'Pune',
        destination_id: '664abc000000000000000011',
        vehicle_type: 'Open Truck',
        vehicle_type_id: '664abc000000000000000001',
        from_date: '2026-06-01',
        to_date: '2026-06-03',
        notes: 'Handle with care',
        load_id: '664abc123def4567890aaa01',
      };

      await driverRequestsApi.createPublicDriverRequest(payload);

      expect(axiosClient.post).toHaveBeenCalledTimes(1);
      const postArgs = (axiosClient.post as jest.Mock).mock.calls[0];
      expect(postArgs[0]).toBe('/transporter/driver-requests');

      const body = postArgs[1];
      expect(body.request_type).toBe('public');
      expect(body).not.toHaveProperty('driver_id');
      expect(body.driver_id).toBeUndefined();
      expect(body.origin).toBe('Mumbai');
      expect(body.destination).toBe('Pune');
      expect(body.from_date).toBe('2026-06-01');
      expect(body.to_date).toBe('2026-06-03');
      expect(body.vehicle_type).toBe('Open Truck');
      expect(body.load_id).toBe('664abc123def4567890aaa01');
      expect(body.notes).toBe('Handle with care');
    });

    it('5. Refreshes public driver requests listing using canonical GET parameters', async () => {
      const mockListing = {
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

      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: { success: true, ...mockListing },
      });

      const listing = await driverRequestsApi.getDriverRequests({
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
      expect(listing.items).toHaveLength(1);
    });

    it('6. Direct driver requests remain functional and send request_type: "direct" with driver_id', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({
        data: { success: true },
      });

      await driverRequestsApi.createDirectDriverRequest({
        request_type: 'direct',
        driver_id: 'driver-999',
        origin: 'Mumbai',
        destination: 'Goa',
      });

      const directBody = (axiosClient.post as jest.Mock).mock.calls[0][1];
      expect(directBody.request_type).toBe('direct');
      expect(directBody.driver_id).toBe('driver-999');
    });

    it('7. Canonical query key matches the required tab, page, per_page, sort_order contract', () => {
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
  });

  describe('Shipper Persona Search & Public Loads Flow', () => {
    it('8. Shipper searches transporters via GET /loads/search-transporters with query params', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          success: true,
          data: [
            {
              id: 'trans-1',
              company_name: 'Fast Logistics',
              phone: '+91-9988776655',
              vehicle_type: 'Bulker',
            },
          ],
          total: 1,
          page: 1,
          per_page: 20,
        },
      });

      const result = await driverSearchApi.searchTransporters({
        source_city_id: 'src-1',
        destination_city_id: 'dest-1',
        type_of_material: 'Agricultural Produce',
        nature_of_material: 'Break Bulk',
        source_datetime_from: '2026-10-10',
        max_payload: 120,
        load_unit: 1,
        vehicle_type: 'Bulker',
      });

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/search-transporters', {
        params: expect.objectContaining({
          source_city_id: 'src-1',
          destination_city_id: 'dest-1',
          type_of_material: 'Agricultural Produce',
          nature_of_material: 'Break Bulk',
          source_datetime_from: '2026-10-10',
          max_payload: 120,
          load_unit: 1,
          vehicle_type: 'Bulker',
        }),
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].company_name).toBe('Fast Logistics');
    });
  });
});
