import { useState, useEffect } from 'react';
import ENV from '../config/env';
import { isCoordinateOrGarbageLocation } from './activeShipmentsMapper';

// In-memory cache to prevent duplicate Google Geocoding API hits
const geocodeCache = new Map<string, string>();
const inFlightRequests = new Map<string, Promise<string | null>>();

/**
 * Extracts a clean, concise location name (sublocality, locality, city, state) from Google Geocoding results
 */
function extractFormattedLocationName(results: any[]): string | null {
  if (!Array.isArray(results) || results.length === 0) return null;

  // 1. Check for locality / sublocality / administrative area from address components of the first few results
  for (const item of results.slice(0, 3)) {
    const components = item.address_components;
    if (Array.isArray(components)) {
      let sublocality = '';
      let locality = '';
      let city = '';
      let state = '';

      for (const comp of components) {
        const types: string[] = comp.types || [];
        if (types.includes('sublocality') || types.includes('sublocality_level_1')) {
          sublocality = comp.long_name || comp.short_name;
        } else if (types.includes('locality')) {
          locality = comp.long_name || comp.short_name;
        } else if (types.includes('administrative_area_level_2')) {
          city = comp.long_name || comp.short_name;
        } else if (types.includes('administrative_area_level_1')) {
          state = comp.short_name || comp.long_name;
        }
      }

      const primary = sublocality || locality || city;
      const secondary = (locality && locality !== primary ? locality : city) || state;

      if (primary && secondary && primary !== secondary) {
        return `${primary}, ${secondary}`;
      } else if (primary) {
        return primary;
      }
    }
  }

  // 2. Fall back to the shortest readable formatted_address from top results
  for (const item of results) {
    if (item.formatted_address && typeof item.formatted_address === 'string') {
      const parts = item.formatted_address.split(',').map((p: string) => p.trim());
      // Return 2 most meaningful parts (e.g. "Andheri East, Mumbai")
      if (parts.length >= 2) {
        return `${parts[0]}, ${parts[1]}`;
      }
      return item.formatted_address;
    }
  }

  return null;
}

/**
 * Reverse geocodes latitude & longitude coordinates to a human-readable location name
 */
export async function reverseGeocode(
  latitude?: number | null,
  longitude?: number | null
): Promise<string | null> {
  if (
    latitude == null ||
    longitude == null ||
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    isNaN(latitude) ||
    isNaN(longitude)
  ) {
    return null;
  }

  const cacheKey = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;

  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey)!;
  }

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey)!;
  }

  const apiKey = ENV.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return null;
  }

  const fetchPromise = (async () => {
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.status === 'OK' && Array.isArray(data.results) && data.results.length > 0) {
        const formatted = extractFormattedLocationName(data.results);
        if (formatted) {
          geocodeCache.set(cacheKey, formatted);
          return formatted;
        }
      }
      return null;
    } catch (_err) {
      return null;
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, fetchPromise);
  return fetchPromise;
}

/**
 * React hook to resolve coordinate reverse geocoding with caching and abort cleanup
 */
export function useReverseGeocode(
  latitude?: number | null,
  longitude?: number | null,
  fallbackText?: string,
  enabled: boolean = true
): string {
  const cacheKey =
    latitude != null && longitude != null
      ? `${latitude.toFixed(4)},${longitude.toFixed(4)}`
      : '';

  const initialCached = cacheKey && geocodeCache.has(cacheKey) ? geocodeCache.get(cacheKey) : null;
  const initialDisplay = initialCached || (fallbackText && !isCoordinateOrGarbageLocation(fallbackText) ? fallbackText : '');

  const [locationName, setLocationName] = useState<string>(initialDisplay);

  useEffect(() => {
    if (!enabled || latitude == null || longitude == null) {
      if (fallbackText && !isCoordinateOrGarbageLocation(fallbackText)) {
        setLocationName(fallbackText);
      }
      return;
    }

    const key = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
    if (geocodeCache.has(key)) {
      setLocationName(geocodeCache.get(key)!);
      return;
    }

    let isMounted = true;
    reverseGeocode(latitude, longitude).then((res) => {
      if (isMounted && res) {
        setLocationName(res);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [latitude, longitude, enabled, fallbackText]);

  return locationName || fallbackText || '';
}

export default reverseGeocode;
