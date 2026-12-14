import { useQuery } from '@tanstack/react-query';
import driverEarningsApi from '../../services/loads/driverEarningsApi';
import { ApiError } from '../../api/types/auth';
import {
  DriverEarningsParams,
  DriverEarningsSummaryViewModel,
} from '../../types/loads/driverEarnings';
import { mapDriverEarningsResponse } from '../../services/loads/driverEarningsMapper';
import { useUserRole } from '../user/useUserRole';
import { useAppSelector } from '../../store';

export const DRIVER_EARNINGS_QUERY_KEY = 'driver-earnings';

/**
 * TanStack Query hook for fetching Driver Earnings.
 * Calls GET /api/loads/driver-earnings via existing Axios client.
 * Strictly gated for the TRANSPORTER persona only.
 */
export const useDriverEarnings = (params?: DriverEarningsParams) => {
  const role = useUserRole();
  const token = useAppSelector((state) => state.auth.token);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  // Strict persona gate: only transporters may call driver earnings
  const isTransporter = role === 'transporter';

  return useQuery<DriverEarningsSummaryViewModel, ApiError>({
    queryKey: [DRIVER_EARNINGS_QUERY_KEY, params],
    queryFn: async () => {
      const rawResponse = await driverEarningsApi.getDriverEarnings(params);
      return mapDriverEarningsResponse(rawResponse);
    },
    enabled: Boolean(isAuthenticated && token && isTransporter),
    staleTime: 1000 * 60 * 2, // 2 minutes
    retry: 1,
  });
};

export default useDriverEarnings;
