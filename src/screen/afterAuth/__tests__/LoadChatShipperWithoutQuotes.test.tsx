import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { TextInput } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import LoadChatScreen from '../LoadChatScreen';

let mockParams: any = {};
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: jest.fn(), navigate: jest.fn(), canGoBack: () => true }),
  useRoute: () => ({ params: mockParams }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: any) => children,
}));
jest.mock('../../../store', () => ({
  useAppSelector: (selector: any) =>
    selector({ auth: { user: { user_id: 'shipper-1', first_name: 'Test', role: 'shipper' } } }),
}));
jest.mock('../../../hooks/user/useUserRole', () => ({ useUserRole: () => 'shipper' }));
jest.mock('../../../helpers/imagePickerHelper', () => ({}));
jest.mock('../../../api/loadsApi', () => ({
  getMessages: jest.fn(() => new Promise(() => {})),
  sendMessage: jest.fn(),
  respondToQuote: jest.fn(),
  respondToQuoteRequest: jest.fn(),
  setUserRole: jest.fn(),
  getUserRole: jest.fn(),
}));

const renderChat = (params: any) => {
  mockParams = { loadId: 'load-1', load_id: 'load-1', ...params };
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  // A load with no messages and no quotes yet
  queryClient.setQueryData(['load-chat', 'load-1'], { pages: [{ raw: null, messages: [], page: 1 }], pageParams: [1] });
  let tree: any;
  act(() => {
    tree = renderer.create(
      <QueryClientProvider client={queryClient}>
        <LoadChatScreen />
      </QueryClientProvider>
    );
  });
  return tree;
};

const hasNoQuotesScreen = (tree: any) =>
  tree.root.findAll((n: any) => n.props.testID === 'no-quotes-back-btn').length > 0;
const hasComposer = (tree: any) =>
  tree.root.findAllByType(TextInput).some((t: any) => t.props.placeholder !== 'Enter Search Text...');

describe('Shipper chat before any quote', () => {
  it('opens the normal chat with a message box when opened from Loads Requested', () => {
    const tree = renderChat({ allowChatWithoutQuotes: true });
    expect(hasNoQuotesScreen(tree)).toBe(false);
    expect(hasComposer(tree)).toBe(true);
  });

  it('keeps the existing "no quotes" screen from anywhere else', () => {
    const tree = renderChat({});
    expect(hasNoQuotesScreen(tree)).toBe(true);
    expect(hasComposer(tree)).toBe(false);
  });
});
