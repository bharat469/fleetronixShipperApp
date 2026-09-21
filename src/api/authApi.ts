import axiosClient from './axiosClient';
import {
  SignInRequest,
  SignInResponse,
  SignupPayload,
  SignupResponse,
  SendOtpPayload,
  SendOtpResponse,
  CreatePasswordPayload,
  CreatePasswordResponse,
} from './types/auth';

export const authApi = {
  /**
   * Send Sign In HTTP request to /auth/signin endpoint.
   * Pure HTTP communication logic.
   */
  async signIn(payload: SignInRequest): Promise<SignInResponse> {
    const response = await axiosClient.post<SignInResponse>('/auth/signin', payload);
    return response.data;
  },

  /**
   * Send Sign Up HTTP request to /auth/signup endpoint.
   */
  async signup(payload: SignupPayload): Promise<SignupResponse> {
    const response = await axiosClient.post<SignupResponse>('/auth/signup', payload);
    return response.data;
  },

  /**
   * Send OTP HTTP request to /auth/send-otp endpoint.
   */
  async sendOtp(payload: SendOtpPayload): Promise<SendOtpResponse> {
    const response = await axiosClient.post<SendOtpResponse>('/auth/send-otp', payload);
    return response.data;
  },

  /**
   * Create Password HTTP request to /auth/create-password endpoint.
   */
  async createPassword(payload: CreatePasswordPayload): Promise<CreatePasswordResponse> {
    const response = await axiosClient.post<CreatePasswordResponse>('/auth/create-password', payload);
    return response.data;
  },
};

export default authApi;
