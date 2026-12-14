import { useQuery } from '@tanstack/react-query';
import masterApi from '../../api/masterApi';
import { MasterServiceRadius } from '../../types/master';
import { ApiError } from '../../api/types/auth';

export const MASTER_SERVICE_RADIUS_QUERY_KEY = ['master', 'service-radius'];

export const useMasterServiceRadiusQuery = () => {
  return useQuery<MasterServiceRadius[], ApiError>({
    queryKey: MASTER_SERVICE_RADIUS_QUERY_KEY,
    queryFn: () => masterApi.getServiceRadius(),
    staleTime: 1000 * 60 * 30, // 30 minutes cache for static master data
    retry: 2,
  });
};

export default useMasterServiceRadiusQuery;
