import loadsApi from '../../../api/loadsApi';
import driverSearchApi from '../../../api/driverSearchApi';
import axiosClient from '../../../api/axiosClient';
import {
  getSearchTransportersQueryKey,
  SEARCH_TRANSPORTERS_QUERY_KEY_ROOT,
} from '../../../hooks/loads/useSearchTransporters';
import { DriverSearchParams } from '../../../types/driverSearch';

jest.mock('../../../api/axiosClient', () => ({
  get: jest.fn(),
  post: jest.fn(),
  interceptors: {
    request: { use: jest.fn() },
    response: { use: jest.fn() },
  },
}));

describe('Search Transporters Shipper Feature Flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Query Key Factory', () => {
    it('generates consistent, stable query key with root and parameter snapshot', () => {
      const params: DriverSearchParams = {
        source_city_id: 'src-delhi',
        destination_city_id: 'dest-mumbai',
        type_of_material: 'Automobiles',
        nature_of_material: 'Break Bulk',
        source_datetime_from: '2026-10-22',
        max_payload: 12,
        load_unit: 2,
        vehicle_type: 'Closed Body Truck',
      };

      const key = getSearchTransportersQueryKey(params);
      expect(key[0]).toBe(SEARCH_TRANSPORTERS_QUERY_KEY_ROOT);
      expect(key[1]).toEqual(
        expect.objectContaining({
          sourceCityId: 'src-delhi',
          destinationCityId: 'dest-mumbai',
          typeOfMaterial: 'Automobiles',
          natureOfMaterial: 'Break Bulk',
          sourceDatetimeFrom: '2026-10-22',
          maxPayload: '12',
          loadUnit: '2',
          vehicleType: 'Closed Body Truck',
        })
      );
    });

    it('handles null/undefined parameters safely with fallback defaults', () => {
      const key = getSearchTransportersQueryKey(null);
      expect(key[0]).toBe(SEARCH_TRANSPORTERS_QUERY_KEY_ROOT);
      expect(key[1]).toEqual(
        expect.objectContaining({
          sourceCityId: '',
          destinationCityId: '',
          typeOfMaterial: '',
          natureOfMaterial: '',
        })
      );
    });
  });

  describe('API Integration: GET /api/loads/search-transporters', () => {
    it('maps all submitted form values to expected backend query parameters', async () => {
      const mockTransporters = [
        {
          id: 'transporter-101',
          company_name: 'Fleetronix Carrier Corp',
          phone: '+91-9876543210',
          vehicle_type: 'Closed Body Truck',
          rating: 4.8,
          source_city: 'Haldwani',
          destination_city: 'Delhi',
          status: 'Available',
        },
      ];

      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          success: true,
          data: mockTransporters,
          total: 1,
          page: 1,
          per_page: 20,
        },
      });

      const params: DriverSearchParams = {
        source_city_id: '',
        destination_city_id: '',
        type_of_material: 'Automobiles',
        nature_of_material: 'Break Bulk',
        source_datetime_from: '2026-10-22',
        max_payload: 12,
        load_unit: 2,
        vehicle_type: 'Closed Body Truck',
        source_city: '',
        destination_city: '',
        source_address: 'Haldwani, Uttarakhand, India',
        destination_address: 'Delhi, India',
      };

      const result = await driverSearchApi.searchTransporters(params);

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/search-transporters', {
        params: expect.objectContaining({
          type_of_material: 'Automobiles',
          nature_of_material: 'Break Bulk',
          source_datetime_from: '2026-10-22',
          max_payload: 12,
          load_unit: 2,
          vehicle_type: 'Closed Body Truck',
          source_address: 'Haldwani, Uttarakhand, India',
          destination_address: 'Delhi, India',
        }),
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].company_name).toBe('Fleetronix Carrier Corp');
      expect(result.items[0].phone).toBe('+91-9876543210');
      expect(result.total).toBe(1);
    });

    it('loadsApi.searchTransporters delegates to searchTransporters correctly', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          success: true,
          data: [
            {
              id: 'transporter-202',
              company_name: 'National Freight Logistics',
              phone: '+91-8877665544',
              rating: 4.9,
            },
          ],
          total: 1,
        },
      });

      const result = await loadsApi.searchTransporters({
        source_city_id: 'city-1',
        destination_city_id: 'city-2',
        vehicle_type: 'Container Truck',
      });

      expect(axiosClient.get).toHaveBeenCalledWith(
        '/loads/search-transporters',
        expect.objectContaining({
          params: expect.objectContaining({
            source_city_id: 'city-1',
            destination_city_id: 'city-2',
            vehicle_type: 'Container Truck',
          }),
        })
      );

      expect(result.items).toHaveLength(1);
      expect(result.items[0].company_name).toBe('National Freight Logistics');
    });

    it('returns empty list gracefully when no transporters match criteria', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          success: true,
          data: [],
          total: 0,
          page: 1,
          per_page: 20,
        },
      });

      const result = await driverSearchApi.searchTransporters({
        source_city_id: 'non-existent',
        destination_city_id: 'non-existent',
      });

      expect(result.items).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('handles API rejection properly', async () => {
      (axiosClient.get as jest.Mock).mockRejectedValueOnce(new Error('Network Error'));

      await expect(
        driverSearchApi.searchTransporters({
          type_of_material: 'Chemicals',
        })
      ).rejects.toThrow('Network Error');
    });

    it('supports public load request fallback when no transporters are found (transporter persona pattern)', async () => {
      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          success: true,
          data: [],
          total: 0,
        },
      });

      const response = await loadsApi.getPublicLoads({
        page: 1,
        per_page: 20,
        sort_by: 'created_at',
        sort_order: 'desc',
      });

      expect(axiosClient.get).toHaveBeenCalledWith('/loads/', {
        params: expect.objectContaining({
          load_type: 'public',
          page: 1,
          per_page: 20,
        }),
      });
      expect(response).toBeDefined();
    });
  });

  describe('API Integration: POST /api/loads/quote-requests', () => {
    it('always sends the full field set so the backend never hits a missing key', async () => {
      (axiosClient.post as jest.Mock).mockResolvedValueOnce({ data: { success: true } });

      await loadsApi.createQuoteRequest({
        transporter_ids: ['tr-9'],
        source_city: 'Nainital',
        source_pincode: undefined, // location picker gave no pincode
        destination_city: 'Solan',
        type_of_material: 'Automobiles',
        nature_of_material: 'Dry Bulk',
        max_payload: 10,
        load_unit: 2,
        vehicle_type: 'Bulker',
        number_of_vehicles: 1,
      });

      const [url, body] = (axiosClient.post as jest.Mock).mock.calls[0];
      expect(url).toBe('/loads/quote-requests');
      // Regression: "Failed to send quote request: 'source_pincode'"
      expect(body).toHaveProperty('source_pincode', '');
      expect(body).toHaveProperty('destination_pincode', '');
      expect(body).toMatchObject({
        transporter_ids: ['tr-9'],
        fleet_id: null,
        source_city: 'Nainital',
        destination_city: 'Solan',
        type_of_material: 'Automobiles',
        nature_of_material: 'Dry Bulk',
        max_payload: 10,
        load_unit: 2,
        vehicle_type: 'Bulker',
        number_of_vehicles: 1,
        quantity: 1,
        source_contact_name: '',
        source_contact_mobile: '',
        destination_contact_name: '',
        destination_contact_mobile: '',
        destination_datetime: null,
        shipper_budget: null,
        message: null,
      });
      // Every key from the API contract is present
      [
        'source_city_id', 'source_address', 'source_datetime', 'destination_city_id', 'destination_address',
        'packaging_type', 'vehicle_body_type', 'shipper_budget_min', 'shipper_budget_max', 'special_instructions',
      ].forEach((key) => expect(body).toHaveProperty(key));
    });
  });
});
