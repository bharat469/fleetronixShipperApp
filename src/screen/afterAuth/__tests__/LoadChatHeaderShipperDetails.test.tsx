import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import LoadChatScreen from '../LoadChatScreen';
import { extractMessagesList } from '../../../hooks/chat/useLoadChat';

let mockRole = 'transporter';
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
  useAppSelector: (selector: any) => selector({ auth: { user: { user_id: 'user-1', first_name: 'T', role: mockRole } } }),
}));
jest.mock('../../../hooks/user/useUserRole', () => ({ useUserRole: () => mockRole }));
jest.mock('../../../helpers/imagePickerHelper', () => ({}));
jest.mock('../../../api/loadsApi', () => ({
  getMessages: jest.fn(() => new Promise(() => {})),
  sendMessage: jest.fn(),
  respondToQuote: jest.fn(),
  respondToQuoteRequest: jest.fn(),
  setUserRole: jest.fn(),
  getUserRole: jest.fn(),
}));

// GET /loads/{id}/messages data.result: the shipper's quote request (shape from the live API)
const messages = [
  {
    _id: 'm1',
    message_type: 'quote_request',
    from_role: 'shipper',
    from_company: 'Local Aggregators',
    to_role: 'transporter',
    to_company: 'Maersk Pvt Ltd',
    shipper_rating: { average: 4.8, count: 5 },
    transporter_rating: { overall: { average: 4.22, count: 23 } },
    quote_request_id: 'qr-1',
    quote_request_data: { load_number: 'LD1', source_city: 'Solapur', destination_city: 'Solan' },
    text: 'Quote Request [LD1]',
  },
  // the transporter has already quoted, so the shipper view is the normal chat
  {
    _id: 'm2',
    message_type: 'quote_response',
    from_role: 'transporter',
    from_company: 'Maersk Pvt Ltd',
    to_role: 'shipper',
    quote_data: { quote_id: 'q-1', quote_number: 'QT1', fleet_rent: 1000, total: 1000 },
    text: 'Quote Submitted',
  },
];

const renderChat = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(['load-chat', 'load-1'], {
    pages: [{ raw: null, messages: extractMessagesList(messages as any), page: 1 }],
    pageParams: [1],
  });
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

const byId = (tree: any, id: string) => tree.root.findAll((n: any) => n.props.testID === id && n.type === Text)[0];
const allText = (tree: any) =>
  tree.root
    .findAllByType(Text)
    .map((t: any) => [].concat(t.props.children).filter((c: any) => typeof c === 'string' || typeof c === 'number').join(''))
    .join(' | ');

describe('TRP-36: top of the chat shows the shipper for a transporter', () => {
  it('shows the shipper company, contact and shipper rating, not the transporter’s own details', () => {
    mockRole = 'transporter';
    // LoadsScreen passes the transporter's own company as companyName
    mockParams = {
      loadId: 'load-1',
      load_id: 'load-1',
      companyName: 'Maersk Pvt Ltd',
      shipperCompanyName: 'Local Aggregators',
      shipperContactName: 'Vaishali Chandna',
    };
    const tree = renderChat();
    expect([].concat(byId(tree, 'chat-header-name').props.children).join('')).toBe('Local Aggregators');
    const text = allText(tree);
    expect(text).toContain('Vaishali Chandna');
    expect(text).toContain('4.8');
    expect(text).toContain('(5 ratings)');
    // the transporter-style highlights and default 4.3 rating are gone
    expect(text).not.toContain('consignment delivered');
    expect(text).not.toContain('on time delivery');
    expect(text).not.toContain('4.3');
    expect(text).not.toContain('4.2');
  });

  it('uses the shipper from the messages when opened from elsewhere (no shipper params)', () => {
    mockRole = 'transporter';
    mockParams = { loadId: 'load-1', load_id: 'load-1', companyName: 'Maersk Pvt Ltd' };
    const tree = renderChat();
    expect([].concat(byId(tree, 'chat-header-name').props.children).join('')).toBe('Local Aggregators');
  });

  it('shipper view is unchanged', () => {
    mockRole = 'shipper';
    mockParams = { loadId: 'load-1', load_id: 'load-1', companyName: 'Maersk Pvt Ltd' };
    const tree = renderChat();
    expect([].concat(byId(tree, 'chat-header-name').props.children).join('')).toBe('Maersk Pvt Ltd');
    expect(allText(tree)).toContain('consignment delivered');
  });
});
