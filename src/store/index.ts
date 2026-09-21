import { configureStore } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
import authReducer from './slices/authSlice';
import signupReducer from './slices/signupSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    signup: signupReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

/**
 * In-memory getter to retrieve the active token for Axios interceptor
 * without triggering AsyncStorage reads on every API call.
 */
export const getActiveToken = (): string | null => {
  return store.getState().auth.token;
};

/**
 * In-memory getter to retrieve the active refresh token for token refresh logic.
 */
export const getActiveRefreshToken = (): string | null => {
  return store.getState().auth.refreshToken;
};
