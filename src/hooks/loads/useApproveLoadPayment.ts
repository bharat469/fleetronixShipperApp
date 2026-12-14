import { useMutation, useQueryClient } from '@tanstack/react-query';
import loadsApi from '../../api/loadsApi';
import { ApiError } from '../../api/types/auth';

/**
 * TanStack Query Mutation for the transporter's Approve on an accepted quote (Loads Requested)
 * POST /api/loads/{load_id}/approve-payment
 */
export const useApproveLoadPayment = () => {
  const queryClient = useQueryClient();
  return useMutation<any, ApiError, string>({
    mutationFn: (loadId) => loadsApi.approvePayment(loadId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['loads'] }),
  });
};

export default useApproveLoadPayment;
