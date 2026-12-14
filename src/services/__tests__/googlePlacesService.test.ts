import { fetchPlacePredictions, fetchPlaceDetails } from '../googlePlacesService';

declare const global: any;

// Mock global fetch
const originalFetch = global.fetch;

describe('googlePlacesService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  describe('fetchPlacePredictions', () => {
    it('returns an empty array when input is empty or whitespace', async () => {
      const result = await fetchPlacePredictions('');
      expect(result).toEqual([]);

      const emptyResult = await fetchPlacePredictions('   ');
      expect(emptyResult).toEqual([]);
    });

    it('fetches predictions from Google Places Autocomplete API and returns them', async () => {
      const mockPredictions = [
        {
          place_id: 'ChIJwe1EZFlE5zsRAAZc8Ojv-JU',
          description: 'Mumbai, Maharashtra, India',
          structured_formatting: {
            main_text: 'Mumbai',
            secondary_text: 'Maharashtra, India',
          },
        },
      ];

      global.fetch = jest.fn().mockResolvedValueOnce({
        json: async () => ({
          status: 'OK',
          predictions: mockPredictions,
        }),
      } as any);

      const results = await fetchPlacePredictions('Mumbai');
      expect(results).toHaveLength(1);
      expect(results[0].place_id).toBe('ChIJwe1EZFlE5zsRAAZc8Ojv-JU');
      expect(results[0].structured_formatting.main_text).toBe('Mumbai');
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('https://maps.googleapis.com/maps/api/place/autocomplete/json')
      );
    });

    it('falls back to non-country-restricted query if country filter returns ZERO_RESULTS', async () => {
      const fallbackPredictions = [
        {
          place_id: 'intl-place-1',
          description: 'Dubai, United Arab Emirates',
          structured_formatting: {
            main_text: 'Dubai',
            secondary_text: 'United Arab Emirates',
          },
        },
      ];

      global.fetch = jest
        .fn()
        .mockResolvedValueOnce({
          json: async () => ({
            status: 'ZERO_RESULTS',
            predictions: [],
          }),
        } as any)
        .mockResolvedValueOnce({
          json: async () => ({
            status: 'OK',
            predictions: fallbackPredictions,
          }),
        } as any);

      const results = await fetchPlacePredictions('Dubai', { country: 'in' });
      expect(results).toEqual(fallbackPredictions);
      expect(global.fetch).toHaveBeenCalledTimes(2);
    });

    it('returns empty array when network error occurs', async () => {
      global.fetch = jest.fn().mockRejectedValueOnce(new Error('Network error'));
      const results = await fetchPlacePredictions('DelhiNonExistent');
      expect(results).toEqual([]);
    });
  });

  describe('fetchPlaceDetails', () => {
    it('returns null for empty place_id', async () => {
      const details = await fetchPlaceDetails('');
      expect(details).toBeNull();
    });

    it('parses address components and geometry coordinates accurately', async () => {
      const mockDetailsResult = {
        place_id: 'place-mumbai-1',
        name: 'Mumbai Central',
        formatted_address: 'Mumbai Central, Mumbai, Maharashtra 400008, India',
        geometry: {
          location: {
            lat: 18.9696,
            lng: 72.8193,
          },
        },
        address_components: [
          {
            long_name: 'Mumbai',
            short_name: 'Mumbai',
            types: ['locality', 'political'],
          },
          {
            long_name: 'Maharashtra',
            short_name: 'MH',
            types: ['administrative_area_level_1', 'political'],
          },
        ],
      };

      global.fetch = jest.fn().mockResolvedValueOnce({
        json: async () => ({
          status: 'OK',
          result: mockDetailsResult,
        }),
      } as any);

      const details = await fetchPlaceDetails('place-mumbai-1');
      expect(details).not.toBeNull();
      expect(details?.place_id).toBe('place-mumbai-1');
      expect(details?.city).toBe('Mumbai');
      expect(details?.state).toBe('MH');
      expect(details?.latitude).toBe(18.9696);
      expect(details?.longitude).toBe(72.8193);
    });

    it('handles network failure gracefully', async () => {
      global.fetch = jest.fn().mockRejectedValueOnce(new Error('Fetch failed'));
      const details = await fetchPlaceDetails('error-id');
      expect(details).toBeNull();
    });
  });
});
