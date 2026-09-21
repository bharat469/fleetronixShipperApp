import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AuthUserData, AuthSession } from '../../api/types/auth';

export interface AuthState {
  isAuthenticated: boolean;
  isInitializing: boolean;
  user: AuthUserData | null;
  token: string | null;
  refreshToken: string | null;
}

const initialState: AuthState = {
  isAuthenticated: false,
  isInitializing: true,
  user: null,
  token: null,
  refreshToken: null,
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSession: (state, action: PayloadAction<AuthSession>) => {
      state.token = action.payload.token;
      state.refreshToken = action.payload.refreshToken || null;
      state.user = action.payload.user;
      state.isAuthenticated = true;
      state.isInitializing = false;
    },
    clearSession: (state) => {
      state.token = null;
      state.refreshToken = null;
      state.user = null;
      state.isAuthenticated = false;
      state.isInitializing = false;
    },
    updateTokens: (
      state,
      action: PayloadAction<{ token: string; refreshToken?: string | null }>
    ) => {
      state.token = action.payload.token;
      if (action.payload.refreshToken) {
        state.refreshToken = action.payload.refreshToken;
      }
    },
    updateUser: (state, action: PayloadAction<Partial<AuthUserData>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      } else {
        state.user = action.payload as AuthUserData;
      }
    },
    setInitializing: (state, action: PayloadAction<boolean>) => {
      state.isInitializing = action.payload;
    },
  },
});

export const { setSession, clearSession, updateTokens, updateUser, setInitializing } = authSlice.actions;

export default authSlice.reducer;
