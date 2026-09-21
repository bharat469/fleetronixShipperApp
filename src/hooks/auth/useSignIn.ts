import { useMutation, useQueryClient } from '@tanstack/react-query';
import authApi from '../../api/authApi';
import { SignInRequest, SignInResponse, ApiError, AuthSession } from '../../api/types/auth';
import { authStorage } from '../../services/authStorage';
import { useAppDispatch } from '../../store';
import { setSession } from '../../store/slices/authSlice';

export const useSignIn = () => {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation<SignInResponse, ApiError, SignInRequest>({
    mutationFn: (payload: SignInRequest) => authApi.signIn(payload),
    onSuccess: async (data: SignInResponse) => {
      if (data && data.access_token && data.data) {
        const session: AuthSession = {
          token: data.access_token,
          refreshToken: data.refresh_token,
          user: data.data,
        };

        // 1. Persist session to AsyncStorage
        await authStorage.saveAuthSession(session);

        // 2. Dispatch Redux action ONCE
        dispatch(setSession(session));

        // 3. Clear any stale query caches if needed
        queryClient.invalidateQueries();
      }
    },
  });
};

export default useSignIn;
