import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import independentApi from '../../api/independentApi';
import { CreateIndependentTripPayload, IndependentShipper } from '../../types/independentTrip';
import { ApiError } from '../../api/types/auth';

/** Query keys for the Independent Trip screen */
export const independentTripKeys = {
  all: ['independent'] as const,
  shippers: (search: string) => [...independentTripKeys.all, 'shippers', search] as const,
};

export const SHIPPER_SEARCH_MIN_CHARS = 2;

/** Shipper search, keyed by the (already debounced) text; runs from 2 characters */
export const useIndependentShippers = (search: string) => {
  const term = search.trim();
  return useQuery<IndependentShipper[], ApiError>({
    queryKey: independentTripKeys.shippers(term),
    queryFn: () => independentApi.searchShippers(term),
    enabled: term.length >= SHIPPER_SEARCH_MIN_CHARS,
    staleTime: 1000 * 30,
  });
};

/** POST /api/independent/trips */
export const useCreateIndependentTrip = () => {
  const queryClient = useQueryClient();
  return useMutation<any, ApiError, CreateIndependentTripPayload>({
    mutationFn: (payload) => independentApi.createTrip(payload),
    onSuccess: () => {
      // New load lands in Accepted loads; a new shipper joins the dropdown
      queryClient.invalidateQueries({ queryKey: ['loads'] });
      queryClient.invalidateQueries({ queryKey: independentTripKeys.all });
    },
  });
};
