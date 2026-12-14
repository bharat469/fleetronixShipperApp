import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import driverRequestsApi from '../../api/driverRequestsApi';
import {
  CreatePublicDriverRequestPayload,
  CreateDirectDriverRequestPayload,
  DriverRequestsQueryParams,
  DriverRequestsPaginationResult,
  RespondToDriverRequestPayload,
} from '../../types/driverRequest';
import { ApiError } from '../../api/types/auth';

/**
 * Canonical Query Keys for driver requests
 */
export const driverRequestsKeys = {
  all: ['transporter', 'driver-requests'] as const,
  lists: () => [...driverRequestsKeys.all, 'list'] as const,
  list: (params?: DriverRequestsQueryParams | null) => [
    ...driverRequestsKeys.all,
    {
      tab: params?.tab || 'public_listing',
      page: params?.page || 1,
      per_page: params?.per_page || 20,
      sort_order: params?.sort_order || 'desc',
      ...(params?.sort_by ? { sort_by: params.sort_by } : {}),
      ...(params?.search ? { search: params.search } : {}),
      ...(params?.origin ? { origin: params.origin } : {}),
      ...(params?.destination ? { destination: params.destination } : {}),
      ...(params?.from_date ? { from_date: params.from_date } : {}),
      ...(params?.to_date ? { to_date: params.to_date } : {}),
    },
  ],
};

/**
 * Canonical Query Key for public driver requests listing
 */
export const PUBLIC_DRIVER_REQUESTS_KEY = [
  'transporter',
  'driver-requests',
  {
    tab: 'public_listing',
    page: 1,
    per_page: 20,
    sort_order: 'desc',
  },
] as const;

/**
 * Legacy query key format helper
 */
export const getDriverRequestsQueryKey = (params?: DriverRequestsQueryParams | null) =>
  driverRequestsKeys.list(params);

export interface UseDriverRequestsOptions {
  enabled?: boolean;
}

/**
 * Universal hook to fetch driver requests for any tab (public_listing, driver_requested, accepted)
 * GET /api/transporter/driver-requests?tab={tab}&page={page}&per_page={per_page}&sort_by={sort_by}&sort_order={sort_order}
 */
export const useDriverRequests = (
  params?: Partial<DriverRequestsQueryParams>,
  options?: UseDriverRequestsOptions
) => {
  const queryParams: DriverRequestsQueryParams = {
    tab: params?.tab || 'public_listing',
    page: params?.page || 1,
    per_page: params?.per_page || 20,
    sort_order: params?.sort_order || 'desc',
    sort_by: params?.sort_by || 'created_at',
    ...params,
  };

  return useQuery<DriverRequestsPaginationResult, ApiError>({
    queryKey: driverRequestsKeys.list(queryParams),
    queryFn: () => driverRequestsApi.getDriverRequests(queryParams),
    enabled: options?.enabled !== false,
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 10,
    retry: 1,
  });
};

/**
 * Hook to fetch public driver requests listing (backwards compatible alias)
 * GET /api/transporter/driver-requests?tab=public_listing&page=1&per_page=20&sort_order=desc
 */
export const usePublicDriverRequests = (
  params?: Partial<DriverRequestsQueryParams>,
  options?: UseDriverRequestsOptions
) => {
  return useDriverRequests(
    {
      tab: 'public_listing',
      ...params,
    },
    options
  );
};

export interface UseCreatePublicDriverRequestOptions {
  onSuccess?: (data: any, variables: CreatePublicDriverRequestPayload) => void | Promise<void>;
  onError?: (error: ApiError, variables: CreatePublicDriverRequestPayload) => void;
}

/**
 * TanStack Query Mutation for creating a Public Driver Request
 * POST /api/transporter/driver-requests with request_type: "public" and driver_id omitted
 */
export const useCreatePublicDriverRequest = (
  options?: UseCreatePublicDriverRequestOptions
) => {
  const queryClient = useQueryClient();

  return useMutation<any, ApiError, CreatePublicDriverRequestPayload>({
    mutationFn: (payload: CreatePublicDriverRequestPayload) =>
      driverRequestsApi.createPublicDriverRequest(payload),
    onSuccess: async (data, variables) => {
      // Invalidate driver requests queries to refresh public listing
      try {
        await queryClient.invalidateQueries({
          queryKey: ['transporter', 'driver-requests'],
        });
      } catch (refreshError) {
        // If GET refresh fails after POST success, preserve successful creation state
        console.warn('Failed to invalidate/refresh public driver requests cache:', refreshError);
      }

      if (options?.onSuccess) {
        await options.onSuccess(data, variables);
      }
    },
    onError: (error, variables) => {
      if (options?.onError) {
        options.onError(error, variables);
      }
    },
  });
};

/**
 * TanStack Query Mutation for creating a Direct Driver Request
 */
export const useCreateDirectDriverRequest = () => {
  const queryClient = useQueryClient();

  return useMutation<any, ApiError, CreateDirectDriverRequestPayload>({
    mutationFn: (payload: CreateDirectDriverRequestPayload) =>
      driverRequestsApi.createDirectDriverRequest(payload),
    onSuccess: async () => {
      try {
        await queryClient.invalidateQueries({
          queryKey: ['transporter', 'driver-requests'],
        });
      } catch (err) {
        console.warn('Failed to invalidate driver requests cache:', err);
      }
    },
  });
};

export interface RespondToDriverRequestVariables extends RespondToDriverRequestPayload {
  requestId: string;
}

/**
 * TanStack Query Mutation for approving/rejecting a driver who accepted a request
 * POST /api/transporter/driver-requests/{requestId}/respond
 */
export const useRespondToDriverRequest = () => {
  const queryClient = useQueryClient();

  return useMutation<any, ApiError, RespondToDriverRequestVariables>({
    mutationFn: ({ requestId, ...payload }) =>
      driverRequestsApi.respondToDriverRequest(requestId, payload),
    onSuccess: async () => {
      try {
        // Refresh every tab: an approved request moves from Driver Requested to Accepted
        await queryClient.invalidateQueries({
          queryKey: ['transporter', 'driver-requests'],
        });
      } catch (err) {
        console.warn('Failed to invalidate driver requests cache:', err);
      }
    },
  });
};

export default useCreatePublicDriverRequest;
