import { useQuery, QueryClient } from '@tanstack/react-query';
import loadsApi from '../../api/loadsApi';
import { mapBrowseLoadsResponse } from '../../services/loads/browseLoadsMapper';
import {
  LoadCardViewModel,
  LoadTabKey,
  LoadsFilterState,
  BrowseLoadsParams,
} from '../../types/loads/browseLoads';
import { UserRole } from '../../types/role';
import { ApiError } from '../../api/types/auth';
import { useAppSelector } from '../../store';

export const BROWSE_LOADS_QUERY_KEY = 'loads';

export interface LoadQueryParams {
  page?: number;
  perPage?: number;
  search?: string;
  fromDate?: string;
  toDate?: string;
  filters?: LoadsFilterState;
  enabled?: boolean;
}

/**
 * Builds a deterministic filter key for TanStack Query caching
 */
export const buildFiltersKey = (params?: LoadQueryParams) => ({
  search: params?.search?.trim() || null,
  fromDate: params?.fromDate?.trim() || null,
  toDate: params?.toDate?.trim() || null,
  vehicleType: params?.filters?.vehicleType || null,
  material: params?.filters?.material || null,
  status: params?.filters?.status || null,
});

/**
 * Converts hook query options into backend BrowseLoadsParams
 */
export const buildApiParams = (params?: LoadQueryParams): BrowseLoadsParams => {
  const apiParams: BrowseLoadsParams = {
    page: params?.page ?? 1,
    per_page: params?.perPage ?? 20,
  };

  if (params?.search && params.search.trim().length > 0) {
    apiParams.search = params.search.trim();
  }
  if (params?.fromDate && params.fromDate.trim().length > 0) {
    apiParams.from_date = params.fromDate.trim();
  }
  if (params?.toDate && params.toDate.trim().length > 0) {
    apiParams.to_date = params.toDate.trim();
  }
  if (params?.filters?.vehicleType && params.filters.vehicleType.trim().length > 0) {
    apiParams.vehicle_type = params.filters.vehicleType.trim();
  }
  if (params?.filters?.material && params.filters.material.trim().length > 0) {
    apiParams.type_of_material = params.filters.material.trim();
  }
  if (params?.filters?.status && params.filters.status.trim().length > 0) {
    apiParams.status = params.filters.status.trim();
  }

  return apiParams;
};

/**
 * Hook: Public Loads (Both Shipper and Transporter personas)
 * Query key: ['loads', 'public', page, filters]
 * Endpoint: GET /api/loads/?page=1&per_page=20&load_type=public&sort_order=desc&status=pending
 */
export const usePublicLoads = (params?: LoadQueryParams) => {
  const page = params?.page ?? 1;
  const filterKey = buildFiltersKey(params);

  return useQuery<LoadCardViewModel[], ApiError>({
    queryKey: ['loads', 'public', page, filterKey],
    queryFn: async () => {
      const res = await loadsApi.getPublicLoads(buildApiParams(params));
      return mapBrowseLoadsResponse(res);
    },
    enabled: params?.enabled ?? true,
    staleTime: 1000 * 30,
    retry: 1,
  });
};

/**
 * Hook: Private Loads / Load Requests (Both Shipper and Transporter personas)
 * Query key: ['loads', 'private', page, filters]
 * Endpoint: GET /api/loads/?page=1&per_page=20&load_type=private&sort_order=desc&status=pending
 */
export const useLoadRequests = (params?: LoadQueryParams) => {
  const page = params?.page ?? 1;
  const filterKey = buildFiltersKey(params);

  return useQuery<LoadCardViewModel[], ApiError>({
    queryKey: ['loads', 'private', page, filterKey],
    queryFn: async () => {
      const res = await loadsApi.getPrivateLoads(buildApiParams(params));
      return mapBrowseLoadsResponse(res);
    },
    enabled: params?.enabled ?? true,
    staleTime: 1000 * 30,
    retry: 1,
  });
};

/**
 * Hook: Accepted Loads (Persona-aware: Shipper or Transporter)
 * Query key: ['loads', 'accepted', persona, page]
 * Endpoint:
 *   Shipper:     GET /api/loads/accepted/shipper?page=1&per_page=20&sort_by=created_at&sort_order=desc
 *   Transporter: GET /api/loads/accepted/transporter?page=1&per_page=20&sort_by=created_at&sort_order=desc
 */
export const useAcceptedLoads = (persona: UserRole, params?: LoadQueryParams) => {
  const page = params?.page ?? 1;
  const filterKey = buildFiltersKey(params);

  return useQuery<LoadCardViewModel[], ApiError>({
    queryKey: ['loads', 'accepted', persona, page, filterKey],
    queryFn: async () => {
      const res = await loadsApi.getAcceptedLoads(persona, buildApiParams(params));
      return mapBrowseLoadsResponse(res);
    },
    enabled: params?.enabled ?? true,
    staleTime: 1000 * 30,
    retry: 1,
  });
};

/**
 * Hook: Declined Loads (Both Shipper and Transporter personas)
 * Query key: ['loads', 'declined', page]
 * Endpoint: GET /api/loads/?page=1&per_page=20&status=declined&sort_order=desc
 */
export const useDeclinedLoads = (params?: LoadQueryParams) => {
  const page = params?.page ?? 1;
  const filterKey = buildFiltersKey(params);

  return useQuery<LoadCardViewModel[], ApiError>({
    queryKey: ['loads', 'declined', page, filterKey],
    queryFn: async () => {
      const res = await loadsApi.getDeclinedLoads(buildApiParams(params));
      return mapBrowseLoadsResponse(res);
    },
    enabled: params?.enabled ?? true,
    staleTime: 1000 * 30,
    retry: 1,
  });
};

/**
 * ============================================================================
 * TRANSPORTER-SPECIFIC QUERY HOOKS (Dedicated query keys & endpoints)
 * ============================================================================
 */

/**
 * Transporter — Public Loads:
 * Query key: ['loads', 'transporter', 'public', page, filters]
 * Endpoint: GET /api/loads/browse?page=1&per_page=20&load_type=public&sort_order=desc
 */
export const useTransporterPublicLoads = (params?: LoadQueryParams) => {
  const page = params?.page ?? 1;
  const filterKey = buildFiltersKey(params);

  return useQuery<LoadCardViewModel[], ApiError>({
    queryKey: ['loads', 'transporter', 'public', page, filterKey],
    queryFn: async () => {
      const res = await loadsApi.getTransporterPublicLoads(buildApiParams(params));
      return mapBrowseLoadsResponse(res, { dateOnly: true });
    },
    enabled: params?.enabled ?? true,
    staleTime: 1000 * 30,
    retry: 1,
  });
};

/**
 * Quote ids the shipper has accepted, from GET /loads/quotes/sent
 */
export const getAcceptedQuoteIds = (response: any): Set<string> => {
  const data = response?.data ?? response;
  const list: any[] = Array.isArray(data)
    ? data
    : Array.isArray(data?.quotes)
    ? data.quotes
    : Array.isArray(data?.items)
    ? data.items
    : [];
  return new Set(
    list
      .filter((q) => String(q?.status || '').toLowerCase() === 'accepted')
      .map((q) => String(q?._id || q?.quote_id))
  );
};

/**
 * Transporter — Load Requests:
 * Query key: ['loads', 'transporter', 'requests', page, filters]
 * Endpoint: GET /api/loads/quote-requests/received?page=1&per_page=20&load_type=private&sort_order=desc
 */
export const useTransporterLoadRequests = (params?: LoadQueryParams) => {
  const page = params?.page ?? 1;
  const filterKey = buildFiltersKey(params);

  return useQuery<LoadCardViewModel[], ApiError>({
    queryKey: ['loads', 'transporter', 'requests', page, filterKey],
    queryFn: async () => {
      // The received list keeps status "quoted" after the shipper accepts, so accepted quotes
      // are read from the transporter's sent quotes; the list still loads if that call fails
      const [res, sentQuotes] = await Promise.all([
        loadsApi.getTransporterQuoteRequests(buildApiParams(params)),
        loadsApi.getTransporterSentQuotes().catch(() => null),
      ]);
      const acceptedQuoteIds = getAcceptedQuoteIds(sentQuotes);
      return mapBrowseLoadsResponse(res, { transporterQuoteRequests: true, dateOnly: true }).map((item) =>
        item.quoteId && acceptedQuoteIds.has(String(item.quoteId)) ? { ...item, isQuoteAccepted: true } : item
      );
    },
    enabled: params?.enabled ?? true,
    staleTime: 1000 * 30,
    retry: 1,
  });
};

/**
 * Transporter — Accepted Loads:
 * Query key: ['loads', 'transporter', 'accepted', page, filters]
 * Endpoint: GET /api/loads/accepted/transporter?page=1&per_page=20&sort_by=created_at&sort_order=desc
 */
export const useTransporterAcceptedLoads = (params?: LoadQueryParams) => {
  const page = params?.page ?? 1;
  const filterKey = buildFiltersKey(params);

  return useQuery<LoadCardViewModel[], ApiError>({
    queryKey: ['loads', 'transporter', 'accepted', page, filterKey],
    queryFn: async () => {
      const res = await loadsApi.getAcceptedLoads('transporter', buildApiParams(params));
      return mapBrowseLoadsResponse(res, { dateOnly: true });
    },
    enabled: params?.enabled ?? true,
    staleTime: 1000 * 30,
    retry: 1,
  });
};

/**
 * Transporter — Rejected / Declined Loads:
 * Query key: ['loads', 'transporter', 'declined', page, filters]
 * Endpoint: GET /api/loads/quote-requests/received?page=1&per_page=20&status=declined&sort_order=desc
 */
export const useTransporterDeclinedLoads = (params?: LoadQueryParams) => {
  const page = params?.page ?? 1;
  const filterKey = buildFiltersKey(params);

  return useQuery<LoadCardViewModel[], ApiError>({
    queryKey: ['loads', 'transporter', 'declined', page, filterKey],
    queryFn: async () => {
      const res = await loadsApi.getTransporterDeclinedLoads(buildApiParams(params));
      return mapBrowseLoadsResponse(res, { dateOnly: true });
    },
    enabled: params?.enabled ?? true,
    staleTime: 1000 * 30,
    retry: 1,
  });
};

export interface UsePersonaLoadsOptions extends LoadQueryParams {
  tab: LoadTabKey;
  persona: UserRole;
}

/**
 * Unified, persona-aware query hook that automatically calls the correct query hook
 * for the current tab and persona while keeping other tab queries disabled.
 */
export const usePersonaLoads = (options: UsePersonaLoadsOptions) => {
  const { tab, persona, enabled = true, ...rest } = options;

  const token = useAppSelector((state) => state.auth.token);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const isAuthReady = Boolean(token || isAuthenticated);

  // Transporter Persona Queries
  const transporterPublicQuery = useTransporterPublicLoads({
    ...rest,
    enabled: enabled && isAuthReady && persona === 'transporter' && tab === 'public',
  });
  const transporterRequestsQuery = useTransporterLoadRequests({
    ...rest,
    enabled: enabled && isAuthReady && persona === 'transporter' && tab === 'requested',
  });
  const transporterAcceptedQuery = useTransporterAcceptedLoads({
    ...rest,
    enabled: enabled && isAuthReady && persona === 'transporter' && tab === 'accepted',
  });
  const transporterDeclinedQuery = useTransporterDeclinedLoads({
    ...rest,
    enabled: enabled && isAuthReady && persona === 'transporter' && tab === 'rejected',
  });

  // Shipper Persona Queries
  const shipperPublicQuery = usePublicLoads({
    ...rest,
    enabled: enabled && isAuthReady && persona === 'shipper' && tab === 'public',
  });
  const shipperRequestsQuery = useLoadRequests({
    ...rest,
    enabled: enabled && isAuthReady && persona === 'shipper' && tab === 'requested',
  });
  const shipperAcceptedQuery = useAcceptedLoads('shipper', {
    ...rest,
    enabled: enabled && isAuthReady && persona === 'shipper' && tab === 'accepted',
  });
  const shipperDeclinedQuery = useDeclinedLoads({
    ...rest,
    enabled: enabled && isAuthReady && persona === 'shipper' && tab === 'rejected',
  });

  if (persona === 'transporter') {
    switch (tab) {
      case 'public':
        return transporterPublicQuery;
      case 'requested':
        return transporterRequestsQuery;
      case 'accepted':
        return transporterAcceptedQuery;
      case 'rejected':
        return transporterDeclinedQuery;
      default:
        return transporterPublicQuery;
    }
  }

  // Shipper default
  switch (tab) {
    case 'public':
      return shipperPublicQuery;
    case 'requested':
      return shipperRequestsQuery;
    case 'accepted':
      return shipperAcceptedQuery;
    case 'rejected':
      return shipperDeclinedQuery;
    default:
      return shipperPublicQuery;
  }
};

/**
 * Cache Invalidation Helpers:
 * Invalidate affected load queries when a load is created, accepted, declined, cancelled, or updated.
 */
export const invalidateAllLoads = (queryClient: QueryClient) => {
  return queryClient.invalidateQueries({ queryKey: ['loads'] });
};

export const invalidateTransporterLoads = (queryClient: QueryClient) => {
  return queryClient.invalidateQueries({ queryKey: ['loads', 'transporter'] });
};

export const invalidatePublicLoads = (queryClient: QueryClient) => {
  return queryClient.invalidateQueries({ queryKey: ['loads', 'public'] });
};

export const invalidateLoadRequests = (queryClient: QueryClient) => {
  return queryClient.invalidateQueries({ queryKey: ['loads', 'private'] });
};

export const invalidateAcceptedLoads = (queryClient: QueryClient, persona?: UserRole) => {
  if (persona) {
    return queryClient.invalidateQueries({ queryKey: ['loads', 'accepted', persona] });
  }
  return queryClient.invalidateQueries({ queryKey: ['loads', 'accepted'] });
};

export const invalidateDeclinedLoads = (queryClient: QueryClient) => {
  return queryClient.invalidateQueries({ queryKey: ['loads', 'declined'] });
};
