/**
 * TanStack Query key definitions for Notifications
 * Target Path: src/hooks/notifications/notificationKeys.ts
 */

export const notificationKeys = {
  all: ['notifications'] as const,
  lists: () => [...notificationKeys.all, 'list'] as const,
  list: (params?: {
    page?: number;
    per_page?: number;
    sort_by?: string;
    sort_order?: string;
    type?: string;
  }) => [...notificationKeys.lists(), params] as const,
  unreadCount: () => [...notificationKeys.all, 'unreadCount'] as const,
};

export default notificationKeys;
