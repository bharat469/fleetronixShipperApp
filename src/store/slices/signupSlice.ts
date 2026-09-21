import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface SignupState {
  first_name: string;
  last_name: string;
  email: string;
  mobile: string;
  otp: string;
  company_name: string;
  pan: string;
  role: string;
  isOtpVerified: boolean;
  opted_assured: boolean;
}

const initialState: SignupState = {
  first_name: '',
  last_name: '',
  email: '',
  mobile: '',
  otp: '',
  company_name: '',
  pan: '',
  role: 'transporter',
  isOtpVerified: false,
  opted_assured: false,
};

export const signupSlice = createSlice({
  name: 'signup',
  initialState,
  reducers: {
    updateSignupData: (state, action: PayloadAction<Partial<SignupState>>) => {
      const isMobileChanged =
        action.payload.mobile !== undefined && action.payload.mobile !== state.mobile;
      const isEmailChanged =
        action.payload.email !== undefined && action.payload.email !== state.email;

      // Reset OTP verification if contact details change
      let isOtpVerified = state.isOtpVerified;
      if (isMobileChanged || isEmailChanged) {
        isOtpVerified = false;
      }

      return { ...state, ...action.payload, isOtpVerified };
    },
    setOtp: (state, action: PayloadAction<string>) => {
      state.otp = action.payload;
    },
    setOtpVerified: (state, action: PayloadAction<boolean>) => {
      state.isOtpVerified = action.payload;
    },
    setOptedAssured: (state, action: PayloadAction<boolean>) => {
      state.opted_assured = action.payload;
    },
    clearSignupData: () => {
      return initialState;
    },
  },
});

export const { updateSignupData, setOtp, setOtpVerified, setOptedAssured, clearSignupData } =
  signupSlice.actions;

export default signupSlice.reducer;
