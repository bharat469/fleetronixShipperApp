import { useQuery } from '@tanstack/react-query';
import { useAppSelector } from '../../store';
import loadsApi from '../../api/loadsApi';
import { getNotifications } from '../../api/notificationApi';
import notificationSocketService from '../../services/notificationSocketService';
import { LOADS_OVERVIEW_QUERY_KEY, calculateNegotiationUnread } from './useLoadsOverview';

/**
 * Shared hook to get total unread chat message count across the entire app.
 * Consumed by both the bottom tab navigator and the floating message bot.
 * 
 * - Single source of truth in TanStack Query cache under [LOADS_OVERVIEW_QUERY_KEY, 'badge-count']
 * - Updates on real-time socket events and 10s background poll
 * - Resets to 0 when not authenticated
 * - Prevents stale cache from lingering
 */
export const useUnreadMessageCount = (): number => {
  const token = useAppSelector((state) => state.auth.token);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const isAuthReady = Boolean(token || isAuthenticated);

  const query = useQuery({
    queryKey: [LOADS_OVERVIEW_QUERY_KEY, 'badge-count'],
    queryFn: async () => {
      // 1. Overview unread calculation (authoritative per-chat status)
      // Badge counts unread messages on open + negotiating chats only
      try {
        const res = await loadsApi.getLoadsOverview({
          page: 1,
          per_page: 100,
          sort_order: 'desc',
        });
        return calculateNegotiationUnread(res);
      } catch {
        // Overview unavailable: fall back to notifications / socket counts below
      }

      // 2. Notifications unread check for chat/message/quote items
      let fromNotifications = 0;
      try {
        const notifRes = await getNotifications({ page: 1, per_page: 20 });
        const notifs = notifRes?.data?.notifications || [];
        const unreadChatNotifs = notifs.filter((n: any) => {
          const isUnread = !n.is_read && !n.read;
          if (!isUnread) return false;
          const type = String(n.type || n.notification_type || '').toLowerCase();
          const title = String(n.title || n.header || '').toLowerCase();
          const body = String(n.body || n.message || '').toLowerCase();
          return (
            type.includes('chat') ||
            type.includes('message') ||
            type.includes('quote') ||
            Boolean(n.load_id) ||
            title.includes('message') ||
            title.includes('quote') ||
            title.includes('counter') ||
            body.includes('message') ||
            body.includes('quote') ||
            body.includes('counter')
          );
        }).length;

        fromNotifications = unreadChatNotifs;
      } catch {
        // Ignore notifications network error
      }

      // 3. Socket cached unread count
      let fromSocket = 0;
      try {
        fromSocket = notificationSocketService.getCachedUnreadCount();
      } catch {
        // Ignore socket error
      }

      return Math.max(fromNotifications, fromSocket);
    },
    enabled: isAuthReady,
    staleTime: 1000 * 5, // 5 seconds
    refetchInterval: 1000 * 10, // 10s background poll
  });

  if (!isAuthReady) {
    return 0;
  }

  const count = query.data;
  return typeof count === 'number' && !isNaN(count) ? Math.max(0, count) : 0;
};

export default useUnreadMessageCount;
