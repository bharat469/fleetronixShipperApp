import ENV from '../config/env';

export interface GooglePlacePrediction {
  place_id: string;
  description: string;
  structured_formatting: {
    main_text: string;
    secondary_text?: string;
  };
  types?: string[];
}

export interface GooglePlaceDetails {
  place_id: string;
  formatted_address: string;
  name?: string;
  latitude?: number;
  longitude?: number;
  city?: string;
  state?: string;
  pincode?: string;
}

// In-memory prediction cache to minimize unnecessary API calls while typing
const predictionsCache = new Map<string, GooglePlacePrediction[]>();
const inFlightRequests = new Map<string, Promise<GooglePlacePrediction[]>>();

/**
 * Fetches place autocomplete predictions from Google Places API
 */
export async function fetchPlacePredictions(
  input: string,
  options?: { country?: string }
): Promise<GooglePlacePrediction[]> {
  const query = input.trim();
  if (!query || query.length < 1) {
    return [];
  }

  const country = options?.country || 'in';
  const cacheKey = `${country}:${query.toLowerCase()}`;

  if (predictionsCache.has(cacheKey)) {
    return predictionsCache.get(cacheKey)!;
  }

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey)!;
  }

  const apiKey = ENV.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    console.warn('[GooglePlaces] GOOGLE_MAPS_API_KEY is not defined in ENV.');
    return [];
  }

  const fetchPromise = (async () => {
    try {
      let url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
        query
      )}&key=${apiKey}&language=en`;

      if (country) {
        url += `&components=country:${country}`;
      }

      console.log('[GooglePlaces] Sending autocomplete query to Google API:', query);
      const response = await fetch(url);
      const data = await response.json();
      console.log('[GooglePlaces] Google API response status:', data.status, 'count:', data.predictions?.length ?? 0);

      if (data.status === 'OK' && Array.isArray(data.predictions)) {
        predictionsCache.set(cacheKey, data.predictions);
        return data.predictions as GooglePlacePrediction[];
      }

      // If country-restricted search returns zero results, retry once without country restriction
      if (data.status === 'ZERO_RESULTS' && country) {
        const fallbackUrl = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
          query
        )}&key=${apiKey}&language=en`;
        const fallbackRes = await fetch(fallbackUrl);
        const fallbackData = await fallbackRes.json();
        if (fallbackData.status === 'OK' && Array.isArray(fallbackData.predictions)) {
          predictionsCache.set(cacheKey, fallbackData.predictions);
          return fallbackData.predictions as GooglePlacePrediction[];
        }
      }

      return [];
    } catch (err) {
      console.error('[GooglePlaces] Network error fetching predictions:', err);
      return [];
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, fetchPromise);
  return fetchPromise;
}

/**
 * Fetches place details (geometry coordinates & address components) for a place_id
 */
export async function fetchPlaceDetails(placeId: string): Promise<GooglePlaceDetails | null> {
  if (!placeId) return null;

  const apiKey = ENV.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return null;

  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
      placeId
    )}&fields=place_id,formatted_address,name,geometry,address_components&key=${apiKey}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK' && data.result) {
      const res = data.result;
      let city = '';
      let state = '';
      let pincode = '';

      if (Array.isArray(res.address_components)) {
        for (const comp of res.address_components) {
          const types: string[] = comp.types || [];
          if (types.includes('locality') || types.includes('administrative_area_level_2')) {
            city = comp.long_name || comp.short_name;
          } else if (types.includes('administrative_area_level_1')) {
            state = comp.short_name || comp.long_name;
          } else if (types.includes('postal_code')) {
            pincode = comp.long_name || comp.short_name;
          }
        }
      }

      return {
        place_id: res.place_id || placeId,
        formatted_address: res.formatted_address || '',
        name: res.name || '',
        latitude: res.geometry?.location?.lat,
        longitude: res.geometry?.location?.lng,
        city: city || res.name,
        state,
        pincode,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export default {
  fetchPlacePredictions,
  fetchPlaceDetails,
};
