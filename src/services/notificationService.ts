import { Platform, Vibration } from 'react-native';
import { NotificationItem } from '../types/notification';
import { navigate } from '../navigation/navigationRef';
import toastBus from './toastBus';

// Items created before this session started are history (e.g. the list the socket
// replays on connect) and must not pop up. Small allowance for device/server clock skew.
const SESSION_STARTED_AT = Date.now();
const CLOCK_SKEW_MS = 60 * 1000;

const isFromBeforeSession = (createdAt?: string): boolean => {
  if (!createdAt) return false;
  const time = new Date(createdAt).getTime();
  return !isNaN(time) && time < SESSION_STARTED_AT - CLOCK_SKEW_MS;
};

/**
 * Safely access Notifee if available
 */
const getNotifee = () => {
  try {
    return require('@notifee/react-native').default || require('@notifee/react-native');
  } catch {
    return null;
  }
};

/**
 * Safely access Firebase Messaging if available
 */
const getFirebaseMessaging = () => {
  try {
    return require('@react-native-firebase/messaging').default || require('@react-native-firebase/messaging');
  } catch {
    return null;
  }
};

/**
 * Safely access ReactNativeBlobUtil
 */
const getBlobUtil = () => {
  try {
    return require('react-native-blob-util').default || require('react-native-blob-util');
  } catch {
    return null;
  }
};

/**
 * NotificationService
 * 
 * Handles local push notifications, notification channels, foreground events,
 * and opening document/PDF attachments.
 */
class NotificationService {
  private isInitialized: boolean = false;
  // useNotificationSocket is mounted in several places, so each event can arrive more than once
  private presentedIds: Set<string> = new Set();

  /** True the first time an id is seen; items without an id are always shown */
  private markPresented(id?: string): boolean {
    if (!id) return true;
    if (this.presentedIds.has(id)) return false;
    this.presentedIds.add(id);
    return true;
  }

  /**
   * Initialize notification channels (Required for Android)
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    const notifee = getNotifee();
    if (notifee) {
      try {
        const AndroidImportance = notifee.AndroidImportance || { HIGH: 4 };
        await notifee.createChannel({
          id: 'high_importance_channel',
          name: 'High Importance Notifications',
          importance: AndroidImportance.HIGH,
          sound: 'default',
          vibration: true,
        });

        // Handle foreground notification clicks
        const EventType = notifee.EventType || { PRESS: 1 };
        notifee.onForegroundEvent(({ type, detail }: any) => {
          if (type === EventType.PRESS) {
            console.log('[NotificationService] User pressed notification in foreground', detail?.notification);
            this.handleNotificationAction(detail?.notification?.data);
          }
        });
      } catch (err) {
        console.warn('[NotificationService] Notifee channel creation error:', err);
      }
    }

    this.isInitialized = true;
  }

  /**
   * Setup FCM listeners (if Firebase is linked)
   */
  async setupFCM(): Promise<(() => void) | undefined> {
    const messaging = getFirebaseMessaging();
    const notifee = getNotifee();

    if (!messaging) {
      console.log('[NotificationService] Firebase Messaging module not linked; using Socket.IO real-time notifications');
      return undefined;
    }

    try {
      // 1. Request permission
      const messagingInstance = typeof messaging === 'function' ? messaging() : messaging;
      const requestPermissionFn = messaging.requestPermission || messagingInstance.requestPermission;
      if (requestPermissionFn) {
        const authStatus = await requestPermissionFn(messagingInstance);
        const AuthorizationStatus = messaging.AuthorizationStatus || { AUTHORIZED: 1, PROVISIONAL: 2 };
        const enabled =
          authStatus === AuthorizationStatus.AUTHORIZED ||
          authStatus === AuthorizationStatus.PROVISIONAL;

        if (notifee && typeof notifee.requestPermission === 'function') {
          await notifee.requestPermission();
        }

        if (!enabled) {
          console.log('[NotificationService] Notification permission denied');
          return undefined;
        }
      }

      // 2. Handle foreground messages
      const onMessageFn = messaging.onMessage || messagingInstance.onMessage;
      let unsubscribe: (() => void) | undefined;

      if (onMessageFn) {
        unsubscribe = onMessageFn(messagingInstance, async (remoteMessage: any) => {
          console.log('[NotificationService] Foreground FCM message received:', remoteMessage);
          const { notification, data } = remoteMessage || {};
          await this.showLocalNotification(
            String(notification?.title || data?.title || 'New Notification'),
            String(notification?.body || data?.body || data?.message || ''),
            data
          );
        });
      }

      // 3. Handle notification clicks (background/quit state)
      const onNotificationOpenedAppFn = messaging.onNotificationOpenedApp || messagingInstance.onNotificationOpenedApp;
      if (onNotificationOpenedAppFn) {
        onNotificationOpenedAppFn(messagingInstance, (remoteMessage: any) => {
          console.log('[NotificationService] Notification caused app to open from background:', remoteMessage);
          this.handleNotificationAction(remoteMessage?.data);
        });
      }

      const getInitialNotificationFn = messaging.getInitialNotification || messagingInstance.getInitialNotification;
      if (getInitialNotificationFn) {
        getInitialNotificationFn(messagingInstance).then((remoteMessage: any) => {
          if (remoteMessage) {
            console.log('[NotificationService] Notification caused app to open from quit state:', remoteMessage);
            this.handleNotificationAction(remoteMessage?.data);
          }
        });
      }

      return unsubscribe;
    } catch (err) {
      console.warn('[NotificationService] FCM setup error:', err);
      return undefined;
    }
  }

  /**
   * Display a local heads-up notification immediately
   */
  async showLocalNotification(title: string, body: string, data?: any): Promise<void> {
    const notifee = getNotifee();

    if (notifee && typeof notifee.displayNotification === 'function') {
      try {
        const AndroidImportance = notifee.AndroidImportance || { HIGH: 4 };
        await notifee.displayNotification({
          title,
          body,
          data: data || {},
          android: {
            channelId: 'high_importance_channel',
            importance: AndroidImportance.HIGH,
            smallIcon: 'ic_launcher',
            color: '#DC2626', // Primary Red app color
            pressAction: {
              id: 'default',
              launchActivity: 'default',
            },
          },
        });
        return;
      } catch (err) {
        console.warn('[NotificationService] Notifee display error:', err);
      }
    }

    // Fallback when Notifee native module is unavailable:
    // 1. Vibrate device so user is notified physically
    try {
      Vibration.vibrate(400);
    } catch {
      // Ignore vibration error on unsupported platforms
    }

    console.log(`[NotificationService] Heads-up notification: [${title}] ${body}`);

    // 2. Show every notification as an in-app toast; tapping opens it like a push notification
    toastBus.show({
      id: String(data?.id || `${Date.now()}-${title}`),
      title,
      body,
      onPress: data ? () => this.handleNotificationAction(data) : undefined,
    });
  }

  /**
   * Present an incoming Socket.IO notification as a local push notification
   */
  async presentIncomingNotification(item: NotificationItem): Promise<void> {
    if (item.is_read || item.read || isFromBeforeSession(item.created_at)) return;
    if (!this.markPresented(String(item.id || item._id || ''))) return;
    await this.initialize();
    await this.showLocalNotification(
      item.title || 'Fleetronix Notification',
      item.message || '',
      {
        id: item.id || item._id,
        load_id: item.load_id,
        shipment_id: item.shipment_id,
        quote_id: item.quote_id,
        action_url: item.action_url,
        filePath: item.data?.filePath || item.metadata?.filePath,
      }
    );
  }

  /**
   * Present an incoming chat message as a heads-up notification with action to open LoadChat
   */
  async presentIncomingMessage(message: any): Promise<void> {
    if (message?.is_read || message?.read || isFromBeforeSession(message?.created_at)) return;
    if (!this.markPresented(`msg:${message?._id || message?.id || message?.message_id || ''}`.replace(/^msg:$/, ''))) {
      return;
    }
    await this.initialize();

    const sender =
      message.from_company ||
      message.from_role ||
      message.sender_name ||
      message.company_name ||
      'New Message';
    const text =
      message.text ||
      message.message ||
      message.content ||
      (message.message_type === 'quote'
        ? 'Sent a quote'
        : message.message_type === 'counter_offer'
        ? 'Sent a counter-offer'
        : message.message_type === 'quote_request'
        ? 'Requested a quote'
        : 'New message received');
    const loadId = message.load_id || message.loadId;

    const title = loadId
      ? `${sender} • Load #${message.load_number || String(loadId).slice(-6)}`
      : sender;

    await this.showLocalNotification(title, text, {
      load_id: loadId,
      loadId: loadId,
      quote_id: message.quote_id || message.quoteId,
      company_name: sender,
      type: 'chat_message',
    });
  }

  /**
   * Action handler when notification is tapped:
   * Opens downloaded PDF file with ReactNativeBlobUtil or navigates.
   */
  handleNotificationAction(data?: any): void {
    if (!data) return;

    const filePath = data?.filePath || data?.file_path;
    if (filePath && Platform.OS === 'android') {
      try {
        const blobUtil = getBlobUtil();
        if (blobUtil && blobUtil.android && typeof blobUtil.android.actionViewIntent === 'function') {
          console.log('[NotificationService] Opening downloaded PDF via actionViewIntent:', filePath);
          blobUtil.android.actionViewIntent(String(filePath), 'application/pdf');
          return;
        }
      } catch (err) {
        console.error('[NotificationService] Failed to open PDF from notification action:', err);
      }
    }

    const loadId = data?.load_id || data?.loadId;
    if (loadId) {
      navigate('LoadChat', {
        loadId: String(loadId),
        load_id: String(loadId),
        quoteId: data.quote_id,
        quote_id: data.quote_id,
        companyName: data.company_name || data.sender_name || 'Load Chat',
      });
      return;
    }

    if (data?.notification_id || data?.id) {
      navigate('Notifications');
    }
  }

  /**
   * Cleanup
   */
  stop(): void {
    console.log('[NotificationService] Stop called');
  }
}

export const notificationService = new NotificationService();
export default notificationService;
