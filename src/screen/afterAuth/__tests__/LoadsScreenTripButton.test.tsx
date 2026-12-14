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
const mockInvalidate = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: mockInvalidate }),
  useMutation: (opts: any) => ({
    mutateAsync: async (vars: any) => {
      const res = await opts.mutationFn(vars);
      await opts.onSuccess?.(res, vars);
      return res;
    },
  }),
}));
jest.mock('../../../components/loadRequest/ScreenHeader', () => 'ScreenHeader');
jest.mock('../../../components/chat/FloatingMessageBot', () => 'FloatingMessageBot');
jest.mock('../../../components/loads/DateRangeModal', () => 'DateRangeModal');
jest.mock('../../../components/loads/FilterModal', () => 'FilterModal');
const mockApprovePayment = jest.fn().mockResolvedValue({ success: true });
jest.mock('../../../api/loadsApi', () => ({
  approvePayment: (...args: any[]) => mockApprovePayment(...args),
}));
let mockRole = 'shipper';
jest.mock('../../../hooks/user/useUserRole', () => ({ useUserRole: () => mockRole }));
jest.mock('../../../hooks/user/useUserProfileQuery', () => ({ useUserProfileQuery: () => ({ data: undefined }) }));
jest.mock('../../../hooks/chat/useLoadsOverview', () => ({ useChatUnreadCount: () => 0 }));
jest.mock('../../../store', () => ({
  useAppSelector: (selector: any) => selector({ auth: { user: { user_id: 'me-transporter' } } }),
}));

// A public listing item whose status is already "accepted"
const mockAcceptedLoad = {
  data: [
    {
      _id: 'load-acc',
      load_id: 'load-acc',
      load_number: 'LD-ACC-1',
      status: 'accepted',
      source_city: 'Delhi',
      destination_city: 'Jaipur',
      quoted_amount: 5000,
    },
  ],
};

// Loads Requested: one already-accepted load and one awaiting quotes
const mockRequestedLoads = {
  data: [
    { _id: 'load-req-acc', load_id: 'load-req-acc', load_number: 'LD-REQ-ACC', status: 'accepted', quoted_amount: 9000 },
    { _id: 'load-req-open', load_id: 'load-req-open', load_number: 'LD-REQ-OPEN', status: 'open' },
    // received quote request whose quote the shipper accepted (status stays "quoted")
    { _id: 'qr-acc', load_id: 'load-quote-acc', load_number: 'LD-QUOTE-ACC', status: 'quoted', quote_id: 'quote-acc', quoted_amount: 1200 },
    { _id: 'qr-pending', load_id: 'load-quote-pending', load_number: 'LD-QUOTE-PEND', status: 'quoted', quote_id: 'quote-pending', quoted_amount: 900 },
  ],
};
const mockAcceptedQuoteIds = new Set(['quote-acc']);

let mockTab = 'public';
let mockResults: Record<string, any> = {};
jest.mock('../../../hooks/loads/useLoadsQueries', () => ({
  usePersonaLoads: (opts: any) => {
    mockTab = opts.tab;
    if (!mockResults[opts.tab]) {
      const { mapBrowseLoadsResponse } = require('../../../services/loads/browseLoadsMapper');
      mockResults[opts.tab] = {
        data: mapBrowseLoadsResponse(opts.tab === 'requested' ? mockRequestedLoads : mockAcceptedLoad).map((i: any) =>
          opts.tab === 'requested' && mockAcceptedQuoteIds.has(i.quoteId) ? { ...i, isQuoteAccepted: true } : i
        ),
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

const byTestIdPrefix = (tree: any, prefix: string) =>
  tree.root.findAll((n: any) => typeof n.props.testID === 'string' && n.props.testID.startsWith(prefix) && n.props.onPress);

const allText = (tree: any): string =>
  tree.root
    .findAll((n: any) => typeof n.type === 'string' && n.type === 'Text')
    .map((n: any) => [].concat(n.props.children).filter((c: any) => typeof c === 'string').join(''))
    .join(' | ');

const renderOnTab = (tab: string) => {
  let tree: any;
  act(() => {
    tree = renderer.create(<LoadsScreen />);
  });
  const tabs = tree.root.findAll((n: any) => typeof n.props.onSelectTab === 'function')[0];
  act(() => tabs.props.onSelectTab(tab));
  return tree;
};

const tripButtons = (tree: any) =>
  tree.root.findAll(
    (n: any) => typeof n.props.testID === 'string' && n.props.testID.startsWith('load-trip-assignment-')
  );

describe('Trip Assignment button by Loads tab (transporter)', () => {
  beforeEach(() => {
    mockRole = 'transporter';
    mockResults = {};
  });

  it('is not shown on Public Listing, even for an accepted-status load', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<LoadsScreen />);
    });
    expect(mockTab).toBe('public');
    expect(tree.root.findAll((n: any) => n.props.item?.loadNumber === 'LD-ACC-1').length).toBeGreaterThan(0);
    expect(tripButtons(tree)).toHaveLength(0);
  });

  it('is still shown on the Accepted tab', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<LoadsScreen />);
    });
    const tabs = tree.root.findAll((n: any) => typeof n.props.onSelectTab === 'function')[0];
    act(() => tabs.props.onSelectTab('accepted'));
    expect(mockTab).toBe('accepted');
    expect(tripButtons(tree).length).toBeGreaterThan(0);
  });
});

describe('Loads Requested tab', () => {
  beforeEach(() => {
    mockResults = {};
  });

  it('shipper: no Pay Now (or Trip Assignment) on Loads Requested, and the button reads Send Message', () => {
    mockRole = 'shipper';
    const tree = renderOnTab('requested');
    expect(mockTab).toBe('requested');
    expect(byTestIdPrefix(tree, 'load-pay-now-')).toHaveLength(0);
    expect(tripButtons(tree)).toHaveLength(0);
    const text = allText(tree);
    expect(text).toContain('Send Message');
    expect(text).not.toContain('Send Quote');
  });

  it('shipper: Pay Now is still shown on the Accepted tab', () => {
    mockRole = 'shipper';
    const tree = renderOnTab('accepted');
    expect(byTestIdPrefix(tree, 'load-pay-now-').length).toBeGreaterThan(0);
  });

  it('transporter: Loads Requested button reads Send Message', () => {
    mockRole = 'transporter';
    const tree = renderOnTab('requested');
    expect(allText(tree)).toContain('Send Message');
    expect(allText(tree)).not.toContain('Send Quote');
  });
});

describe('Loads Requested: Send Message on every card', () => {
  beforeEach(() => {
    mockResults = {};
    mockNavigate.mockClear();
  });

  const sendMessageButtons = (tree: any) =>
    tree.root.findAll(
      (n: any) =>
        typeof n.props.onPress === 'function' &&
        n.findAll((c: any) => c.type === 'Text' && [].concat(c.props.children).join('') === 'Send Message').length > 0 &&
        !n.parent?.props?.onPress
    );

  it('shipper: accepted and open cards both have Send Message, opening the chat even without quotes', () => {
    mockRole = 'shipper';
    const tree = renderOnTab('requested');
    const accepted = tree.root.findAll((n: any) => n.props.testID === 'load-send-message-load-req-acc' && n.props.onPress);
    expect(accepted.length).toBeGreaterThan(0);
    // one per card
    expect(allText(tree).split('Send Message').length - 1).toBe(mockRequestedLoads.data.length);

    act(() => accepted[0].props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith(
      'LoadChat',
      expect.objectContaining({ load_id: 'load-req-acc', allowChatWithoutQuotes: true })
    );
  });

  it('transporter: Send Message on accepted request cards too, without the shipper-only flag', () => {
    mockRole = 'transporter';
    const tree = renderOnTab('requested');
    const accepted = tree.root.findAll((n: any) => n.props.testID === 'load-send-message-load-req-acc' && n.props.onPress);
    expect(accepted.length).toBeGreaterThan(0);
    act(() => accepted[0].props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith('LoadChat', expect.objectContaining({ allowChatWithoutQuotes: false }));
  });

  it('shipper: other tabs do not show Send Message', () => {
    mockRole = 'shipper';
    const tree = renderOnTab('accepted');
    expect(allText(tree)).not.toContain('Send Message');
    expect(sendMessageButtons(tree)).toHaveLength(0);
  });
});

describe('Transporter Loads Requested: Approve on an accepted quote', () => {
  beforeEach(() => {
    mockResults = {};
    mockApprovePayment.mockClear();
    mockInvalidate.mockClear();
  });

  const approveButtons = (tree: any) => byTestIdPrefix(tree, 'load-approve-');

  it('shows Approve only on the accepted quote', () => {
    mockRole = 'transporter';
    const tree = renderOnTab('requested');
    const ids = new Set(approveButtons(tree).map((b: any) => b.props.testID));
    expect([...ids]).toEqual(['load-approve-load-quote-acc']);
  });

  it('Approve hits POST /loads/{load_id}/approve-payment and refreshes the loads', async () => {
    mockRole = 'transporter';
    const { Alert } = require('react-native');
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const tree = renderOnTab('requested');
    await act(async () => {
      approveButtons(tree)[0].props.onPress();
    });
    expect(mockApprovePayment).toHaveBeenCalledWith('load-quote-acc');
    expect(mockInvalidate).toHaveBeenCalledWith({ queryKey: ['loads'] });
    expect(alertSpy).toHaveBeenCalledWith('Approved', expect.any(String));
    alertSpy.mockRestore();
  });

  it('shipper never sees this Approve', () => {
    mockRole = 'shipper';
    const tree = renderOnTab('requested');
    expect(approveButtons(tree)).toHaveLength(0);
  });
});

describe('Transporter Public Listing actions (TRP-38)', () => {
  // GET /loads/browse shapes
  const publicLoads = {
    data: [
      { _id: 'pub-new', load_number: 'LD-NEW', status: 'open', has_quoted: false },
      { _id: 'pub-quoted', load_number: 'LD-QUOTED', status: 'open', has_quoted: true, my_quote_id: 'q1', my_quote_status: 'pending' },
      { _id: 'pub-mine', load_number: 'LD-MINE', status: 'accepted', has_quoted: true, my_quote_status: 'accepted', selected_transporter_id: 'me-transporter', accepted_amount: 3110, quoted_amount: 3110 },
      { _id: 'pub-other', load_number: 'LD-OTHER', status: 'accepted', has_quoted: false, selected_transporter_id: 'someone-else' },
    ],
  };

  beforeEach(() => {
    mockRole = 'transporter';
    const { mapBrowseLoadsResponse } = require('../../../services/loads/browseLoadsMapper');
    mockResults = {
      public: { data: mapBrowseLoadsResponse(publicLoads), isLoading: false, isFetching: false, isError: false, error: null, refetch: () => Promise.resolve() },
    };
    mockNavigate.mockClear();
    mockApprovePayment.mockClear();
  });

  const ids = (tree: any, prefix: string) =>
    [...new Set(byTestIdPrefix(tree, prefix).map((b: any) => b.props.testID))].sort();

  it('new → Send Quote; quoted → Send Message; accepted → Approve + Send Message; taken by another → none', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(<LoadsScreen />);
    });
    expect(mockTab).toBe('public');
    expect(ids(tree, 'load-send-quote-')).toEqual(['load-send-quote-pub-new']);
    expect(ids(tree, 'load-send-message-')).toEqual(['load-send-message-pub-mine', 'load-send-message-pub-quoted']);
    expect(ids(tree, 'load-approve-')).toEqual(['load-approve-pub-mine']);
    expect(tripButtons(tree)).toHaveLength(0);
  });

  it('Send Message opens the chat and Approve calls approve-payment', async () => {
    const { Alert } = require('react-native');
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    let tree: any;
    act(() => {
      tree = renderer.create(<LoadsScreen />);
    });
    act(() => byTestIdPrefix(tree, 'load-send-message-pub-mine')[0].props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith('LoadChat', expect.objectContaining({ load_id: 'pub-mine' }));
    await act(async () => {
      byTestIdPrefix(tree, 'load-approve-pub-mine')[0].props.onPress();
    });
    expect(mockApprovePayment).toHaveBeenCalledWith('pub-mine');
    alertSpy.mockRestore();
  });

  it('shipper Public Listing is unchanged (no these actions)', () => {
    mockRole = 'shipper';
    let tree: any;
    act(() => {
      tree = renderer.create(<LoadsScreen />);
    });
    expect(byTestIdPrefix(tree, 'load-send-quote-')).toHaveLength(0);
    expect(byTestIdPrefix(tree, 'load-approve-')).toHaveLength(0);
  });
});

describe('Transporter Accepted tab: Send Message', () => {
  beforeEach(() => {
    mockResults = {};
    mockNavigate.mockClear();
  });

  it('shows Send Message next to Trip Assignment and opens the chat', () => {
    mockRole = 'transporter';
    const tree = renderOnTab('accepted');
    expect(tripButtons(tree).length).toBeGreaterThan(0);
    const send = byTestIdPrefix(tree, 'load-send-message-load-acc');
    expect(send.length).toBeGreaterThan(0);
    act(() => send[0].props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith('LoadChat', expect.objectContaining({ load_id: 'load-acc' }));
  });

  it('shipper Accepted tab is unchanged (Pay Now, no Send Message)', () => {
    mockRole = 'shipper';
    const tree = renderOnTab('accepted');
    expect(byTestIdPrefix(tree, 'load-pay-now-').length).toBeGreaterThan(0);
    expect(byTestIdPrefix(tree, 'load-send-message-')).toHaveLength(0);
  });
});
