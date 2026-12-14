import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import LoadChatScreen from '../LoadChatScreen';
import { extractMessagesList } from '../../../hooks/chat/useLoadChat';

const LOAD_ID = 'load-1';
let mockRole = 'shipper';

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: jest.fn(), navigate: jest.fn() }),
  useRoute: () => ({ params: { loadId: 'load-1', load_id: 'load-1' } }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: any) => children,
}));
jest.mock('../../../store', () => ({
  useAppSelector: (selector: any) =>
    selector({
      auth: { user: { user_id: 'user-1', first_name: 'Test', role: mockRole } },
    }),
}));
jest.mock('../../../hooks/user/useUserRole', () => ({
  useUserRole: () => mockRole,
}));
jest.mock('../../../helpers/imagePickerHelper', () => ({}));
jest.mock('../../../api/loadsApi', () => ({
  getMessages: jest.fn(() => new Promise(() => {})),
  sendMessage: jest.fn(),
  respondToQuote: jest.fn(),
  respondToQuoteRequest: jest.fn(),
  setUserRole: jest.fn(),
  getUserRole: jest.fn(),
}));

// GET /loads/{id}/messages data.result (shape from the live API): a text-only quote, then counters
const textQuoteNegotiation = [
  {
    _id: 'm1',
    message_type: 'quote',
    from_role: 'transporter',
    to_role: 'shipper',
    quote_id: 'q-1',
    quote_data: {
      quote_number: 'QT0',
      total_amount: 5000.0,
      advance_amount: 1500.0,
      remark: '',
    },
    text: 'Quote Submitted: INR 5000.00',
  },
  {
    _id: 'm2',
    message_type: 'counter_offer',
    status: 'counter_offered',
    counter_quote_id: 'c-1',
    text: '💰 Counter Offer: INR 35000.00',
  },
  {
    _id: 'm3',
    message_type: 'counter_offer',
    status: 'counter_offered',
    counter_quote_id: 'c-2',
    text: '💰 Counter Offer: INR 4000.00',
  },
  {
    _id: 'm4',
    message_type: 'counter_offer',
    status: 'accepted',
    counter_quote_id: 'c-3',
    text: '💰 Counter Offer: INR 100000.00',
  },
  {
    _id: 'm5',
    message_type: 'system',
    status: 'Accepted',
    text: 'Counter offer accepted. Please proceed with payment to confirm booking.',
  },
];

// A breakdown quote, then counters; the middle one is not the accepted one
const breakdownQuoteNegotiation = [
  {
    _id: 'm1',
    message_type: 'quote_response',
    from_role: 'transporter',
    to_role: 'shipper',
    status: 'counter_offered',
    quote_data: {
      quote_id: 'q-2',
      quote_number: 'QT1',
      fleet_rent: 12000,
      toll: 2000,
      driver: 1500,
      taxes: 850,
      total: 16350,
    },
    text: '💰 Quote Submitted',
  },
  {
    _id: 'm2',
    message_type: 'counter_offer',
    status: 'counter_offered',
    counter_quote_id: 'c-1',
    text: '💰 Counter Offer: INR 15000.00',
  },
  {
    _id: 'm3',
    message_type: 'counter_offer',
    status: 'accepted',
    counter_quote_id: 'c-2',
    text: '💰 Counter Offer: INR 16000.00',
  },
];

const renderChat = (raw: any[]) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  queryClient.setQueryData(['load-chat', LOAD_ID], {
    pages: [{ raw: null, messages: extractMessagesList(raw as any), page: 1 }],
    pageParams: [1],
  });
  let tree: any;
  act(() => {
    tree = renderer.create(
      <QueryClientProvider client={queryClient}>
        <LoadChatScreen />
      </QueryClientProvider>,
    );
  });
  return tree;
};

const counterLabels = (tree: any): string[] =>
  tree.root
    .findAllByType(Text)
    .map((t: any) =>
      []
        .concat(t.props.children)
        .filter((c: any) => typeof c !== 'object')
        .join(''),
    )
    .filter((s: string) => s.startsWith('Counter: '));

describe('Shipper chat: quote card counter is the last accepted amount', () => {
  beforeEach(() => {
    mockRole = 'shipper';
  });

  it('shows the accepted counter, not the first quoted amount from the quote text', () => {
    const labels = counterLabels(renderChat(textQuoteNegotiation));
    expect(labels.length).toBeGreaterThan(0);
    labels.forEach(l => expect(l).toBe('Counter: ₹1,00,000'));
  });

  it('picks the accepted counter over earlier counters for a breakdown quote', () => {
    const labels = counterLabels(renderChat(breakdownQuoteNegotiation));
    expect(labels.length).toBeGreaterThan(0);
    labels.forEach(l => expect(l).toBe('Counter: ₹16,000'));
  });

  it('falls back to the latest counter while nothing is accepted yet', () => {
    const pending = textQuoteNegotiation.slice(0, 3);
    const labels = counterLabels(renderChat(pending));
    expect(labels.length).toBeGreaterThan(0);
    labels.forEach(l => expect(l).toBe('Counter: ₹4,000'));
  });
});

describe('Transporter chat is unchanged', () => {
  it('keeps the existing counter shown on the quote card', () => {
    mockRole = 'transporter';
    const labels = counterLabels(renderChat(textQuoteNegotiation));
    expect(labels.length).toBeGreaterThan(0);
    labels.forEach(l => expect(l).toBe('Counter: ₹5,000'));
  });
});
