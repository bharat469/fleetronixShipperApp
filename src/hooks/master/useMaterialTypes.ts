import { useQuery } from '@tanstack/react-query';
import masterApi from '../../api/masterApi';
import { MasterMaterialType } from '../../types/master';
import { ApiError } from '../../api/types/auth';

export const MASTER_MATERIAL_TYPES_QUERY_KEY = ['masters', 'materialTypes'];

export const useMaterialTypes = () => {
  return useQuery<MasterMaterialType[], ApiError>({
    queryKey: MASTER_MATERIAL_TYPES_QUERY_KEY,
    queryFn: () => masterApi.getMaterialTypes(),
    staleTime: 1000 * 60 * 30, // 30 minutes cache for static master data
    gcTime: 1000 * 60 * 60, // 1 hour memory cache
    retry: 2,
  });
};

export const useMasterMaterialTypesQuery = useMaterialTypes;

export default useMaterialTypes;
