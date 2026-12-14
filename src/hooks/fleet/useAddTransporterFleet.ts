import { useMutation, useQueryClient } from '@tanstack/react-query';
import fleetApi from '../../api/fleetApi';
import { AddFleetPayload, TransporterFleetResponse } from '../../types/fleet';
import { ApiError } from '../../api/types/auth';
import { TRANSPORTER_FLEET_QUERY_KEY } from './useTransporterFleet';
import { USER_PROFILE_QUERY_KEY } from '../user/useUserProfileQuery';

/**
 * TanStack Query Mutation hook to add new vehicles to transporter fleet.
 * Calls POST /api/transporter/fleet.
 * Invalidates fleet query and user profile query on success.
 */
export const useAddTransporterFleet = () => {
  const queryClient = useQueryClient();

  return useMutation<TransporterFleetResponse, ApiError, AddFleetPayload>({
    mutationFn: (payload: AddFleetPayload) => fleetApi.addTransporterFleet(payload),
    onSuccess: () => {
      // Invalidate both fleet and profile queries so everything is updated seamlessly
      queryClient.invalidateQueries({ queryKey: TRANSPORTER_FLEET_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: USER_PROFILE_QUERY_KEY });
    },
  });
};

export default useAddTransporterFleet;
