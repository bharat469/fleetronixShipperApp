export interface SignInRequest {
  email: string;
  password?: string;
  mobile?: string;
  is_admin?: boolean;
}

export interface AuthUserData {
  email: string;
  first_name: string;
  is_first_login: boolean;
  last_login: string;
  role: string;
  user_id: string;
}

export interface SignInResponse {
  access_token: string;
  refresh_token: string;
  data: AuthUserData;
  document_status?: string;
  message: string;
  success: boolean;
}

export interface AuthSession {
  token: string;
  refreshToken?: string;
  user: AuthUserData;
}

export interface ApiError {
  message: string;
  statusCode?: number;
  status?: number;
  response?: any;
}

export interface SignupPayload {
  first_name: string;
  last_name: string;
  email: string;
  mobile: string;
  otp: string;
  company_name: string;
  pan: string;
  role: string;
}

export interface SignupResponse {
  success?: boolean;
  message?: string;
  data?: any;
}

export interface SendOtpPayload {
  mobile: string;
  email: string;
  purpose: string;
}

export interface SendOtpResponse {
  success?: boolean;
  message?: string;
  data?: any;
}

export interface CreatePasswordPayload {
  email: string;
  password: string;
  confirm_password: string;
  opted_assured: boolean;
}

export interface CreatePasswordResponse {
  success?: boolean;
  message?: string;
  data?: any;
}
