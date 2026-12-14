import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import ratingsApi from '../../api/ratingsApi';
import {
  TransporterFeedbackPayload,
  TransporterFeedbackResponse,
} from '../../api/types/feedback';
import { ApiError } from '../../api/types/auth';

export const TRANSPORTER_FEEDBACK_QUERY_KEY = 'transporter-feedback';

/**
 * Hook to retrieve existing transporter feedback for a load.
 * Endpoint: GET /api/ratings/loads/{loadId}/transporter-feedback
 */
export const useTransporterFeedbackQuery = (loadId: string, enabled = true) => {
  return useQuery<TransporterFeedbackResponse, ApiError>({
    queryKey: [TRANSPORTER_FEEDBACK_QUERY_KEY, loadId],
    queryFn: () => ratingsApi.getTransporterFeedback(loadId),
    enabled: Boolean(enabled && loadId && loadId.trim().length > 0),
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });
};

/**
 * Hook to submit transporter feedback for a load.
 * Endpoint: POST /api/ratings/loads/{loadId}/transporter-feedback
 */
export const useSubmitTransporterFeedbackMutation = (loadId: string) => {
  const queryClient = useQueryClient();

  return useMutation<
    TransporterFeedbackResponse,
    Error,
    TransporterFeedbackPayload
  >({
    mutationFn: (payload: TransporterFeedbackPayload) =>
      ratingsApi.submitTransporterFeedback(loadId, payload),
    onSuccess: () => {
      // Invalidate the feedback query for this load
      queryClient.invalidateQueries({
        queryKey: [TRANSPORTER_FEEDBACK_QUERY_KEY, loadId],
      });
      // Invalidate completed shipments to reflect updated rating
      queryClient.invalidateQueries({ queryKey: ['completed-shipments'] });
    },
  });
};
