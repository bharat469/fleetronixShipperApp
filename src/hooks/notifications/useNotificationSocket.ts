import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import notificationSocketService from '../../services/notificationSocketService';
import notificationService from '../../services/notificationService';
import { NotificationItem, GetNotificationsResponse } from '../../types/notification';
import { LOADS_OVERVIEW_QUERY_KEY } from '../chat/useLoadsOverview';
import { LOAD_CHAT_QUERY_KEY } from '../chat/useLoadChat';

/**
 * Hook to manage Socket.IO real-time notification & message lifecycle and synchronize with TanStack Query cache.
 */
export const useNotificationSocket = () => {
  const queryClient = useQueryClient();

  useEffect(() => {
    // 1. Initialize notification channels and establish socket connection
    notificationService.initialize();
    notificationSocketService.connect();

    // 2. Listen for real-time incoming notification items
    const unsubscribeNotification = notificationSocketService.onNotification((newNotif: NotificationItem) => {
      // Trigger local heads-up push banner with Notifee / Android channel
      notificationService.presentIncomingNotification(newNotif);

      // Optimistically prepend to all notification query lists
      queryClient.setQueriesData<GetNotificationsResponse>(
        { queryKey: ['notifications'] },
        (old) => {
          if (!old?.data) return old;
          const exists = old.data.notifications.some(
            (n) => n.id === newNotif.id || (n._id && n._id === newNotif._id)
          );
          if (exists) return old;

          const updatedList = [newNotif, ...old.data.notifications];
          const unreadCount = (old.data.unread_count ?? 0) + 1;

          return {
            ...old,
            data: {
              ...old.data,
              notifications: updatedList,
              unread_count: unreadCount,
              total: old.data.total + 1,
            },
          };
        }
      );

      // If notification is related to chat, quotes, or load messages, invalidate chat queries
      const notifType = String(newNotif.type || newNotif.notification_type || '').toLowerCase();
      if (
        notifType.includes('chat') ||
        notifType.includes('message') ||
        notifType.includes('quote') ||
        newNotif.load_id
      ) {
        queryClient.invalidateQueries({ queryKey: [LOADS_OVERVIEW_QUERY_KEY] });
        if (newNotif.load_id) {
          queryClient.invalidateQueries({ queryKey: [LOAD_CHAT_QUERY_KEY, String(newNotif.load_id)] });
        }
      }
    });

    // 3. Listen for incoming real-time chat & load messages
    const unsubscribeMessage = notificationSocketService.onMessage((newMsg: any) => {
      console.log('[useNotificationSocket] Incoming message event received:', newMsg);

      // Check if message was sent by the current user
      let currentUserId: string | undefined;
      let currentUserRole: string | undefined;
      try {
        const { store } = require('../../store');
        const user = store.getState()?.auth?.user;
        currentUserId = user?.user_id || user?._id || user?.id;
        currentUserRole = user?.role;
      } catch {
        // Ignore in tests or if store uninitialized
      }

      const isOwnMessage =
        Boolean(currentUserId && (newMsg.from_user_id === currentUserId || newMsg.sender_id === currentUserId)) ||
        newMsg.is_mine === true ||
        (Boolean(currentUserRole) && newMsg.from_role && String(newMsg.from_role).toLowerCase() === String(currentUserRole).toLowerCase());

      const loadId = newMsg.load_id || newMsg.loadId;
      if (loadId) {
        queryClient.invalidateQueries({ queryKey: [LOAD_CHAT_QUERY_KEY, String(loadId)] });
      }

      // Outgoing messages sent by current user MUST NOT increase unread count
      if (isOwnMessage) {
        return;
      }

      // Present incoming message notification (sound, vibration, heads-up)
      notificationService.presentIncomingMessage(newMsg);

      // Invalidate chat list overview & tab badge so counts refresh immediately
      queryClient.invalidateQueries({ queryKey: [LOADS_OVERVIEW_QUERY_KEY] });

      // Recount the badge (open + negotiating chats only) instead of a blind +1, which also
      // counted messages on accepted/completed chats and made the nav-bar count jump
      queryClient.invalidateQueries({ queryKey: [LOADS_OVERVIEW_QUERY_KEY, 'badge-count'] });
    });

    // 4. Listen for notification unread count updates
    const unsubscribeCount = notificationSocketService.onUnreadCountChange((newCount: number) => {
      queryClient.setQueriesData<GetNotificationsResponse>(
        { queryKey: ['notifications'] },
        (old) => {
          if (!old?.data) return old;
          return {
            ...old,
            data: {
              ...old.data,
              unread_count: newCount,
            },
          };
        }
      );
    });

    // 5. Listen for chat unread count updates
    // The socket total counts every chat; recount from the overview rather than showing it raw
    const unsubscribeChatCount = notificationSocketService.onChatUnreadCountChange(() => {
      queryClient.invalidateQueries({ queryKey: [LOADS_OVERVIEW_QUERY_KEY] });
    });

    return () => {
      unsubscribeNotification();
      unsubscribeMessage();
      unsubscribeCount();
      unsubscribeChatCount();
    };
  }, [queryClient]);
};

export default useNotificationSocket;
