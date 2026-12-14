import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useUnreadMessageCount } from '../useUnreadMessageCount';
import loadsApi from '../../../api/loadsApi';
import { LOADS_OVERVIEW_QUERY_KEY } from '../useLoadsOverview';

let mockAuthState = {
  token: 'valid-token',
  isAuthenticated: true,
};

jest.mock('../../../helpers/imagePickerHelper', () => ({
  openCamera: jest.fn(),
  openGallery: jest.fn(),
  openDocumentPicker: jest.fn(),
}));

jest.mock('../../../store', () => ({
  useAppSelector: (selector: any) =>
    selector({
      auth: mockAuthState,
    }),
}));

jest.mock('../../../api/loadsApi', () => ({
  getLoadsOverview: jest.fn(),
}));

const TestComponent = () => {
  const count = useUnreadMessageCount();
  return <Text testID="count-text">{String(count)}</Text>;
};

describe('useUnreadMessageCount', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthState = {
      token: 'valid-token',
      isAuthenticated: true,
    };
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 0, refetchInterval: false },
      },
    });
  });

  let currentTree: any = null;

  afterEach(() => {
    if (currentTree) {
      act(() => {
        currentTree.unmount();
      });
      currentTree = null;
    }
    queryClient.clear();
  });

  const renderHookComponent = () => {
    act(() => {
      currentTree = renderer.create(
        <QueryClientProvider client={queryClient}>
          <TestComponent />
        </QueryClientProvider>
      );
    });
    return currentTree;
  };

  it('returns cached badge count immediately if present in query cache', () => {
    queryClient.setQueryData([LOADS_OVERVIEW_QUERY_KEY, 'badge-count'], 14);

    const tree = renderHookComponent();
    const textNode = tree.root.findByProps({ testID: 'count-text' });
    expect(textNode.props.children).toBe('14');
  });

  it('fetches from API when cache is empty and counts only open + negotiating chats', async () => {
    // Shape of GET /api/loads/overview: per-chat unread_messages and load status
    (loadsApi.getLoadsOverview as jest.Mock).mockResolvedValueOnce({
      data: [
        { load_number: 'L1', status: 'open', unread_messages: 1 },
        { load_number: 'L2', status: 'negotiating', unread_messages: 2 },
        { load_number: 'L3', status: 'accepted', unread_messages: 3 },
        { load_number: 'L4', status: 'completed', unread_messages: 9 },
      ],
      unread_total: 15,
    });

    const tree = renderHookComponent();

    // Let React Query resolve the fetch and publish the result
    for (let i = 0; i < 10 && tree.root.findByType(Text).props.children !== '3'; i++) {
      await act(async () => {
        await new Promise<void>((resolve) => setTimeout(() => resolve(), 10));
      });
    }

    expect(loadsApi.getLoadsOverview).toHaveBeenCalledWith({
      page: 1,
      per_page: 100,
      sort_order: 'desc',
    });
    const textNode = tree.root.findByType(Text);
    expect(textNode.props.children).toBe('3');
  });

  it('returns 0 when user is not authenticated', () => {
    mockAuthState = {
      token: '',
      isAuthenticated: false,
    };

    queryClient.setQueryData([LOADS_OVERVIEW_QUERY_KEY, 'badge-count'], 20);

    const tree = renderHookComponent();
    const textNode = tree.root.findByProps({ testID: 'count-text' });
    expect(textNode.props.children).toBe('0');
  });
});
