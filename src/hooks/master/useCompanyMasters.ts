import { useQuery } from '@tanstack/react-query';
import masterApi from '../../api/masterApi';
import { MasterNamedItem, MasterState, MasterFleetSize } from '../../types/master';
import { ApiError } from '../../api/types/auth';

const MASTER_CACHE = {
  staleTime: 1000 * 60 * 30, // 30 minutes cache for static master data
  gcTime: 1000 * 60 * 60,
  retry: 2,
};

export const useIndustryTypes = () =>
  useQuery<MasterNamedItem[], ApiError>({
    queryKey: ['masters', 'industryTypes'],
    queryFn: () => masterApi.getIndustryTypes(),
    ...MASTER_CACHE,
  });

export const useBusinessTypes = () =>
  useQuery<MasterNamedItem[], ApiError>({
    queryKey: ['masters', 'businessTypes'],
    queryFn: () => masterApi.getBusinessTypes(),
    ...MASTER_CACHE,
  });

export const useStates = () =>
  useQuery<MasterState[], ApiError>({
    queryKey: ['masters', 'states'],
    queryFn: () => masterApi.getStates(),
    ...MASTER_CACHE,
  });

export const useFleetSizes = () =>
  useQuery<MasterFleetSize[], ApiError>({
    queryKey: ['masters', 'fleetSizes'],
    queryFn: () => masterApi.getFleetSizes(),
    ...MASTER_CACHE,
  });

export const useNatureOfMaterials = () =>
  useQuery<MasterNamedItem[], ApiError>({
    queryKey: ['masters', 'natureOfMaterials'],
    queryFn: () => masterApi.getNatureOfMaterials(),
    ...MASTER_CACHE,
  });
