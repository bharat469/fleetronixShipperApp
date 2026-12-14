import { useMutation, useQueryClient } from '@tanstack/react-query';
import loadsApi from '../../api/loadsApi';
import { CreateLoadPayload, CreateLoadResponse } from '../../types/loads/createLoad';
import { ApiError } from '../../api/types/auth';
import { BROWSE_LOADS_QUERY_KEY } from './useLoadsQueries';

export const SHIPPER_DASHBOARD_QUERY_KEY = ['shipper-dashboard'];

/**
 * TanStack Query Mutation hook to create a public load.
 * Calls POST /api/loads/ with the load details.
 *
 * Responsibilities:
 * - Submits create-load payload to backend via loadsApi.createLoad
 * - Exposes mutate, mutateAsync, isPending, error, etc.
 * - Automatically invalidates relevant load queries and dashboard stats on success.
 */
export const useCreateLoad = () => {
  const queryClient = useQueryClient();

  return useMutation<CreateLoadResponse, ApiError, CreateLoadPayload>({
    mutationFn: (payload: CreateLoadPayload) => loadsApi.createLoad(payload),
    onSuccess: () => {
      // Invalidate all browse loads queries
      queryClient.invalidateQueries({ queryKey: [BROWSE_LOADS_QUERY_KEY] });
      // Invalidate shipper dashboard queries
      queryClient.invalidateQueries({ queryKey: SHIPPER_DASHBOARD_QUERY_KEY });
    },
  });
};

export default useCreateLoad;
