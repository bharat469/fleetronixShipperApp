import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { store, getActiveToken, getActiveRefreshToken } from '../store';
import { clearSession, updateTokens } from '../store/slices/authSlice';
import { authStorage } from '../services/authStorage';
import { ApiError } from './types/auth';
import ENV from '../config/env';

const BASE_URL = ENV.BASE_URL;


/**
 * Primary Axios client for application API requests.
 */
export const axiosClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

/**
 * Dedicated Axios client for executing token refresh requests.
 * Isolated from response interceptors to prevent infinite 401 retry loops.
 */
export const refreshClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

// State & Queue for handling concurrent 401 unauthorized requests cleanly
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else if (token) {
      promise.resolve(token);
    }
  });
  failedQueue = [];
};

/**
 * Request Interceptor:
 * Automatically attaches Authorization header from in-memory Redux store.
 * SECURITY: Never logs tokens or sensitive headers.
 */
axiosClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getActiveToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // If payload is FormData in React Native, ensure multipart/form-data content type
    if (config.data && typeof FormData !== 'undefined' && config.data instanceof FormData) {
      if (config.headers) {
        config.headers['Content-Type'] = 'multipart/form-data';
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response Interceptor:
 * Handles automatic 401 Token Refresh and normalizes HTTP/API errors.
 */
axiosClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<any>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const statusCode = error.response?.status;

    // Handle 401 Unauthorized for Token Refresh
    if (statusCode === 401 && originalRequest && !originalRequest._retry) {
      const requestUrl = originalRequest.url || '';

      // Do NOT attempt refresh if the failed request was the refresh endpoint itself
      if (requestUrl.includes('/auth/refresh')) {
        store.dispatch(clearSession());
        await authStorage.clearAuthSession();
        return Promise.reject(normalizeError(error));
      }

      // If a token refresh is ALREADY in progress, queue this request until completed
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (newToken: string) => {
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
              }
              resolve(axiosClient(originalRequest));
            },
            reject: (err: any) => {
              reject(err);
            },
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = getActiveRefreshToken();

      if (!refreshToken) {
        isRefreshing = false;
        processQueue(error, null);
        store.dispatch(clearSession());
        await authStorage.clearAuthSession();
        return Promise.reject(normalizeError(error));
      }

      try {
        // Execute Refresh Token API call using isolated refreshClient
        const refreshResponse = await refreshClient.post(
          '/auth/refresh',
          {},
          {
            headers: {
              Authorization: `Bearer ${refreshToken}`,
            },
          }
        );

        const resData = refreshResponse.data;
        const newAccessToken =
          resData?.access_token ||
          resData?.data?.access_token ||
          resData?.token ||
          resData?.data?.token;

        const newRefreshToken =
          resData?.refresh_token ||
          resData?.data?.refresh_token ||
          null;

        if (newAccessToken) {
          // Update Redux state with new tokens
          store.dispatch(
            updateTokens({
              token: newAccessToken,
              refreshToken: newRefreshToken || refreshToken,
            })
          );

          // Update persistent storage
          const storedSession = await authStorage.getAuthSession();
          if (storedSession) {
            await authStorage.saveAuthSession({
              ...storedSession,
              token: newAccessToken,
              refreshToken: newRefreshToken || storedSession.refreshToken || refreshToken,
            });
          }

          // Process queued 401 requests with new access token
          processQueue(null, newAccessToken);
          isRefreshing = false;

          // Retry the original request
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          }
          return axiosClient(originalRequest);
        } else {
          throw new Error('No access token returned from refresh API');
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        isRefreshing = false;

        // Clear user session & storage on refresh failure
        store.dispatch(clearSession());
        await authStorage.clearAuthSession();

        return Promise.reject(normalizeError(error));
      }
    }

    return Promise.reject(normalizeError(error));
  }
);

/**
 * Normalizes HTTP/API errors into a predictable ApiError structure.
 */
function normalizeError(error: AxiosError<any>): ApiError {
  let statusCode = error.response?.status;
  let message = 'An unexpected error occurred. Please try again.';

  if (error.response?.data?.message) {
    message = error.response.data.message;
  } else if (statusCode === 401) {
    message = 'Session expired. Please log in again.';
  } else if (statusCode === 403) {
    message = 'Access denied. You do not have permission to perform this action.';
  } else if (statusCode === 404) {
    message = 'Requested resource not found.';
  } else if (statusCode === 500) {
    message = 'Server error. Please try again later.';
  } else if (error.code === 'ECONNABORTED') {
    message = 'Request timed out. Please check your internet connection.';
  } else if (!error.response) {
    message = 'Network error. Please check your internet connection.';
  }

  return {
    message,
    statusCode,
  };
}

export default axiosClient;
