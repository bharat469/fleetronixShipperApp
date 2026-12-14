jest.mock('socket.io-client', () => ({
  io: jest.fn(() => ({
    on: jest.fn(),
    emit: jest.fn(),
    disconnect: jest.fn(),
    removeAllListeners: jest.fn(),
    connected: true,
  })),
}));

jest.mock('../../../navigation/navigationRef', () => ({
  navigate: jest.fn(),
}));

jest.mock('../../../store', () => ({
  store: {
    getState: () => ({
      auth: { token: 'mock-token-123' },
    }),
  },
}));

import notificationSocketService from '../../../services/notificationSocketService';
import notificationService from '../../../services/notificationService';
import { navigate } from '../../../navigation/navigationRef';

describe('Message Notification & Real-Time Count Flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('notificationSocketService message listeners', () => {
    it('registers onMessage listener and triggers when message is received', () => {
      const listener = jest.fn();
      const unsubscribe = notificationSocketService.onMessage(listener);

      const mockMsg = {
        load_id: 'load-999',
        load_number: 'LD20261023',
        text: 'Hello, your quote is accepted!',
        from_company: 'Apex Logistics',
      };

      (notificationSocketService as any).notifyMessageListeners(mockMsg);

      expect(listener).toHaveBeenCalledWith(mockMsg);

      // Verify unsubscribe
      unsubscribe();
      (notificationSocketService as any).notifyMessageListeners(mockMsg);
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('registers onChatUnreadCountChange listener and triggers on count update', () => {
      const countListener = jest.fn();
      const unsubscribe = notificationSocketService.onChatUnreadCountChange(countListener);

      (notificationSocketService as any).notifyChatUnreadCountListeners(5);
      expect(countListener).toHaveBeenCalledWith(5);

      unsubscribe();
      (notificationSocketService as any).notifyChatUnreadCountListeners(7);
      expect(countListener).toHaveBeenCalledTimes(1);
    });

    it('identifies message-like notifications and dispatches to message listeners', () => {
      const messageListener = jest.fn();
      const unsubscribe = notificationSocketService.onMessage(messageListener);

      const chatNotif = {
        type: 'chat_message',
        load_id: 'load-888',
        message: 'New message from transporter',
      };

      (notificationSocketService as any).checkAndNotifyMessage(chatNotif);
      expect(messageListener).toHaveBeenCalledWith(chatNotif);

      unsubscribe();
    });
  });

  describe('notificationService presentIncomingMessage & actions', () => {
    it('presents incoming message with formatted title and payload', async () => {
      const showSpy = jest.spyOn(notificationService, 'showLocalNotification').mockResolvedValueOnce();

      await notificationService.presentIncomingMessage({
        load_id: 'load-777',
        load_number: 'LD777',
        from_company: 'FastTrack Fleet',
        text: 'Where is the pickup location?',
        quote_id: 'quote-123',
      });

      expect(showSpy).toHaveBeenCalledWith(
        'FastTrack Fleet • Load #LD777',
        'Where is the pickup location?',
        expect.objectContaining({
          load_id: 'load-777',
          quote_id: 'quote-123',
          type: 'chat_message',
        })
      );
    });

    it('navigates to LoadChat screen when a chat notification action is triggered', () => {
      notificationService.handleNotificationAction({
        load_id: 'load-555',
        quote_id: 'quote-456',
        company_name: 'Super Logistics',
      });

      expect(navigate).toHaveBeenCalledWith('LoadChat', {
        loadId: 'load-555',
        load_id: 'load-555',
        quoteId: 'quote-456',
        quote_id: 'quote-456',
        companyName: 'Super Logistics',
      });
    });

    it('navigates to Notifications screen when a general notification action is triggered without load_id', () => {
      notificationService.handleNotificationAction({
        notification_id: 'notif-123',
      });

      expect(navigate).toHaveBeenCalledWith('Notifications');
    });
  });
});
