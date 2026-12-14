import { useQuery } from '@tanstack/react-query';
import {
  getNotifications,
  GetNotificationsParams,
  GetNotificationsResponse,
} from '../../api/notificationApi';

export const useNotifications = (params?: GetNotificationsParams, enabled: boolean = true) => {
  return useQuery<GetNotificationsResponse, Error>({
    queryKey: ['notifications', params],
    queryFn: () => getNotifications(params),
    enabled,
    refetchInterval: 30000, // Polling fallback to keep unread count fresh
    staleTime: 10000,       // Keep data fresh for 10 seconds to avoid duplicate requests
  });
};

export default useNotifications;
