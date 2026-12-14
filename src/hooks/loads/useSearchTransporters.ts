import { useQuery } from '@tanstack/react-query';
import driverSearchApi, { DriverSearchPaginationResult } from '../../api/driverSearchApi';
import { DriverSearchParams } from '../../types/driverSearch';
import { ApiError } from '../../api/types/auth';

export const SEARCH_TRANSPORTERS_QUERY_KEY_ROOT = 'searchTransporters';

export const getSearchTransportersQueryKey = (params?: DriverSearchParams | null) => [
  SEARCH_TRANSPORTERS_QUERY_KEY_ROOT,
  {
    sourceCityId: params?.source_city_id || params?.origin_id || '',
    destinationCityId: params?.destination_city_id || params?.destination_id || '',
    typeOfMaterial: params?.type_of_material || '',
    natureOfMaterial: params?.nature_of_material || '',
    sourceDatetimeFrom: params?.source_datetime_from || params?.from_date || '',
    maxPayload: params?.max_payload !== undefined ? String(params.max_payload) : '',
    loadUnit: params?.load_unit !== undefined ? String(params.load_unit) : '',
    vehicleType: params?.vehicle_type || '',
    sourceCity: params?.source_city || '',
    destinationCity: params?.destination_city || '',
    sourceAddress: params?.source_address || '',
    destinationAddress: params?.destination_address || '',
    page: params?.page || 1,
    perPage: params?.per_page || 20,
    sortBy: params?.sort_by || 'created_at',
    sortOrder: params?.sort_order || 'desc',
  },
];

export interface UseSearchTransportersOptions {
  enabled?: boolean;
}

/**
 * Custom TanStack Query Hook to search transporters for Shipper persona.
 * Fetches GET /api/loads/search-transporters with query-driven caching.
 */
export const useSearchTransporters = (
  params?: DriverSearchParams | null,
  options?: UseSearchTransportersOptions
) => {
  const isEnabled = Boolean(params && options?.enabled !== false);

  return useQuery<DriverSearchPaginationResult, ApiError>({
    queryKey: getSearchTransportersQueryKey(params),
    queryFn: () => {
      if (!params) {
        return Promise.resolve({ items: [], total: 0, page: 1, per_page: 20, pages: 1 });
      }
      console.log('[useSearchTransporters] Fetching GET /api/loads/search-transporters with params:', params);
      return driverSearchApi.searchTransporters(params);
    },
    enabled: isEnabled,
    staleTime: 0, // Always hit network on new query or refetch
    retry: 1,
  });
};

export default useSearchTransporters;
