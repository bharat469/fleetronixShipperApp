import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: any) => children,
}));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: jest.fn() }),
}));
jest.mock('../../../hooks/user/useUserRole', () => ({ useUserRole: () => 'transporter' }));

const mockOverview = {
  data: {
    items: [
      { _id: 'o', load_id: 'o', load_number: 'LD-O', status: 'open', unread_messages: 1 },
      { _id: 'n', load_id: 'n', load_number: 'LD-N', status: 'negotiating', unread_messages: 2 },
      { _id: 'a', load_id: 'a', load_number: 'LD-A', status: 'accepted', unread_messages: 4 },
    ],
  },
  isLoading: false,
  isError: false,
  isRefetching: false,
  refetch: jest.fn(),
};

jest.mock('../../../hooks/chat/useLoadsOverview', () => ({
  LOADS_OVERVIEW_QUERY_KEY: 'loads-overview',
  useLoadsOverview: () => mockOverview,
  getOverviewItemUnread: (item: any) =>
    jest.requireActual('../../../hooks/chat/useLoadsOverview').getOverviewItemUnread(item),
  isNegotiationChat: (item: any) =>
    jest.requireActual('../../../hooks/chat/useLoadsOverview').isNegotiationChat(item),
}));

import { ChatsScreen } from '../ChatsScreen';

const BADGE_KEY = ['loads-overview', 'badge-count'];

describe('Chats nav-bar badge when opening a chat', () => {
  let queryClient: QueryClient;
  let tree: any;

  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
    // Badge = open (1) + negotiating (2); accepted (4) excluded
    queryClient.setQueryData(BADGE_KEY, 3);
    queryClient.setQueryData(['loads-overview', { page: 1 }], { items: mockOverview.data.items });
    act(() => {
      tree = renderer.create(
        <QueryClientProvider client={queryClient}>
          <ChatsScreen />
        </QueryClientProvider>
      );
    });
  });

  afterEach(() => {
    act(() => tree.unmount());
    queryClient.clear();
  });

  const openChat = (loadNumber: string) => {
    const row = tree.root
      .findAll(
        (n: any) =>
          typeof n.props.onPress === 'function' &&
          n.findAllByType('Text' as any).some((t: any) => [].concat(t.props.children).flat(Infinity).join('') === loadNumber)
      )
      .pop();
    act(() => row.props.onPress());
  };

  it('keeps the badge a number and subtracts only a counted (negotiating) chat', () => {
    openChat('LD-N');
    expect(queryClient.getQueryData(BADGE_KEY)).toBe(1);
  });

  it('does not change the badge when opening an accepted chat', () => {
    openChat('LD-A');
    expect(queryClient.getQueryData(BADGE_KEY)).toBe(3);
  });

  it('clears unread_messages on the opened chat in the cached list', () => {
    openChat('LD-N');
    const list: any = queryClient.getQueryData(['loads-overview', { page: 1 }]);
    expect(list.items.find((i: any) => i.load_id === 'n').unread_messages).toBe(0);
  });
});
