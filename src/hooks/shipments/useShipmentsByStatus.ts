import { useQuery } from '@tanstack/react-query';
import shipmentsApi from '../../api/shipmentsApi';
import { ApiError } from '../../api/types/auth';
import {
  ActiveShipmentViewModel,
  CompletedShipmentViewModel,
  ActiveShipmentsParams,
} from '../../api/types/shipments';
import { mapActiveShipmentsResponse } from '../../services/activeShipmentsMapper';
import { mapCompletedShipmentsResponse } from '../../services/completedShipmentsMapper';

export type ShipmentTabStatus = 'active' | 'completed' | 'pod' | 'map_view';

export const SHIPMENT_ENDPOINTS = {
  active: '/shipments/active',
  completed: '/shipments/completed',
  pod: '/shipments/pod',
  map_view: '/shipments/map-view',
} as const;

export interface UseShipmentsByStatusOptions {
  status: ShipmentTabStatus;
  page?: number;
  perPage?: number;
  sortOrder?: 'asc' | 'desc' | string;
  search?: string;
  fromDate?: string;
  toDate?: string;
  enabled?: boolean;
}

export const useShipmentsByStatus = (options: UseShipmentsByStatusOptions) => {
  const {
    status,
    page = 1,
    perPage = 10,
    sortOrder = 'desc',
    search,
    fromDate,
    toDate,
    enabled = true,
  } = options;

  return useQuery<(ActiveShipmentViewModel | CompletedShipmentViewModel)[], ApiError>({
    queryKey: ['shipments', status, { page, perPage, sortOrder, search, fromDate, toDate }],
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

      if (status === 'active') {
        const raw = await shipmentsApi.getActiveShipments(params);
        return mapActiveShipmentsResponse(raw);
      }

      if (status === 'completed') {
        const raw = await shipmentsApi.getCompletedShipments(params);
        return mapCompletedShipmentsResponse(raw);
      }

      if (status === 'pod') {
        const raw = await shipmentsApi.getPODShipments(params);
        return mapCompletedShipmentsResponse(raw);
      }

      if (status === 'map_view') {
        const raw = await shipmentsApi.getShipmentsMapView(page, perPage);
        return mapActiveShipmentsResponse(raw);
      }

      return [];
    },
    enabled,
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });
};

export default useShipmentsByStatus;
