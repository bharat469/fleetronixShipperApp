import { useMutation } from '@tanstack/react-query';
import authApi from '../../api/authApi';
import { SignupPayload, SignupResponse, ApiError } from '../../api/types/auth';

export const useSignupMutation = () => {
  return useMutation<SignupResponse, ApiError, SignupPayload>({
    mutationFn: (payload: SignupPayload) => authApi.signup(payload),
  });
};

export default useSignupMutation;
