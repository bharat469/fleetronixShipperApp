import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import paymentsApi from '../../api/paymentsApi';
import {
  LoadIdListItem,
  InitiatePaymentPayload,
  UpdateDetentionChargePayload,
} from '../../api/types/payments';
import { PAYMENT_HISTORY_QUERY_KEY } from './usePaymentHistory';

/**
 * 1. Fetch available load ID list for the dropdown picker
 * Query Key: ['loads', 'loadIdList']
 * Endpoint: GET /api/loads/load_id_list
 */
export const useLoadIdList = () => {
  return useQuery<LoadIdListItem[], Error>({
    queryKey: ['loads', 'loadIdList'],
    queryFn: () => paymentsApi.getLoadIdList(),
    staleTime: 1000 * 60 * 5, // 5 minutes cache
    retry: 1,
  });
};

/**
 * 2. Fetch load details when a load is selected
 * Query Key: ['loads', 'details', loadId]
 * Endpoint: GET /api/loads/{load_id}
 */
export const useSelectedLoadDetails = (loadId?: string) => {
  return useQuery<any, Error>({
    queryKey: ['loads', 'details', loadId],
    queryFn: () => {
      if (!loadId) throw new Error('Load ID is required');
      return paymentsApi.getLoadDetails(loadId);
    },
    enabled: Boolean(loadId && loadId.trim().length > 0),
    staleTime: 1000 * 30, // 30 seconds
    retry: 1,
  });
};

/**
 * 3. Initiate / Record Payment for a load
 * Endpoint: POST /api/loads/{load_id}/initiate-payment
 */
export const useInitiatePaymentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      loadId,
      payload,
    }: {
      loadId: string;
      payload: InitiatePaymentPayload | FormData;
    }) => paymentsApi.initiatePayment(loadId, payload),
    onSuccess: async (_, variables) => {
      const loadId = variables.loadId;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['loads', 'details', loadId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['load', loadId],
        }),
        queryClient.invalidateQueries({
          queryKey: [PAYMENT_HISTORY_QUERY_KEY],
        }),
        queryClient.invalidateQueries({
          queryKey: ['payments'],
        }),
      ]);
    },
  });
};

/**
 * 4. Update Detention Charge for a load
 * Endpoint: POST /api/loads/update/detention/charge
 */
export const useUpdateDetentionChargeMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateDetentionChargePayload) =>
      paymentsApi.updateDetentionCharge(payload),
    onSuccess: async (_, variables) => {
      const loadId = variables.load_id;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['loads', 'details', loadId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['load', loadId],
        }),
        queryClient.invalidateQueries({
          queryKey: [PAYMENT_HISTORY_QUERY_KEY],
        }),
        queryClient.invalidateQueries({
          queryKey: ['payments'],
        }),
      ]);
    },
  });
};
