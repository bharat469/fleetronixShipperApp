import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { store, getActiveToken, getActiveRefreshToken } from '../store';
import { clearSession, updateTokens, updateUser } from '../store/slices/authSlice';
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
 * Checks if request data is FormData across React Native and Web environments.
 */
const isFormData = (data: any): boolean => {
  if (!data) return false;
  if (typeof FormData !== 'undefined' && data instanceof FormData) return true;
  if (
    typeof data === 'object' &&
    (Array.isArray(data._parts) ||
      data._parts !== undefined ||
      data.constructor?.name === 'FormData' ||
      (typeof data.toString === 'function' && data.toString() === '[object FormData]'))
  ) {
    return true;
  }
  return false;
};

/**
 * Request Interceptor:
 * Automatically attaches Authorization header from in-memory Redux store.
 * For multipart FormData, strips explicit Content-Type to allow runtime to add boundary parameter.
 * SECURITY: Never logs tokens or sensitive headers.
 */
axiosClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    let token = getActiveToken();

    // Fallback: If in-memory token is empty (e.g. before Redux bootstrap completes or after reload), check storage
    if (!token) {
      try {
        const session = await authStorage.getAuthSession();
        if (session?.token) {
          token = session.token;
          store.dispatch(
            updateTokens({
              token: session.token,
              refreshToken: session.refreshToken || null,
            })
          );
          if (session.user) {
            store.dispatch(updateUser(session.user));
          }
        }
      } catch {
        // Storage read fallback failed
      }
    }

    if (token && config.headers) {
      const cleanToken = token.replace(/^Bearer\s+/i, '').trim();
      config.headers.Authorization = `Bearer ${cleanToken}`;
    }
    
    // For FormData payloads, remove explicit Content-Type so Axios/React Native creates multipart/form-data; boundary=...
    if (isFormData(config.data)) {
      if (config.headers) {
        delete config.headers['Content-Type'];
        delete config.headers['content-type'];
        delete (config.headers as any)['Content-type'];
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

      // Do NOT attempt refresh if the failed request was an auth endpoint
      if (
        requestUrl.includes('/auth/refresh') ||
        requestUrl.includes('/auth/signin') ||
        requestUrl.includes('/auth/signup')
      ) {
        return Promise.reject(normalizeError(error));
      }

      // Check if this request actually sent an Authorization header
      const sentAuth =
        originalRequest.headers?.Authorization ||
        originalRequest.headers?.authorization;

      // If the request had no auth header sent, do not attempt refresh or wipe session
      if (!sentAuth) {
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

      let refreshToken = getActiveRefreshToken();

      // Fallback: If refresh token not in Redux state, check storage
      if (!refreshToken) {
        try {
          const session = await authStorage.getAuthSession();
          if (session?.refreshToken) {
            refreshToken = session.refreshToken;
          }
        } catch {
          // ignore
        }
      }

      if (!refreshToken) {
        isRefreshing = false;
        processQueue(error, null);
        store.dispatch(clearSession());
        await authStorage.clearAuthSession();
        return Promise.reject(normalizeError(error));
      }

      try {
        const cleanRefreshToken = refreshToken.replace(/^Bearer\s+/i, '').trim();

        // Execute Refresh Token API call using isolated refreshClient
        const refreshResponse = await refreshClient.post(
          '/auth/refresh',
          {},
          {
            headers: {
              Authorization: `Bearer ${cleanRefreshToken}`,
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
          const cleanNewToken = newAccessToken.replace(/^Bearer\s+/i, '').trim();

          // Update Redux state with new tokens
          store.dispatch(
            updateTokens({
              token: cleanNewToken,
              refreshToken: newRefreshToken
                ? newRefreshToken.replace(/^Bearer\s+/i, '').trim()
                : cleanRefreshToken,
            })
          );

          // Update persistent storage
          const storedSession = await authStorage.getAuthSession();
          if (storedSession) {
            await authStorage.saveAuthSession({
              ...storedSession,
              token: cleanNewToken,
              refreshToken:
                newRefreshToken?.replace(/^Bearer\s+/i, '').trim() ||
                storedSession.refreshToken ||
                cleanRefreshToken,
            });
          }

          // Process queued 401 requests with new access token
          processQueue(null, cleanNewToken);
          isRefreshing = false;

          // Retry the original request
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${cleanNewToken}`;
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

import { formatErrorMessage } from '../helpers/errorHelper';

/**
 * Normalizes HTTP/API errors into a predictable ApiError structure.
 * Guarantees message is always a pure string.
 */
function normalizeError(error: AxiosError<any>): ApiError {
  const statusCode = error.response?.status;
  let fallback = 'An unexpected error occurred. Please try again.';

  if (statusCode === 401) {
    fallback = 'Session expired. Please log in again.';
  } else if (statusCode === 403) {
    fallback = 'Access denied. You do not have permission to perform this action.';
  } else if (statusCode === 404) {
    fallback = 'Requested resource not found.';
  } else if (statusCode === 500) {
    fallback = 'Server error. Please try again later.';
  } else if (error.code === 'ECONNABORTED') {
    fallback = 'Request timed out. Please check your internet connection.';
  } else if (!error.response) {
    fallback = 'Network error. Please check your internet connection.';
  }

  const message = formatErrorMessage(error, fallback);

  return {
    ...error,
    message,
    statusCode,
    status: statusCode,
    response: error.response,
  };
}

export default axiosClient;

