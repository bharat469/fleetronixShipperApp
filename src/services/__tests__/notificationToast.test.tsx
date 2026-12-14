import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../../navigation/navigationRef', () => ({ navigate: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

import notificationService from '../notificationService';
import toastBus from '../toastBus';
import NotificationToastHost from '../../components/common/NotificationToastHost';

const nowIso = () => new Date().toISOString();

describe('notification toasts (no Notifee installed)', () => {
  let shown: any[];
  let unsubscribe: () => void;

  beforeEach(() => {
    shown = [];
    unsubscribe = toastBus.subscribe((t) => shown.push(t));
  });
  afterEach(() => unsubscribe());

  it('shows a toast for a new notification even without load_id (e.g. quote request)', async () => {
    await notificationService.presentIncomingNotification({
      id: 'n-1',
      title: 'New Quote Request',
      message: 'Shipper requested a quote',
      is_read: false,
      created_at: nowIso(),
    } as any);
    expect(shown).toHaveLength(1);
    expect(shown[0]).toMatchObject({ title: 'New Quote Request', body: 'Shipper requested a quote' });
    expect(typeof shown[0].onPress).toBe('function');
  });

  it('shows the same notification only once even if several listeners deliver it', async () => {
    const item = { id: 'n-2', title: 'Trip Assigned', message: 'x', is_read: false, created_at: nowIso() } as any;
    await notificationService.presentIncomingNotification(item);
    await notificationService.presentIncomingNotification(item);
    await notificationService.presentIncomingNotification(item);
    expect(shown).toHaveLength(1);
  });

  it('does not pop up history replayed on connect or already-read items', async () => {
    await notificationService.presentIncomingNotification({
      id: 'old-1',
      title: 'Old',
      message: 'from yesterday',
      is_read: false,
      created_at: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    } as any);
    await notificationService.presentIncomingNotification({
      id: 'read-1',
      title: 'Read',
      message: 'seen',
      is_read: true,
      created_at: nowIso(),
    } as any);
    expect(shown).toHaveLength(0);
  });

  it('shows incoming chat messages once', async () => {
    const msg = { _id: 'm-1', text: 'Counter offer 2000', from_company: 'Acme', load_id: 'L1', created_at: nowIso() };
    await notificationService.presentIncomingMessage(msg);
    await notificationService.presentIncomingMessage(msg);
    expect(shown).toHaveLength(1);
    expect(shown[0].body).toBe('Counter offer 2000');
  });
});

describe('NotificationToastHost', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const textOf = (tree: any) =>
    tree.root.findAllByType('Text' as any).map((n: any) => n.props.children).flat(Infinity).join(' ');

  it('renders a published toast, opens it on tap, and auto-hides after a few seconds', () => {
    const onPress = jest.fn();
    let tree: any;
    act(() => {
      tree = renderer.create(<NotificationToastHost />);
    });
    expect(tree.root.findAllByProps({ testID: 'notification-toast' })).toHaveLength(0);

    act(() => toastBus.show({ id: 't1', title: 'Quote Accepted', body: 'Load #123', onPress }));
    expect(textOf(tree)).toContain('Quote Accepted');

    act(() => tree.root.findAllByProps({ testID: 'notification-toast' })[0].props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);

    act(() => toastBus.show({ id: 't2', title: 'Payment Received' }));
    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(tree.root.findAllByProps({ testID: 'notification-toast' })).toHaveLength(0);
  });
});
