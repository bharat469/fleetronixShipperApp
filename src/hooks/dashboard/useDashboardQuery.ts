import { useQuery } from '@tanstack/react-query';
import dashboardApi from '../../api/dashboardApi';
import { DashboardResponse } from '../../api/types/dashboard';
import { ApiError } from '../../api/types/auth';
import { useAppSelector } from '../../store';
import { useUserRole } from '../user/useUserRole';

export const DASHBOARD_QUERY_KEY = ['dashboard', 'all'];

export const useDashboardQuery = (dashboardType: string = 'all') => {
  const token = useAppSelector((state) => state.auth.token);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const role = useUserRole();

  const isTransporterOrOther = role !== 'shipper';

  return useQuery<DashboardResponse, ApiError>({
    queryKey: ['dashboard', dashboardType],
    queryFn: () => dashboardApi.getDashboard(dashboardType),
    enabled: Boolean(isAuthenticated && token && isTransporterOrOther),
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });
};

export default useDashboardQuery;

