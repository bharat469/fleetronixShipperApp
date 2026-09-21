import { useQuery } from '@tanstack/react-query';
import dashboardApi from '../../api/dashboardApi';
import { ApiError } from '../../api/types/auth';
import { mapShipperDashboardResponse, ShipperDashboardViewModel } from '../../services/shipperDashboardMapper';
import { useUserRole } from '../user/useUserRole';

export const SHIPPER_DASHBOARD_QUERY_KEY = ['shipper-dashboard'];

export const useShipperDashboardQuery = () => {
  const role = useUserRole();
  const isShipper = role === 'shipper';

  return useQuery<ShipperDashboardViewModel, ApiError>({
    queryKey: SHIPPER_DASHBOARD_QUERY_KEY,
    queryFn: async () => {
      const rawResponse = await dashboardApi.getShipperDashboard();
      return mapShipperDashboardResponse(rawResponse);
    },
    enabled: isShipper,
    staleTime: 1000 * 60 * 2, // 2 minutes
    retry: 1,
  });
};

export default useShipperDashboardQuery;
