import { useMutation, useQueryClient } from '@tanstack/react-query';
import userApi from '../../api/userApi';
import { UpdateUserProfilePayload, UserProfileResponse } from '../../api/types/user';
import { ApiError } from '../../api/types/auth';
import { USER_PROFILE_QUERY_KEY } from './useUserProfileQuery';

export const useUpdateUserProfileMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<UserProfileResponse, ApiError, UpdateUserProfilePayload>({
    mutationFn: (payload: UpdateUserProfilePayload) => userApi.updateUserProfile(payload),
    onSuccess: () => {
      // Invalidate cache so server state updates automatically
      queryClient.invalidateQueries({ queryKey: USER_PROFILE_QUERY_KEY });
    },
  });
};

export default useUpdateUserProfileMutation;
