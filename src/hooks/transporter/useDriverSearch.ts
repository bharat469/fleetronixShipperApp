import { useQuery } from '@tanstack/react-query';
import driverSearchApi, { DriverSearchPaginationResult } from '../../api/driverSearchApi';
import { DriverSearchParams } from '../../types/driverSearch';
import { ApiError } from '../../api/types/auth';
import { UserRole } from '../../types/role';
import { useUserRole } from '../user/useUserRole';

export const getDriverSearchQueryKey = (
  params?: DriverSearchParams | null,
  persona: UserRole = 'shipper'
) => [
  persona,
  'driverSearch',
  {
    originId: params?.origin_id || params?.source_city_id || '',
    destinationId: params?.destination_id || params?.destination_city_id || '',
    fromDate: params?.from_date || params?.source_datetime_from || '',
    toDate: params?.to_date || params?.source_datetime_to || '',
    vehicleTypeId: params?.vehicle_type_id || '',
    vehicleType: params?.vehicle_type || '',
    typeOfMaterial: params?.type_of_material || '',
    natureOfMaterial: params?.nature_of_material || '',
    maxPayload: params?.max_payload || '',
    loadUnit: params?.load_unit || '',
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

export interface UseDriverSearchOptions {
  enabled?: boolean;
  persona?: UserRole;
}

export const useDriverSearch = (
  params?: DriverSearchParams | null,
  options?: UseDriverSearchOptions
) => {
  const currentRole = useUserRole();
  const persona = options?.persona || currentRole || 'shipper';
  const isEnabled = Boolean(params && options?.enabled !== false);

  return useQuery<DriverSearchPaginationResult, ApiError>({
    queryKey: getDriverSearchQueryKey(params, persona),
    queryFn: () => {
      if (!params) {
        return Promise.resolve({ items: [], total: 0, page: 1, per_page: 20, pages: 1 });
      }
      if (persona === 'shipper') {
        return driverSearchApi.searchTransporters(params);
      }
      return driverSearchApi.searchDrivers(params);
    },
    enabled: isEnabled,
    staleTime: 1000 * 60 * 2, // 2 minutes fresh cache
    gcTime: 1000 * 60 * 10,
    placeholderData: (previousData) => previousData,
    retry: 1,
  });
};

export default useDriverSearch;
