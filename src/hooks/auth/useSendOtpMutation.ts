import { useMutation } from '@tanstack/react-query';
import authApi from '../../api/authApi';
import { SendOtpPayload, SendOtpResponse, ApiError } from '../../api/types/auth';

export const useSendOtpMutation = () => {
  return useMutation<SendOtpResponse, ApiError, SendOtpPayload>({
    mutationFn: (payload: SendOtpPayload) => authApi.sendOtp(payload),
  });
};

export default useSendOtpMutation;
