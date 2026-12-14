import axiosClient from './axiosClient';
import {
  NotificationItem,
  GetNotificationsParams,
  GetNotificationsResponse,
  NotificationResponse,
  MarkReadResponse,
  MarkAllReadResponse,
} from '../types/notification';

export type {
  NotificationItem,
  GetNotificationsParams,
  GetNotificationsResponse,
  NotificationResponse,
  MarkReadResponse,
  MarkAllReadResponse,
};

/**
 * Normalizes notification items to ensure consistent fields.
 */
export const normalizeNotificationItem = (raw: any, index: number = 0): NotificationItem => {
  const id = raw?.id || raw?._id || raw?.notification_id || `notification-${index}-${Date.now()}`;
  const title =
    raw?.title ||
    raw?.header ||
    raw?.subject ||
    (raw?.notification_type ? `${String(raw.notification_type).replace(/_/g, ' ').toUpperCase()}` : 'Notification');
  const body =
    raw?.body ||
    raw?.message ||
    raw?.content ||
    raw?.description ||
    raw?.text ||
    '';
  const isRead =
    typeof raw?.is_read === 'boolean'
      ? raw.is_read
      : typeof raw?.read === 'boolean'
      ? raw.read
      : false;

  const rawType = raw?.notification_type || raw?.type || 'normal';

  let loadId = raw?.load_id || raw?.loadId || raw?.data?.load_id;
  let tripId = raw?.trip_id || raw?.tripId || raw?.data?.trip_id;
  let shipmentId = raw?.shipment_id || raw?.shipmentId || raw?.data?.shipment_id;
  let quoteId = raw?.quote_id || raw?.quoteId || raw?.data?.quote_id;

  if (raw?.reference_type === 'load' && raw?.reference_id) {
    loadId = raw.reference_id;
  } else if (raw?.reference_type === 'quote' && raw?.reference_id) {
    quoteId = raw.reference_id;
  } else if (raw?.reference_type === 'shipment' && raw?.reference_id) {
    shipmentId = raw.reference_id;
  }

  if (raw?.action_url && typeof raw.action_url === 'string') {
    const parts = raw.action_url.split('/').filter(Boolean);
    if (parts[0] === 'loads' && parts[1]) {
      loadId = loadId || parts[1];
    } else if (parts[0] === 'shipments' && parts[1]) {
      shipmentId = shipmentId || parts[1];
    }
  }

  return {
    ...raw,
    id: String(id),
    _id: String(id),
    title,
    body,
    message: body,
    type: rawType,
    notification_type: rawType,
    read: isRead,
    is_read: isRead,
    created_at: raw?.created_at || raw?.createdAt || raw?.timestamp || new Date().toISOString(),
    updated_at: raw?.updated_at || raw?.updatedAt || new Date().toISOString(),
    load_id: loadId,
    trip_id: tripId,
    shipment_id: shipmentId,
    quote_id: quoteId,
    priority: raw?.priority || 'medium',
    action_url: raw?.action_url,
    data: raw?.data || {
      load_id: loadId,
      shipment_id: shipmentId,
      quote_id: quoteId,
      action_url: raw?.action_url,
    },
  };
};

import notificationSocketService from '../services/notificationSocketService';

/**
 * 1. Fetch Notifications List
 * GET /loads/notifications
 */
export const getNotifications = async (
  params?: GetNotificationsParams
): Promise<GetNotificationsResponse> => {
  const queryParams: Record<string, any> = {
    page: params?.page ?? 1,
    per_page: params?.per_page ?? 20,
    type: params?.type || params?.notification_type || 'normal',
    ...(params?.sort_by ? { sort_by: params.sort_by } : {}),
    ...(params?.sort_order ? { sort_order: params.sort_order } : {}),
    ...(params?.is_read !== undefined ? { is_read: params.is_read } : {}),
    ...params,
  };
  console.log('[getNotifications] 📥 Fetching notifications...', queryParams);
  
  let resData: any = null;
  try {
    const response = await axiosClient.get('loads/notifications', {
      params: queryParams,
      validateStatus: (status) => (status >= 200 && status < 300) || status === 0,
    });
    resData = response.data;
  } catch (err: any) {
    console.warn('[getNotifications] Axios HTTP request failed, attempting Socket fallback...', err?.message || err);
    try {
      const socketRes = await notificationSocketService.fetchNotificationsViaSocket(queryParams);
      if (socketRes) {
        return {
          success: true,
          message: 'Notifications retrieved via socket',
          data: {
            notifications: socketRes.notifications,
            unread_count: socketRes.unread_count ?? 0,
            total: socketRes.pagination.total,
            page: socketRes.pagination.page,
            per_page: socketRes.pagination.per_page,
            total_pages: socketRes.pagination.total_pages,
          },
        };
      }
    } catch (socketErr) {
      console.warn('[getNotifications] Socket fallback also failed:', socketErr);
    }

    // Return cached socket notifications if available
    const cached = notificationSocketService.getCachedNotifications();
    if (cached.length > 0) {
      return {
        success: true,
        message: 'Notifications retrieved from local cache',
        data: {
          notifications: cached,
          unread_count: notificationSocketService.getCachedUnreadCount(),
          total: cached.length,
          page: 1,
          per_page: 20,
          total_pages: 1,
        },
      };
    }

    throw err;
  }

  const payload = resData?.data || resData?.message || resData;

  let rawList: any[] = [];
  if (Array.isArray(payload?.notifications)) {
    rawList = payload.notifications;
  } else if (Array.isArray(payload?.items)) {
    rawList = payload.items;
  } else if (Array.isArray(payload)) {
    rawList = payload;
  }

  const notifications = rawList.map(normalizeNotificationItem);
  const total = Number(payload?.total ?? notifications.length);
  const page = Number(payload?.page ?? params?.page ?? 1);
  const per_page = Number(payload?.per_page ?? params?.per_page ?? 20);
  const total_pages = Number(payload?.total_pages ?? (Math.ceil(total / per_page) || 1));
  const unread_count = Number(
    payload?.unread_count ?? notifications.filter((n) => !n.is_read && !n.read).length
  );

  return {
    success: typeof resData?.success === 'boolean' ? resData.success : (resData?.status === 'success' || true),
    message: resData?.message || 'Notifications retrieved',
    data: {
      notifications,
      unread_count,
      total,
      page,
      per_page,
      total_pages,
    },
  };
};

/**
 * 2. Mark All Notifications as Read
 * POST /loads/notifications/read-all
 */
export const markAllNotificationsRead = async (): Promise<any> => {
  console.log('[markAllNotificationsRead] 📤 Marking all as read...');
  notificationSocketService.emitMarkAllAsRead();
  try {
    const response = await axiosClient.post(
      'loads/notifications/read-all',
      {},
      {
        validateStatus: (status) => (status >= 200 && status < 300) || status === 0,
      }
    );
    return response.data;
  } catch (err) {
    return { success: true, message: 'Marked all as read via socket' };
  }
};

/**
 * 3. Mark a Single Notification as Read
 * POST /loads/notifications/{notificationId}/read
 */
export const markNotificationRead = async (notificationId: string): Promise<any> => {
  console.log(`[markNotificationRead] 📤 Marking notification ${notificationId} as read...`);
  const cleanId = encodeURIComponent(String(notificationId).trim());
  notificationSocketService.emitMarkAsRead(notificationId);
  try {
    const response = await axiosClient.post(
      `loads/notifications/${cleanId}/read`,
      {},
      {
        validateStatus: (status) => (status >= 200 && status < 300) || status === 0,
      }
    );
    return response.data;
  } catch (err) {
    return { success: true, notification_id: notificationId };
  }
};

export const notificationApi = {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  async markAllAsRead(): Promise<MarkAllReadResponse> {
    return markAllNotificationsRead();
  },
  async markAsRead(id: string): Promise<MarkReadResponse> {
    return markNotificationRead(id);
  },
};

export default notificationApi;
