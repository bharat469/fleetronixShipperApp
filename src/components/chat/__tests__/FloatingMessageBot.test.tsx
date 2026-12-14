import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import FloatingMessageBot from '../FloatingMessageBot';
import { LOADS_OVERVIEW_QUERY_KEY } from '../../../hooks/chat/useLoadsOverview';

// Mock navigation
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
  }),
}));

jest.mock('../../../helpers/imagePickerHelper', () => ({
  openCamera: jest.fn(),
  openGallery: jest.fn(),
  openDocumentPicker: jest.fn(),
}));

// Mock Redux store
jest.mock('../../../store', () => ({
  useAppSelector: (selector: any) =>
    selector({
      auth: {
        token: 'test-token',
        isAuthenticated: true,
        user: { id: 'u-1', role: 'shipper' },
      },
    }),
}));

// Mock loadsApi
jest.mock('../../../api/loadsApi', () => ({
  getLoadsOverview: jest.fn().mockResolvedValue({
    total_unread_count: 0,
    items: [],
  }),
}));

describe('FloatingMessageBot Component', () => {
  let queryClient: QueryClient;
  let currentTree: any = null;

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 0, refetchInterval: false },
      },
    });
  });

  afterEach(() => {
    if (currentTree) {
      act(() => {
        currentTree.unmount();
      });
      currentTree = null;
    }
    queryClient.clear();
  });

  const renderComponent = () => {
    act(() => {
      currentTree = renderer.create(
        <QueryClientProvider client={queryClient}>
          <FloatingMessageBot />
        </QueryClientProvider>
      );
    });
    return currentTree;
  };

  it('renders Messages label and bot icon without badge when unread count is 0', () => {
    queryClient.setQueryData([LOADS_OVERVIEW_QUERY_KEY, 'badge-count'], 0);

    const tree = renderComponent();
    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('Messages');

    // Badge should not be rendered
    const badge = tree.root.findAllByProps({ testID: 'floating-bot-unread-badge' });
    expect(badge).toHaveLength(0);
  });

  it('displays accurate unread count badge when unread messages exist', () => {
    queryClient.setQueryData([LOADS_OVERVIEW_QUERY_KEY, 'badge-count'], 7);

    const tree = renderComponent();
    const badge = tree.root.findByProps({ testID: 'floating-bot-unread-badge' });
    expect(badge).toBeTruthy();

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');
    expect(textContents).toContain('7');
  });

  it('displays 99+ when unread messages exceed 99', () => {
    queryClient.setQueryData([LOADS_OVERVIEW_QUERY_KEY, 'badge-count'], 105);

    const tree = renderComponent();
    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');
    expect(textContents).toContain('99+');
  });

  it('navigates to Chats screen when pressed', () => {
    const tree = renderComponent();
    const button = tree.root.findByProps({ testID: 'floating-message-bot' });

    act(() => {
      button.props.onPress();
    });

    expect(mockNavigate).toHaveBeenCalledWith('Chats');
  });
});
