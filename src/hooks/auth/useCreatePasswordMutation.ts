import { useMutation } from '@tanstack/react-query';
import authApi from '../../api/authApi';
import { CreatePasswordPayload, CreatePasswordResponse, ApiError } from '../../api/types/auth';

export const useCreatePasswordMutation = () => {
  return useMutation<CreatePasswordResponse, ApiError, CreatePasswordPayload>({
    mutationFn: (payload: CreatePasswordPayload) => authApi.createPassword(payload),
  });
};

export default useCreatePasswordMutation;
