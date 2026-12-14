import { useQuery } from '@tanstack/react-query';
import shipmentsApi from '../../api/shipmentsApi';
import { ApiError } from '../../api/types/auth';
import { CompletedShipmentViewModel, CompletedShipmentsParams } from '../../api/types/shipments';
import { mapCompletedShipmentsResponse } from '../../services/completedShipmentsMapper';

export const COMPLETED_SHIPMENTS_QUERY_KEY = 'completed-shipments';

export interface UseCompletedShipmentsOptions {
  page?: number;
  per_page?: number;
  sort_order?: 'asc' | 'desc' | string;
  search?: string;
  from_date?: string;
  to_date?: string;
  enabled?: boolean;
}

/**
 * Dedicated TanStack Query hook for Completed Shipments.
 * - Endpoint: GET /api/shipments/completed?page=1&per_page=10&sort_order=desc
 * - Completely isolated from active shipments queries to prevent state collision.
 */
export const useCompletedShipmentsQuery = (options?: UseCompletedShipmentsOptions) => {
  const page = options?.page ?? 1;
  const perPage = options?.per_page ?? 10;
  const sortOrder = options?.sort_order ?? 'desc';
  const search = options?.search;
  const fromDate = options?.from_date;
  const toDate = options?.to_date;

  return useQuery<CompletedShipmentViewModel[], ApiError>({
    queryKey: [COMPLETED_SHIPMENTS_QUERY_KEY, { page, perPage, sortOrder, search, fromDate, toDate }],
    queryFn: async () => {
      const params: CompletedShipmentsParams = {
        page,
        per_page: perPage,
        sort_order: sortOrder,
      };

      if (search && search.trim().length > 0) {
        params.search = search.trim();
      }
      if (fromDate) {
        params.from_date = fromDate;
      }
      if (toDate) {
        params.to_date = toDate;
      }

      const rawResponse = await shipmentsApi.getCompletedShipments(params);
      return mapCompletedShipmentsResponse(rawResponse);
    },
    enabled: options?.enabled !== undefined ? options.enabled : true,
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });
};

export default useCompletedShipmentsQuery;
