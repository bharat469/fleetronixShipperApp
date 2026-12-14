import driverSearchApi from '../driverSearchApi';
import masterApi from '../masterApi';
import axiosClient from '../axiosClient';
import { getDriverSearchQueryKey } from '../../hooks/transporter/useDriverSearch';
import { MASTER_CITIES_QUERY_KEY } from '../../hooks/master/useCities';
import { MASTER_VEHICLE_TYPES_QUERY_KEY } from '../../hooks/master/useVehicleTypes';

jest.mock('../../hooks/user/useUserRole', () => ({
  useUserRole: jest.fn(() => 'transporter'),
  selectUserRole: jest.fn(() => 'transporter'),
  default: jest.fn(() => 'transporter'),
}));

jest.mock('../axiosClient', () => ({
  get: jest.fn(),
  post: jest.fn(),
  interceptors: {
    request: { use: jest.fn() },
    response: { use: jest.fn() },
  },
}));

describe('driverSearchApi & masterApi for Driver Search', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('driverSearchApi.searchDrivers', () => {
    it('calls GET /transporter/driver-search with sanitized query parameters', async () => {
      const mockDrivers = [
        {
          id: 'drv-1',
          driver_name: 'Vikram Singh',
          phone: '+91-9876543210',
          vehicle_number: 'HR26CZ9090',
          vehicle_type_name: 'Closed Body Truck',
          origin_city: 'Agartala',
          destination_city: 'Kolkata',
          rating: 4.8,
        },
      ];

      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          success: true,
          data: mockDrivers,
          total: 1,
          page: 1,
          per_page: 20,
          pages: 1,
        },
      });

      const result = await driverSearchApi.searchDrivers({
        origin_id: '6a5a2a9366dc457cce18d11d',
        destination_id: '6a5a2a9266dc457cce18cf42',
        from_date: '2026-10-12',
        to_date: '2026-10-22',
        vehicle_type_id: '6a5a2a9266dc457cce18cec5',
        page: 1,
        per_page: 20,
        sort_by: 'created_at',
        sort_order: 'desc',
      });

      expect(axiosClient.get).toHaveBeenCalledWith('/transporter/driver-search', {
        params: {
          origin_id: '6a5a2a9366dc457cce18d11d',
          destination_id: '6a5a2a9266dc457cce18cf42',
          from_date: '2026-10-12',
          to_date: '2026-10-22',
          vehicle_type_id: '6a5a2a9266dc457cce18cec5',
          page: 1,
          per_page: 20,
          sort_by: 'created_at',
          sort_order: 'desc',
        },
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].driver_name).toBe('Vikram Singh');
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
    });

    it('omits undefined or empty string parameters from request', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: [],
      });

      await driverSearchApi.searchDrivers({
        origin_id: '',
        destination_id: '   ',
        page: 1,
        per_page: 20,
      });

      expect(axiosClient.get).toHaveBeenCalledWith('/transporter/driver-search', {
        params: {
          page: 1,
          per_page: 20,
          sort_by: 'created_at',
          sort_order: 'desc',
        },
      });
    });

    it('handles diverse backend payload shapes (flat array, envelope with data, nested items)', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          data: {
            items: [
              { id: 'drv-2', name: 'Rajesh Kumar', vehicle_number: 'DL01AB1234' },
            ],
            total: 50,
            page: 2,
            pages: 3,
          },
        },
      });

      const result = await driverSearchApi.searchDrivers({
        page: 2,
        per_page: 20,
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].name).toBe('Rajesh Kumar');
      expect(result.total).toBe(50);
      expect(result.page).toBe(2);
      expect(result.pages).toBe(3);
    });
  });

  describe('driverSearchApi.searchTransporters (Shipper Persona)', () => {
    it('calls GET /loads/search-transporters with sanitized query parameters', async () => {
      const mockTransporters = [
        {
          id: 'transporter-1',
          company_name: 'Maersk Pvt Ltd',
          phone: '+91-9876543210',
          vehicle_type: 'Bulker',
          source_city: 'Agra',
          destination_city: 'Ahmedabad',
          rating: 4.9,
        },
      ];

      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          success: true,
          data: mockTransporters,
          total: 1,
          page: 1,
          per_page: 20,
          pages: 1,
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
        source_address: 'Agra, Uttar Pradesh, India',
        destination_address: 'Ahmedabad, Gujarat, India',
        page: 1,
        per_page: 20,
        sort_by: 'created_at',
        sort_order: 'desc',
      });

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/search-transporters', {
        params: {
          source_city_id: 'src-1',
          destination_city_id: 'dest-1',
          type_of_material: 'Agricultural Produce',
          nature_of_material: 'Break Bulk',
          source_datetime_from: '2026-10-10',
          max_payload: 120,
          load_unit: 1,
          vehicle_type: 'Bulker',
          source_address: 'Agra, Uttar Pradesh, India',
          destination_address: 'Ahmedabad, Gujarat, India',
          page: 1,
          per_page: 20,
          sort_by: 'created_at',
          sort_order: 'desc',
        },
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].driver_name).toBe('Maersk Pvt Ltd');
      expect(result.items[0].company_name).toBe('Maersk Pvt Ltd');
      expect(result.total).toBe(1);
    });
  });

  describe('masterApi.getCities', () => {
    it('calls GET /master/cities and returns city array', async () => {
      const mockCities = [
        { id: 'city-1', name: 'Agartala', state: 'Tripura' },
        { id: 'city-2', name: 'Kolkata', state: 'West Bengal' },
      ];

      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          success: true,
          data: mockCities,
        },
      });

      const cities = await masterApi.getCities();
      expect(axiosClient.get).toHaveBeenCalledWith('/master/cities');
      expect(cities).toEqual(mockCities);
    });
  });

  describe('Query Keys', () => {
    it('constructs stable and specific query keys matching specification', () => {
      const searchKey = getDriverSearchQueryKey(
        {
          origin_id: 'orig-1',
          destination_id: 'dest-1',
          from_date: '2026-10-12',
          to_date: '2026-10-22',
          vehicle_type_id: 'veh-1',
          page: 1,
          per_page: 20,
        },
        'transporter'
      );

      expect(searchKey[0]).toBe('transporter');
      expect(searchKey[1]).toBe('driverSearch');
      expect((searchKey[2] as any).originId).toBe('orig-1');
      expect((searchKey[2] as any).destinationId).toBe('dest-1');
      expect((searchKey[2] as any).fromDate).toBe('2026-10-12');
      expect((searchKey[2] as any).toDate).toBe('2026-10-22');
      expect((searchKey[2] as any).vehicleTypeId).toBe('veh-1');
      expect((searchKey[2] as any).sortBy).toBe('created_at');
      expect((searchKey[2] as any).sortOrder).toBe('desc');

      const shipperKey = getDriverSearchQueryKey(
        {
          source_city_id: 'src-1',
          destination_city_id: 'dest-1',
        },
        'shipper'
      );
      expect(shipperKey[0]).toBe('shipper');

      expect(MASTER_CITIES_QUERY_KEY).toEqual(['masters', 'cities']);
      expect(MASTER_VEHICLE_TYPES_QUERY_KEY).toEqual(['masters', 'vehicleTypes']);
    });
  });
});
