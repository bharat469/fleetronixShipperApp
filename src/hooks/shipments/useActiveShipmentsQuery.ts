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
  sort_order?: 'asc' | 'desc' | string;
  search?: string;
  from_date?: string;
  to_date?: string;
  enabled?: boolean;
}

/**
 * Optimized TanStack Query hook for Active Shipments.
 * - Supports page, per_page (default 10), sort_order ('desc'), and optional search filtering.
 * - Dynamically generates `to_date` as YYYY-MM-DD from the device's local clock at query/request time.
 * - Feeds query params through Axios so parameters are properly URL-encoded.
 * - Provides 2-minute stale time to optimize performance and prevent duplicate network hits.
 */
export const useActiveShipmentsQuery = (options?: UseActiveShipmentsOptions) => {
  const page = options?.page ?? 1;
  const perPage = options?.per_page ?? 10;
  const sortOrder = options?.sort_order ?? 'desc';
  const search = options?.search;
  const fromDate = options?.from_date;
  const toDate = options?.to_date;

  // Compute dynamic device local date for query key tracking if dates are provided
  const currentDateKey = toDate || getDeviceLocalDate();
  const role = useUserRole();
  const isTransporter = role === 'transporter';

  return useQuery<ActiveShipmentViewModel[], ApiError>({
    queryKey: [ACTIVE_SHIPMENTS_QUERY_KEY, { page, perPage, sortOrder, search, fromDate, currentDateKey, isTransporter }],
    queryFn: async () => {
      const params: ActiveShipmentsParams = {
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

      const rawResponse = await shipmentsApi.getActiveShipments(params);
      return mapActiveShipmentsResponse(rawResponse, { driverStartTimes: isTransporter });
    },
    enabled: options?.enabled !== undefined ? options.enabled : true,
    staleTime: 1000 * 60 * 2, // 2 minutes stale cache
    retry: 1,
  });
};


export default useActiveShipmentsQuery;
