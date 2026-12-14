import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: any) => children,
}));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: jest.fn() }),
}));
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ setQueriesData: jest.fn(), setQueryData: jest.fn() }),
}));
jest.mock('../../../hooks/user/useUserRole', () => ({ useUserRole: () => 'transporter' }));

// GET /api/loads/overview items (trimmed): status + per-chat unread_messages
const mockOverview = {
  data: {
    items: [
      { _id: 'a', load_id: 'a', load_number: 'LD-A', status: 'open', unread_messages: 1 },
      { _id: 'b', load_id: 'b', load_number: 'LD-B', status: 'open', unread_messages: 0 },
      { _id: 'c', load_id: 'c', load_number: 'LD-C', status: 'negotiating', unread_messages: 2 },
      { _id: 'd', load_id: 'd', load_number: 'LD-D', status: 'accepted', unread_messages: 3 },
      { _id: 'e', load_id: 'e', load_number: 'LD-E', status: 'completed', unread_messages: 9 },
    ],
  },
  isLoading: false,
  isError: false,
  isRefetching: false,
  refetch: jest.fn(),
};

// Real helpers, loaded lazily (useLoadsOverview <-> useUnreadMessageCount import each other)
jest.mock('../../../hooks/chat/useLoadsOverview', () => ({
  LOADS_OVERVIEW_QUERY_KEY: 'loads-overview',
  useLoadsOverview: () => mockOverview,
  getOverviewItemUnread: (item: any) =>
    jest.requireActual('../../../hooks/chat/useLoadsOverview').getOverviewItemUnread(item),
  isNegotiationChat: (item: any) =>
    jest.requireActual('../../../hooks/chat/useLoadsOverview').isNegotiationChat(item),
}));

import { ChatsScreen } from '../ChatsScreen';

const textsOf = (tree: any): string[] =>
  tree.root.findAllByType('Text' as any).map((n: any) => [].concat(n.props.children).flat(Infinity).join(''));

const visibleLoads = (tree: any) => textsOf(tree).filter((t) => t.startsWith('LD-'));

describe('ChatsScreen filters and counts', () => {
  let tree: any;
  beforeEach(() => {
    act(() => {
      tree = renderer.create(<ChatsScreen />);
    });
  });

  it('shows All · Open · Negotiation · Accepted with chat counts (completed only under All)', () => {
    const texts = textsOf(tree);
    expect(texts).toContain('All (5)');
    expect(texts).toContain('Open (2)');
    expect(texts).toContain('Negotiation (1)');
    expect(texts).toContain('Accepted (1)');
  });

  it('header unread badge counts only open + negotiating chats', () => {
    const badge = tree.root.findAllByProps({ testID: 'chats-unread-badge' })[0];
    const text = badge.findAllByType('Text' as any)[0].props.children;
    expect(String(text)).toBe('3'); // 1 (open) + 2 (negotiating); accepted 3 and completed 9 excluded
  });

  it('filters the list by chat status', () => {
    const press = (key: string) =>
      act(() => tree.root.findAllByProps({ testID: `chat-filter-${key}` })[0].props.onPress());

    press('open');
    expect(visibleLoads(tree).sort()).toEqual(['LD-A', 'LD-B']);
    press('negotiating');
    expect(visibleLoads(tree)).toEqual(['LD-C']);
    press('accepted');
    expect(visibleLoads(tree)).toEqual(['LD-D']);
    press('all');
    expect(visibleLoads(tree).sort()).toEqual(['LD-A', 'LD-B', 'LD-C', 'LD-D', 'LD-E']);
  });
});
