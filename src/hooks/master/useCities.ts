import { useQuery } from '@tanstack/react-query';
import masterApi from '../../api/masterApi';
import { MasterCity } from '../../types/master';
import { ApiError } from '../../api/types/auth';

export const MASTER_CITIES_QUERY_KEY = ['masters', 'cities'];

export const useCities = () => {
  return useQuery<MasterCity[], ApiError>({
    queryKey: MASTER_CITIES_QUERY_KEY,
    queryFn: () => masterApi.getCities(),
    staleTime: 1000 * 60 * 30, // 30 minutes cache for static master data
    gcTime: 1000 * 60 * 60, // 1 hour memory cache
    retry: 2,
  });
};

export const useMasterCitiesQuery = useCities;

export default useCities;
