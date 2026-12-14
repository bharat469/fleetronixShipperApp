import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: any) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
  useMutation: () => ({ mutateAsync: jest.fn() }),
}));
jest.mock('../../../components/loadRequest/ScreenHeader', () => 'ScreenHeader');
jest.mock('../../../components/chat/FloatingMessageBot', () => 'FloatingMessageBot');
jest.mock('../../../components/loads/DateRangeModal', () => 'DateRangeModal');
jest.mock('../../../components/loads/FilterModal', () => 'FilterModal');
jest.mock('../../../api/loadsApi', () => ({}));
jest.mock('../../../store', () => ({
  useAppSelector: (selector: any) => selector({ auth: { user: { user_id: 'transporter-1' } } }),
}));
jest.mock('../../../hooks/user/useUserRole', () => ({ useUserRole: () => 'transporter' }));
jest.mock('../../../hooks/user/useUserProfileQuery', () => ({ useUserProfileQuery: () => ({ data: undefined }) }));
jest.mock('../../../hooks/chat/useLoadsOverview', () => ({ useChatUnreadCount: () => 0 }));

// Shape of GET /api/loads/quote-requests/received items (trimmed)
const mockReceivedRequests = {
  data: [
    {
      _id: 'qr-fresh',
      load_id: 'load-fresh',
      load_number: 'LD20260807001',
      request_number: 'QR20260807001',
      status: 'viewed',
      quote_id: null,
      quoted_amount: null,
      counter_amount: 0,
      source_city: 'Kanpur',
      destination_city: 'Kanpur',
      max_payload: 100,
      load_unit: 1,
    },
    {
      _id: 'qr-quoted',
      load_id: 'load-quoted',
      load_number: 'LD20260730005',
      request_number: 'QR20260730005',
      status: 'quoted',
      quote_id: 'quote-1',
      quoted_amount: 1200,
      counter_amount: 1200,
      source_city: 'Deoria',
      destination_city: 'Mirzapur',
    },
  ],
};

let mockTab = 'public';
// Stable references per tab, like React Query (a new array each render would loop the screen's effect)
const mockResults: Record<string, any> = {};
jest.mock('../../../hooks/loads/useLoadsQueries', () => ({
  usePersonaLoads: (opts: any) => {
    mockTab = opts.tab;
    if (!mockResults[opts.tab]) {
      const { mapBrowseLoadsResponse } = require('../../../services/loads/browseLoadsMapper');
      mockResults[opts.tab] = {
        data: opts.tab === 'requested' ? mapBrowseLoadsResponse(mockReceivedRequests) : [],
        isLoading: false,
        isFetching: false,
        isError: false,
        error: null,
        refetch: () => Promise.resolve(),
      };
    }
    return mockResults[opts.tab];
  },
}));

import { LoadsScreen } from '../LoadsScreen';

const openChatFor = (tree: any, loadNumber: string) => {
  const card = tree.root.findAll(
    (n: any) => n.props.item?.loadNumber === loadNumber && typeof n.props.onChatPress === 'function'
  )[0];
  act(() => card.props.onChatPress(card.props.item));
  return mockNavigate.mock.calls[mockNavigate.mock.calls.length - 1];
};

describe('Transporter Load Requested → chat', () => {
  let tree: any;
  beforeEach(() => {
    mockNavigate.mockClear();
    act(() => {
      tree = renderer.create(<LoadsScreen />);
    });
    const tabs = tree.root.findAll((n: any) => typeof n.props.onSelectTab === 'function')[0];
    act(() => tabs.props.onSelectTab('requested'));
    expect(mockTab).toBe('requested');
  });

  it('opens a fresh request with its quote-request id and no quote', () => {
    const [screen, params] = openChatFor(tree, 'LD20260807001');
    expect(screen).toBe('LoadChat');
    expect(params.load_id).toBe('load-fresh');
    expect(params.quoteRequestId).toBe('qr-fresh');
    expect(params.quote_request_id).toBe('qr-fresh');
    expect(params.quote_data).toBeUndefined();
    expect(params.quotedAmount).toBeUndefined();
  });

  it('uses the quote-request id (not the quote id) for an already quoted request', () => {
    const [, params] = openChatFor(tree, 'LD20260730005');
    expect(params.quoteRequestId).toBe('qr-quoted');
    expect(params.quote_id).toBe('quote-1');
  });

  it('does not show a ₹0 counter amount on a fresh request', () => {
    const card = tree.root.findAll(
      (n: any) => n.props.item?.loadNumber === 'LD20260807001' && typeof n.props.onChatPress === 'function'
    )[0];
    expect(card.props.item.counterAmount).toBeUndefined();
    const text = card
      .findAllByType('Text' as any)
      .map((n: any) => [].concat(n.props.children).flat(Infinity).join(''))
      .join(' | ');
    expect(text).not.toMatch(/Counter amount/i);
  });
});
