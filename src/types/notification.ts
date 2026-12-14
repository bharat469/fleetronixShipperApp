/**
 * Notification Types and API contracts
 * Target Path: src/types/notification.ts
 */

export interface NotificationItem {
  id: string;
  _id?: string;
  title: string;
  body: string;
  message?: string;
  is_read: boolean;
  read?: boolean;
  notification_type: string;
  type?: string;
  created_at: string;
  updated_at: string;
  load_id?: string;
  trip_id?: string;
  shipment_id?: string;
  quote_id?: string;
  action_url?: string;
  priority?: string;
  data?: Record<string, any>;
  [key: string]: any;
}

export interface GetNotificationsResponse {
  success: boolean;
  message: string;
  data: {
    notifications: NotificationItem[];
    unread_count: number;
    total: number;
    page: number;
    per_page: number;
    total_pages: number;
  };
}

export interface GetNotificationsParams {
  page?: number;
  per_page?: number;
  type?: string;
  is_read?: boolean;
  notification_type?: string;
  sort_by?: string;
  sort_order?: string;
  [key: string]: any;
}

export type NotificationQueryParams = GetNotificationsParams;

export interface NotificationPagination {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  has_next_page?: boolean;
}

export interface NotificationResponse {
  notifications: NotificationItem[];
  pagination: NotificationPagination;
  unread_count?: number;
}

export interface MarkReadResponse {
  success?: boolean;
  message?: string;
  notification_id?: string;
  [key: string]: any;
}

export interface MarkAllReadResponse {
  success?: boolean;
  message?: string;
  modified_count?: number;
  [key: string]: any;
}
