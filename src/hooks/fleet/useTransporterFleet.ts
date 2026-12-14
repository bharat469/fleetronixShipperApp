import { useQuery } from '@tanstack/react-query';
import fleetApi from '../../api/fleetApi';
import { TransporterFleetItem } from '../../types/fleet';
import { ApiError } from '../../api/types/auth';
import { useUserRole } from '../user/useUserRole';
import { useAppSelector } from '../../store';

export const TRANSPORTER_FLEET_QUERY_KEY = ['transporter-fleet'];

/**
 * TanStack Query hook to fetch Transporter Fleet details.
 * Calls GET /api/transporter/fleet.
 * Gated strictly for transporter persona.
 */
export const useTransporterFleet = () => {
  const role = useUserRole();
  const token = useAppSelector((state) => state.auth.token);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const isTransporter = role === 'transporter';

  return useQuery<TransporterFleetItem[], ApiError>({
    queryKey: TRANSPORTER_FLEET_QUERY_KEY,
    queryFn: () => fleetApi.getTransporterFleet(),
    enabled: Boolean(isAuthenticated && token && isTransporter),
    staleTime: 1000 * 60 * 2, // 2 minutes
    retry: 1,
  });
};

export default useTransporterFleet;
