import { useMutation, useQueryClient } from '@tanstack/react-query';
import shipmentsApi from '../../api/shipmentsApi';
import { PODActionParams, PODActionResponse } from '../../api/types/shipments';
import { POD_SHIPMENTS_QUERY_KEY } from './usePodShipmentsQuery';

export interface UsePODActionVariables {
  shipmentId: string;
  action: 'approve' | 'reject';
  remark?: string;
}

/**
 * TanStack Query Mutation hook for approving or rejecting a Proof of Delivery (POD).
 * Endpoint: POST /api/shipments/{shipmentId}/pod/action
 */
export const usePODActionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<PODActionResponse, Error, UsePODActionVariables>({
    mutationFn: ({ shipmentId, action, remark }) => {
      const payload: PODActionParams = {
        action,
        ...(remark && remark.trim().length > 0 ? { remark: remark.trim() } : {}),
      };
      return shipmentsApi.postPODAction(shipmentId, payload);
    },
    onSuccess: (_data, _variables) => {
      // Invalidate the POD shipments list query to immediately fetch fresh state
      queryClient.invalidateQueries({ queryKey: [POD_SHIPMENTS_QUERY_KEY] });
    },
  });
};

export default usePODActionMutation;
