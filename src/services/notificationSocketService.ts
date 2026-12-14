import { io, Socket } from 'socket.io-client';
import ENV from '../config/env';
import { NotificationItem, NotificationQueryParams, NotificationResponse } from '../types/notification';

export type NotificationSocketListener = (notification: NotificationItem) => void;
export type UnreadCountSocketListener = (count: number) => void;
export type MessageSocketListener = (message: any) => void;
export type ChatUnreadCountListener = (count: number) => void;

/**
 * Safely retrieve active token without statically importing store (prevents Jest ESM issues)
 */
const getActiveAuthToken = (): string | null => {
  try {
    const { store } = require('../store');
    return store.getState()?.auth?.token || null;
  } catch {
    return null;
  }
};

class NotificationSocketService {
  private socket: Socket | null = null;
  private isConnecting: boolean = false;
  private notificationListeners: Set<NotificationSocketListener> = new Set();
  private unreadCountListeners: Set<UnreadCountSocketListener> = new Set();
  private messageListeners: Set<MessageSocketListener> = new Set();
  private chatUnreadCountListeners: Set<ChatUnreadCountListener> = new Set();
  private cachedNotifications: NotificationItem[] = [];

  /**
   * Initializes and connects the Socket.IO client with active auth credentials.
   */
  public connect(): Socket | null {
    if (this.socket?.connected) {
      return this.socket;
    }

    if (this.isConnecting && this.socket) {
      return this.socket;
    }

    const token = getActiveAuthToken();
    const serverUrl = (ENV.API_HOST || 'http://163.128.208.107:8009').replace(/\/api\/?$/, '');

    try {
      this.isConnecting = true;
      this.socket = io(serverUrl, {
        transports: ['polling', 'websocket'],
        upgrade: false,
        auth: {
          token: token ? (token.startsWith('Bearer ') ? token : `Bearer ${token}`) : undefined,
        },
        query: {
          token: token || undefined,
        },
        extraHeaders: token
          ? {
              Authorization: token.startsWith('Bearer ') ? token : `Bearer ${token}`,
            }
          : undefined,
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 2000,
        timeout: 10000,
        autoConnect: true,
      });

      this.setupEventListeners();
      return this.socket;
    } catch (err) {
      console.warn('[NotificationSocket] Connection error:', err);
      this.isConnecting = false;
      return null;
    }
  }

  /**
   * Sets up incoming event listeners for real-time notification updates.
   */
  private setupEventListeners(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('[NotificationSocket] Connected successfully, socket ID:', this.socket?.id);
      this.isConnecting = false;

      const token = getActiveAuthToken();
      if (token) {
        this.socket?.emit('join_notifications', { token });
        this.socket?.emit('join', { room: 'notifications', token });
        this.socket?.emit('join_chat', { token });
        this.socket?.emit('join_messages', { token });
        this.socket?.emit('join_user', { token });
        this.socket?.emit('get_notifications', { page: 1, per_page: 20 });
      }
    });

    this.socket.on('connect_error', (error) => {
      console.warn('[NotificationSocket] Socket connect error:', error?.message || error);
      this.isConnecting = false;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('[NotificationSocket] Disconnected:', reason);
      this.isConnecting = false;
    });

    // Real-time notification events
    const notificationEvents = [
      'notification',
      'new_notification',
      'notification_received',
      'loads_notification',
      'load_notification',
      'payment_received',
      'quote_accepted',
      'new_load',
      'notifications_list',
      'initial_notifications',
    ];

    notificationEvents.forEach((eventName) => {
      this.socket?.on(eventName, (data: any) => {
        console.log(`[NotificationSocket] Event received [${eventName}]:`, data);

        if (Array.isArray(data)) {
          data.forEach((item) => {
            const norm = this.normalizeIncomingNotification(item);
            this.notifyListeners(norm);
            this.checkAndNotifyMessage(item);
          });
        } else if (data?.notifications && Array.isArray(data.notifications)) {
          data.notifications.forEach((item: any) => {
            const norm = this.normalizeIncomingNotification(item);
            this.notifyListeners(norm);
            this.checkAndNotifyMessage(item);
          });
        } else if (data) {
          const norm = this.normalizeIncomingNotification(data);
          this.notifyListeners(norm);
          this.checkAndNotifyMessage(data);
        }
      });
    });

    // Real-time chat & message events
    const messageEvents = [
      'new_message',
      'message',
      'chat_message',
      'receive_message',
      'message_received',
      'load_message',
      'chat:new_message',
      'new_chat_message',
      'quote_request',
      'counter_offer',
      'new_quote',
      'quote_received',
    ];

    messageEvents.forEach((eventName) => {
      this.socket?.on(eventName, (data: any) => {
        console.log(`[NotificationSocket] Real-time message event [${eventName}]:`, data);
        if (data) {
          this.notifyMessageListeners(data);
        }
      });
    });

    // Real-time notification unread count updates
    const countEvents = [
      'notification:count',
      'unread_count',
      'notifications_count',
      'unread_notifications_count',
    ];
    countEvents.forEach((eventName) => {
      this.socket?.on(eventName, (data: any) => {
        const count =
          typeof data === 'number'
            ? data
            : Number(data?.unread_count ?? data?.count ?? 0);
        this.unreadCountListeners.forEach((listener) => {
          try {
            listener(count);
          } catch (e) {
            console.error('[NotificationSocket] Error in unread listener:', e);
          }
        });
      });
    });

    // Real-time chat unread message count updates
    const chatCountEvents = [
      'unread_messages_count',
      'chat_unread_count',
      'chat:unread_count',
      'messages_count',
      'total_unread_messages',
    ];
    chatCountEvents.forEach((eventName) => {
      this.socket?.on(eventName, (data: any) => {
        const count =
          typeof data === 'number'
            ? data
            : Number(
                data?.unread_count ??
                data?.count ??
                data?.unread_messages_count ??
                data?.total_unread_count ??
                0
              );
        this.notifyChatUnreadCountListeners(count);
      });
    });
  }

  public getCachedNotifications(): NotificationItem[] {
    return [...this.cachedNotifications];
  }

  public getCachedUnreadCount(): number {
    return this.cachedNotifications.filter((n) => !n.is_read && !n.read).length;
  }

  private notifyListeners(notification: NotificationItem): void {
    // Add to cache
    const exists = this.cachedNotifications.some((n) => n.id === notification.id);
    if (!exists) {
      this.cachedNotifications = [notification, ...this.cachedNotifications];
    }

    this.notificationListeners.forEach((listener) => {
      try {
        listener(notification);
      } catch (e) {
        console.error('[NotificationSocket] Error in listener callback:', e);
      }
    });
  }

  private checkAndNotifyMessage(data: any): void {
    if (!data) return;
    const type = String(data?.type || data?.notification_type || data?.message_type || '').toLowerCase();
    if (
      type.includes('chat') ||
      type.includes('message') ||
      type.includes('quote') ||
      data?.load_id ||
      data?.message_type
    ) {
      this.notifyMessageListeners(data);
    }
  }

  private notifyMessageListeners(message: any): void {
    this.messageListeners.forEach((listener) => {
      try {
        listener(message);
      } catch (e) {
        console.error('[NotificationSocket] Error in message listener callback:', e);
      }
    });
  }

  private notifyChatUnreadCountListeners(count: number): void {
    this.chatUnreadCountListeners.forEach((listener) => {
      try {
        listener(count);
      } catch (e) {
        console.error('[NotificationSocket] Error in chat unread listener callback:', e);
      }
    });
  }

  /**
   * Normalizes incoming raw socket notification payloads.
   */
  public normalizeIncomingNotification(raw: any): NotificationItem {
    const id = raw?._id || raw?.id || raw?.notification_id || `socket-notif-${Date.now()}`;
    const rawType = raw?.notification_type || raw?.type || 'normal';

    return {
      id: String(id),
      _id: String(id),
      title:
        raw?.title ||
        raw?.header ||
        (rawType ? `${String(rawType).replace(/_/g, ' ').toUpperCase()}` : 'New Notification'),
      message: raw?.message || raw?.body || raw?.content || '',
      type: rawType,
      notification_type: rawType,
      is_read: Boolean(raw?.is_read || raw?.read),
      read: Boolean(raw?.is_read || raw?.read),
      created_at: raw?.created_at || raw?.createdAt || new Date().toISOString(),
      load_id: raw?.load_id || raw?.loadId || raw?.reference_id,
      shipment_id: raw?.shipment_id || raw?.shipmentId,
      quote_id: raw?.quote_id || raw?.quoteId,
      priority: raw?.priority || 'medium',
      action_url: raw?.action_url,
      ...raw,
    };
  }

  /**
   * Request notifications list via Socket.IO with callback promise.
   */
  public async fetchNotificationsViaSocket(params?: NotificationQueryParams): Promise<NotificationResponse | null> {
    const socket = this.connect();
    if (!socket) return null;

    return new Promise((resolve) => {
      const timeoutId = setTimeout(() => {
        resolve(null);
      }, 3000);

      socket.emit('get_notifications', params || { page: 1, per_page: 20 }, (response: any) => {
        clearTimeout(timeoutId);
        if (response && (response.notifications || Array.isArray(response))) {
          const items = Array.isArray(response) ? response : response.notifications;
          const notifications = items.map((item: any) => this.normalizeIncomingNotification(item));
          resolve({
            notifications,
            pagination: {
              page: Number(response?.page ?? 1),
              per_page: Number(response?.per_page ?? 20),
              total: Number(response?.total ?? notifications.length),
              total_pages: Number(response?.total_pages ?? 1),
              has_next_page: false,
            },
            unread_count: Number(
              response?.unread_count ?? notifications.filter((n: NotificationItem) => !n.is_read && !n.read).length
            ),
          });
        } else {
          resolve(null);
        }
      });
    });
  }

  /**
   * Subscribe to incoming notifications.
   */
  public onNotification(listener: NotificationSocketListener): () => void {
    this.notificationListeners.add(listener);
    if (!this.socket?.connected) {
      this.connect();
    }
    return () => {
      this.notificationListeners.delete(listener);
    };
  }

  /**
   * Subscribe to unread count changes.
   */
  public onUnreadCountChange(listener: UnreadCountSocketListener): () => void {
    this.unreadCountListeners.add(listener);
    if (!this.socket?.connected) {
      this.connect();
    }
    return () => {
      this.unreadCountListeners.delete(listener);
    };
  }

  /**
   * Subscribe to incoming real-time chat & load messages.
   */
  public onMessage(listener: MessageSocketListener): () => void {
    this.messageListeners.add(listener);
    if (!this.socket?.connected) {
      this.connect();
    }
    return () => {
      this.messageListeners.delete(listener);
    };
  }

  /**
   * Subscribe to chat unread message count changes.
   */
  public onChatUnreadCountChange(listener: ChatUnreadCountListener): () => void {
    this.chatUnreadCountListeners.add(listener);
    if (!this.socket?.connected) {
      this.connect();
    }
    return () => {
      this.chatUnreadCountListeners.delete(listener);
    };
  }

  /**
   * Emits mark a single notification as read via socket.
   */
  public emitMarkAsRead(notificationId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('mark_notification_read', {
        notification_id: notificationId,
        id: notificationId,
      });
      this.socket.emit('read_notification', {
        notification_id: notificationId,
      });
    }
  }

  /**
   * Emits mark all notifications as read via socket.
   */
  public emitMarkAllAsRead(): void {
    if (this.socket?.connected) {
      this.socket.emit('mark_all_read', {});
      this.socket.emit('read_all_notifications', {});
    }
  }

  /**
   * Disconnects the socket.
   */
  public disconnect(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
      this.isConnecting = false;
    }
  }

  public getSocket(): Socket | null {
    return this.socket;
  }
}

export const notificationSocketService = new NotificationSocketService();
export default notificationSocketService;
