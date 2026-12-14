import { useMutation, useQueryClient } from '@tanstack/react-query';
import { markNotificationRead } from '../../api/notificationApi';
import notificationSocketService from '../../services/notificationSocketService';

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, string, { previousQueries: [any, any][] }>({
    mutationFn: (notificationId: string) => markNotificationRead(notificationId),

    onMutate: async (notificationId) => {
      notificationSocketService.emitMarkAsRead(notificationId);

      // Cancel outgoing queries
      await queryClient.cancelQueries({ queryKey: ['notifications'] });

      // Snapshot previous value
      const previousQueries = queryClient.getQueriesData({ queryKey: ['notifications'] });

      // Optimistically update matching query
      previousQueries.forEach(([queryKey, oldData]: [any, any]) => {
        if (oldData?.data) {
          let decrementedCount = 0;
          const updatedNotifications = (oldData.data.notifications || []).map((notif: any) => {
            const matchesId =
              String(notif.id) === String(notificationId) ||
              String(notif._id) === String(notificationId) ||
              String(notif.notification_id) === String(notificationId);
            if (matchesId && !notif.is_read && !notif.read) {
              decrementedCount = 1;
              return { ...notif, is_read: true, read: true };
            }
            return notif;
          });

          queryClient.setQueryData(queryKey, {
            ...oldData,
            data: {
              ...oldData.data,
              unread_count: Math.max(0, (oldData.data.unread_count ?? 0) - decrementedCount),
              notifications: updatedNotifications,
            },
          });
        }
      });

      return { previousQueries };
    },

    onError: (_err, _variables, context) => {
      // Rollback on failure
      if (context?.previousQueries) {
        context.previousQueries.forEach(([queryKey, oldData]: [any, any]) => {
          queryClient.setQueryData(queryKey, oldData);
        });
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
};

export default useMarkNotificationRead;
