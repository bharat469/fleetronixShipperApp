import { useQuery } from '@tanstack/react-query';
import shipmentsApi from '../../api/shipmentsApi';
import { ApiError } from '../../api/types/auth';
import { ActiveShipmentsParams, ActiveShipmentViewModel } from '../../api/types/shipments';
import { mapActiveShipmentsResponse } from '../../services/activeShipmentsMapper';
import { getDeviceLocalDate } from '../../helpers/dateUtils';
import { useUserRole } from '../user/useUserRole';

export const ACTIVE_SHIPMENTS_QUERY_KEY = 'active-shipments';

export interface UseActiveShipmentsOptions {
  page?: number;
  per_page?: number;
  from_date?: string;
  to_date?: string;
  enabled?: boolean;
}

/**
 * Optimized TanStack Query hook for Active Shipments.
 * - Dynamically generates `to_date` as YYYY-MM-DD from the device's local clock at query/request time.
 * - Feeds query params through Axios so parameters are properly URL-encoded.
 * - Provides 2-minute stale time to optimize performance and prevent duplicate network hits.
 */
export const useActiveShipmentsQuery = (options?: UseActiveShipmentsOptions) => {
  const role = useUserRole();
  const isShipper = role === 'shipper';

  const page = options?.page ?? 1;
  const perPage = options?.per_page ?? 5;
  const fromDate = options?.from_date || '2026-08-31';

  // Compute dynamic device local date for query key tracking
  const currentDateKey = options?.to_date || getDeviceLocalDate();

  return useQuery<ActiveShipmentViewModel[], ApiError>({
    queryKey: [ACTIVE_SHIPMENTS_QUERY_KEY, { page, perPage, fromDate, currentDateKey }],
    queryFn: async () => {
      // Re-evaluate current local device date when queryFn actually executes
      const requestToDate = options?.to_date || getDeviceLocalDate();

      const params: ActiveShipmentsParams = {
        page,
        per_page: perPage,
        from_date: fromDate,
        to_date: requestToDate,
      };

      const rawResponse = await shipmentsApi.getActiveShipments(params);
      return mapActiveShipmentsResponse(rawResponse);
    },
    enabled: options?.enabled !== undefined ? options.enabled : isShipper,
    staleTime: 1000 * 60 * 2, // 2 minutes stale cache
    retry: 1,
  });
};

export default useActiveShipmentsQuery;
