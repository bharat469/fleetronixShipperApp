import { notificationKeys } from '../notificationKeys';

describe('notificationKeys query key factory', () => {
  it('generates consistent keys', () => {
    expect(notificationKeys.all).toEqual(['notifications']);
    expect(notificationKeys.lists()).toEqual(['notifications', 'list']);
    expect(notificationKeys.list({ page: 1, per_page: 20 })).toEqual([
      'notifications',
      'list',
      { page: 1, per_page: 20 },
    ]);
    expect(notificationKeys.unreadCount()).toEqual(['notifications', 'unreadCount']);
  });
});
