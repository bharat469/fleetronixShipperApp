import { useMutation, useQueryClient } from '@tanstack/react-query';
import { markAllNotificationsRead } from '../../api/notificationApi';
import notificationSocketService from '../../services/notificationSocketService';

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, void, { previousQueries: [any, any][] }>({
    mutationFn: markAllNotificationsRead,

    onMutate: async () => {
      notificationSocketService.emitMarkAllAsRead();

      // Cancel any outgoing refetches for notifications so they don't overwrite our optimistic update
      await queryClient.cancelQueries({ queryKey: ['notifications'] });

      // Snapshot the previous value
      const previousQueries = queryClient.getQueriesData({ queryKey: ['notifications'] });

      // Optimistically update each query matching the key in cache
      previousQueries.forEach(([queryKey, oldData]: [any, any]) => {
        if (oldData?.data) {
          queryClient.setQueryData(queryKey, {
            ...oldData,
            data: {
              ...oldData.data,
              unread_count: 0,
              notifications: (oldData.data.notifications || []).map((notif: any) => ({
                ...notif,
                is_read: true,
                read: true,
              })),
            },
          });
        }
      });

      // Return a context object with the snapshotted values
      return { previousQueries };
    },

    onError: (_err, _variables, context) => {
      // Rollback to the snapshotted state on failure
      if (context?.previousQueries) {
        context.previousQueries.forEach(([queryKey, oldData]: [any, any]) => {
          queryClient.setQueryData(queryKey, oldData);
        });
      }
    },

    onSettled: () => {
      // Invalidate queries to sync status with database
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
};

export default useMarkAllNotificationsRead;
