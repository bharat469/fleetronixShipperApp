import { useQuery } from '@tanstack/react-query';
import masterApi from '../../api/masterApi';
import { MasterVehicleType } from '../../types/master';
import { ApiError } from '../../api/types/auth';

export const MASTER_VEHICLE_TYPES_QUERY_KEY = ['master', 'vehicle-types'];

export const useMasterVehicleTypesQuery = () => {
  return useQuery<MasterVehicleType[], ApiError>({
    queryKey: MASTER_VEHICLE_TYPES_QUERY_KEY,
    queryFn: () => masterApi.getVehicleTypes(),
    staleTime: 1000 * 60 * 30, // 30 minutes cache for static master data
    retry: 2,
  });
};

export default useMasterVehicleTypesQuery;
