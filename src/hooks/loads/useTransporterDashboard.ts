import { useQuery } from '@tanstack/react-query';
import transporterDashboardApi from '../../services/loads/transporterDashboardApi';
import { ApiError } from '../../api/types/auth';
import {
  mapTransporterDashboardResponse,
} from '../../services/loads/transporterDashboardMapper';
import { TransporterDashboardViewModel } from '../../types/loads/transporterDashboard';
import { useUserRole } from '../user/useUserRole';
import { useAppSelector } from '../../store';

export const TRANSPORTER_DASHBOARD_QUERY_KEY = ['transporter-dashboard'] as const;

/**
 * Custom TanStack Query hook for fetching Transporter Dashboard data.
 * Calls GET /api/loads/dashboard/transporter via existing Axios client.
 * Strictly enabled only for the TRANSPORTER persona when authenticated.
 */
export const useTransporterDashboard = () => {
  const role = useUserRole();
  const token = useAppSelector((state) => state.auth.token);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  // Strict persona gate: never execute for shipper persona
  const isTransporter = role === 'transporter';

  return useQuery<TransporterDashboardViewModel, ApiError>({
    queryKey: TRANSPORTER_DASHBOARD_QUERY_KEY,
    queryFn: async () => {
      const rawResponse = await transporterDashboardApi.getTransporterDashboard();
      return mapTransporterDashboardResponse(rawResponse);
    },
    enabled: Boolean(isAuthenticated && token && isTransporter),
    staleTime: 1000 * 60 * 2, // 2 minutes
    retry: 1,
  });
};

export default useTransporterDashboard;
