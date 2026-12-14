import { useQuery } from '@tanstack/react-query';
import { getNotifications } from '../../api/notificationApi';

export interface UseNotificationUnreadCountReturn {
  unreadCount: number;
  hasUnread: boolean;
  isLoading: boolean;
  refetch: () => void;
}

/**
 * Hook to retrieve the total unread notification count.
 */
export const useNotificationUnreadCount = (): UseNotificationUnreadCountReturn => {
  const query = useQuery({
    queryKey: ['notifications', { page: 1, per_page: 20, type: 'normal' }],
    queryFn: () => getNotifications({ page: 1, per_page: 20, type: 'normal' }),
    staleTime: 10000,
    select: (res) => {
      const data = res?.data;
      const count =
        data?.unread_count ??
        data?.notifications?.filter((n: any) => !n.is_read && !n.read).length ??
        0;
      return count;
    },
  });

  const unreadCount = query.data ?? 0;

  return {
    unreadCount,
    hasUnread: unreadCount > 0,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
};

export default useNotificationUnreadCount;
