import { useMutation } from '@tanstack/react-query';
import loadsApi from '../../api/loadsApi';
import { QuoteRequestPayload } from '../../types/driverSearch';
import { ApiError } from '../../api/types/auth';

/**
 * TanStack Query Mutation for a shipper's direct quote request to transporters
 * POST /api/loads/quote-requests
 */
export const useCreateQuoteRequest = () =>
  useMutation<any, ApiError, QuoteRequestPayload>({
    mutationFn: (payload) => loadsApi.createQuoteRequest(payload),
  });

export default useCreateQuoteRequest;
