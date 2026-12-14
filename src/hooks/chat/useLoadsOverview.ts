import { useQuery, useQueryClient } from '@tanstack/react-query';
import loadsApi from '../../api/loadsApi';
import { LoadOverviewItem, LoadsOverviewResponse } from '../../types/chat';
import { useAppSelector } from '../../store';

export const LOADS_OVERVIEW_QUERY_KEY = 'loads-overview';

/** Chats that count toward the unread badge: loads still open or under negotiation */
export const NEGOTIATION_CHAT_STATUSES = ['open', 'negotiating'];

export const isNegotiationChat = (item: LoadOverviewItem): boolean =>
  NEGOTIATION_CHAT_STATUSES.includes(String((item as any)?.status || '').toLowerCase());

/** Unread messages on one chat; GET /loads/overview sends this as unread_messages */
export const getOverviewItemUnread = (item: LoadOverviewItem): number => {
  const raw: any = item;
  const value =
    raw?.unread_messages ??
    raw?.unread_count ??
    raw?.unread_messages_count ??
    raw?.unreadCount ??
    (raw?.is_read === false || raw?.read === false ? 1 : 0);
  const num = Number(value);
  return isNaN(num) ? 0 : Math.max(0, num);
};

/** Badge total: unread messages on open + negotiating chats only (completed/accepted excluded) */
export const calculateNegotiationUnread = (
  response: LoadsOverviewResponse | LoadOverviewItem[] | any
): number =>
  extractOverviewList(response)
    .filter(isNegotiationChat)
    .reduce((sum, item) => sum + getOverviewItemUnread(item), 0);

/**
 * Normalizes API response into an array of LoadOverviewItem
 */
export const extractOverviewList = (
  response: LoadsOverviewResponse | LoadOverviewItem[] | any
): LoadOverviewItem[] => {
  if (!response) return [];
  if (Array.isArray(response)) return response;
  if (Array.isArray(response.data)) return response.data;
  if (Array.isArray(response.data?.result)) return response.data.result;
  if (Array.isArray(response.data?.items)) return response.data.items;
  if (Array.isArray(response.data?.loads)) return response.data.loads;
  if (Array.isArray(response.data?.results)) return response.data.results;
  if (Array.isArray(response.data?.messages)) return response.data.messages;
  if (Array.isArray(response.loads)) return response.loads;
  if (Array.isArray(response.items)) return response.items;
  if (Array.isArray(response.result)) return response.result;
  if (Array.isArray(response.results)) return response.results;
  return [];
};

/**
 * Calculates total unread messages from overview response
 */
export const calculateTotalUnread = (
  response: LoadsOverviewResponse | LoadOverviewItem[] | any
): number => {
  if (!response) return 0;

  // 1. Direct explicit count at root or nested data level
  const explicitCount =
    response.total_unread_count ??
    response.total_unread_messages ??
    response.total_unread ??
    response.unread_count ??
    response.unread_messages_count ??
    response.unread_messages ??
    response.unread ??
    response.summary?.unread_count ??
    response.data?.total_unread_count ??
    response.data?.total_unread_messages ??
    response.data?.total_unread ??
    response.data?.unread_count ??
    response.data?.unread_messages_count ??
    response.data?.unread_messages ??
    response.data?.unread ??
    response.data?.summary?.unread_count;

  if (explicitCount != null && !isNaN(Number(explicitCount))) {
    return Number(explicitCount);
  }

  // 2. Sum up across individual load overview items
  const list = extractOverviewList(response);
  return list.reduce((sum, item) => {
    const count =
      item.unread_count != null
        ? Number(item.unread_count)
        : item.unread_messages_count != null
        ? Number(item.unread_messages_count)
        : (item as any)?.unread_messages != null
        ? Number((item as any).unread_messages)
        : (item as any)?.new_messages_count != null
        ? Number((item as any).new_messages_count)
        : (item as any)?.new_messages != null
        ? Number((item as any).new_messages)
        : (item as any)?.chat_unread_count != null
        ? Number((item as any).chat_unread_count)
        : (item as any)?.chat_unread != null
        ? Number((item as any).chat_unread)
        : (item as any)?.unread != null && typeof (item as any).unread === 'number'
        ? Number((item as any).unread)
        : item.chat_count != null && (item.is_read === false || (item as any)?.read === false)
        ? Number(item.chat_count)
        : (item as any)?.unreadCount != null
        ? Number((item as any).unreadCount)
        : item.is_read === false ||
          (item as any)?.read === false ||
          (item as any)?.is_unread === true ||
          (item as any)?.has_unread === true ||
          (item as any)?.has_new_message === true
        ? 1
        : 0;

    return sum + (isNaN(count) ? 0 : Math.max(0, count));
  }, 0);
};

export interface UseLoadsOverviewParams {
  page?: number;
  perPage?: number;
  sortOrder?: 'asc' | 'desc';
  loadStatus?: 'under_request' | 'accepted';
  loadType?: 'public' | 'private' | 'spot';
  search?: string;
  enabled?: boolean;
}

/**
 * Hook to fetch paginated loads overview for the Chats screen
 */
export const useLoadsOverview = (params?: UseLoadsOverviewParams) => {
  const queryClient = useQueryClient();
  const token = useAppSelector((state) => state.auth.token);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const isAuthReady = Boolean(token || isAuthenticated);

  const page = params?.page ?? 1;
  const perPage = params?.perPage ?? 20;
  const sortOrder = params?.sortOrder ?? 'desc';
  const search = params?.search?.trim() || undefined;
  const loadStatus = params?.loadStatus;
  const loadType = params?.loadType;

  return useQuery({
    queryKey: [
      LOADS_OVERVIEW_QUERY_KEY,
      { page, perPage, sortOrder, search, loadStatus, loadType },
    ],
    queryFn: async () => {
      const res = await loadsApi.getLoadsOverview({
        page,
        per_page: perPage,
        sort_order: sortOrder,
        search,
        load_status: loadStatus,
        load_type: loadType,
      });

      const totalUnread = calculateTotalUnread(res);
      // Only open + negotiating chats count toward the badge
      const negotiationUnread = calculateNegotiationUnread(res);

      // Synchronize badge query cache so tab bar badge updates immediately (unfiltered lists only)
      if (!loadStatus && !loadType && !search) {
        queryClient.setQueryData([LOADS_OVERVIEW_QUERY_KEY, 'badge-count'], negotiationUnread);
      }

      return {
        raw: res,
        items: extractOverviewList(res),
        totalUnread,
        negotiationUnread,
        total: res?.total,
        page,
        perPage,
      };
    },
    enabled: isAuthReady && params?.enabled !== false,
    staleTime: 1000 * 5, // 5 seconds
    refetchInterval: 1000 * 10, // 10s automatic background polling
  });
};
import { useUnreadMessageCount } from './useUnreadMessageCount';

export { useUnreadMessageCount };

/**
 * Backward compatibility alias for useUnreadMessageCount.
 * Gets total unread count across all chats for the bottom tab and message bot.
 */
export const useChatUnreadCount = useUnreadMessageCount;
