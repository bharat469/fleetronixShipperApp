import axiosClient from '../axiosClient';
import notificationApi, { getNotifications, markAllNotificationsRead, markNotificationRead } from '../notificationApi';
import { notificationKeys } from '../../hooks/notifications/notificationKeys';

jest.mock('../axiosClient', () => ({
  get: jest.fn(),
  post: jest.fn(),
}));

describe('notificationApi & notificationKeys', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('notificationKeys', () => {
    it('generates expected hierarchical query keys', () => {
      expect(notificationKeys.all).toEqual(['notifications']);
      expect(notificationKeys.lists()).toEqual(['notifications', 'list']);
      expect(
        notificationKeys.list({ page: 1, per_page: 20, sort_by: 'created_at', sort_order: 'desc' })
      ).toEqual([
        'notifications',
        'list',
        { page: 1, per_page: 20, sort_by: 'created_at', sort_order: 'desc' },
      ]);
      expect(notificationKeys.unreadCount()).toEqual(['notifications', 'unreadCount']);
    });
  });

  describe('notificationApi.getNotifications', () => {
    it('calls GET loads/notifications with correct parameters and normalizes response', async () => {
      const mockBackendResponse = {
        data: {
          success: true,
          message: 'Notifications retrieved',
          data: {
            notifications: [
              {
                _id: '6abe35986a8fdd30a448fb5f',
                action_url: '/loads/6a632c245d4af79025ade2ed',
                audience: 'user',
                created_at: 'Thu, 01 Oct 2026 10:27:36 GMT',
                is_read: false,
                message: 'INR 2,000.00 advance payment received for LD20260724003',
                notification_type: 'payment_received',
                priority: 'high',
                reference_id: '6a632c245d4af79025ade2ed',
                reference_type: 'load',
                title: '💰 Payment Received!',
                user_id: '6a5dac9d569c4b6fa1fcc8ad',
              },
            ],
            page: 1,
            per_page: 20,
            total: 1,
            unread_count: 1,
          },
        },
      };

      (axiosClient.get as jest.Mock).mockResolvedValueOnce(mockBackendResponse);

      const result = await getNotifications({
        page: 1,
        per_page: 20,
        sort_by: 'created_at',
        sort_order: 'desc',
      });

      expect(axiosClient.get).toHaveBeenCalledWith('loads/notifications', {
        params: {
          page: 1,
          per_page: 20,
          type: 'normal',
          sort_by: 'created_at',
          sort_order: 'desc',
        },
        validateStatus: expect.any(Function),
      });

      expect(result.data.notifications).toHaveLength(1);
      expect(result.data.notifications[0].id).toBe('6abe35986a8fdd30a448fb5f');
      expect(result.data.notifications[0].title).toBe('💰 Payment Received!');
      expect(result.data.notifications[0].is_read).toBe(false);
      expect(result.data.notifications[0].read).toBe(false);
      expect(result.data.notifications[0].load_id).toBe('6a632c245d4af79025ade2ed');
      expect(result.data.total).toBe(1);
      expect(result.data.unread_count).toBe(1);
    });

    it('handles flat array responses gracefully', async () => {
      const mockArrayResponse = {
        data: [
          {
            _id: 'notif-flat-1',
            header: 'Trip Completed',
            content: 'Shipment delivered safely.',
            read: true,
          },
        ],
      };

      (axiosClient.get as jest.Mock).mockResolvedValueOnce(mockArrayResponse);

      const result = await getNotifications();

      expect(axiosClient.get).toHaveBeenCalledWith('loads/notifications', {
        params: {
          page: 1,
          per_page: 20,
          type: 'normal',
        },
        validateStatus: expect.any(Function),
      });

      expect(result.data.notifications).toHaveLength(1);
      expect(result.data.notifications[0].id).toBe('notif-flat-1');
      expect(result.data.notifications[0].title).toBe('Trip Completed');
      expect(result.data.notifications[0].message).toBe('Shipment delivered safely.');
      expect(result.data.notifications[0].is_read).toBe(true);
    });
  });

  describe('notificationApi.markAsRead', () => {
    it('calls POST loads/notifications/{id}/read with encoded ID', async () => {
      const mockResponse = {
        data: {
          success: true,
          notification_id: '6abe35986a8fdd30a448fb5f',
        },
      };

      (axiosClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await markNotificationRead('6abe35986a8fdd30a448fb5f');

      expect(axiosClient.post).toHaveBeenCalledWith(
        'loads/notifications/6abe35986a8fdd30a448fb5f/read',
        {},
        {
          validateStatus: expect.any(Function),
        }
      );
      expect(result.success).toBe(true);
    });
  });

  describe('notificationApi.markAllAsRead', () => {
    it('calls POST loads/notifications/read-all', async () => {
      const mockResponse = {
        data: {
          success: true,
          modified_count: 5,
        },
      };

      (axiosClient.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await markAllNotificationsRead();

      expect(axiosClient.post).toHaveBeenCalledWith(
        'loads/notifications/read-all',
        {},
        {
          validateStatus: expect.any(Function),
        }
      );
      expect(result.success).toBe(true);
    });
  });
});

