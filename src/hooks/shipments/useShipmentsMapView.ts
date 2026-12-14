import { useQuery } from '@tanstack/react-query';
import { getShipmentsMapView } from '../../api/shipmentsApi';
import { ApiError } from '../../api/types/auth';
import { ActiveShipmentViewModel } from '../../api/types/shipments';
import { mapActiveShipmentsResponse } from '../../services/activeShipmentsMapper';

export const SHIPMENTS_MAP_VIEW_QUERY_KEY = 'shipments-map-view';

export interface UseShipmentsMapViewOptions {
  page?: number;
  per_page?: number;
  enabled?: boolean;
}

/**
 * Reusable TanStack Query hook for Shipments Map View API.
 * Endpoint: GET /api/shipments/map-view?page=1&per_page=10
 * Strictly uses page and per_page (no sort_order).
 */
export const useShipmentsMapView = (
  page: number = 1,
  perPage: number = 10,
  options?: { enabled?: boolean }
) => {
  return useQuery<ActiveShipmentViewModel[], ApiError>({
    queryKey: ['shipments', 'map-view', page, perPage],
    queryFn: async () => {
      const rawResponse = await getShipmentsMapView(page, perPage);
      return mapActiveShipmentsResponse(rawResponse);
    },
    enabled: options?.enabled !== undefined ? options.enabled : true,
    staleTime: 1000 * 60 * 2, // 2 minutes
    retry: 1,
  });
};

export default useShipmentsMapView;
