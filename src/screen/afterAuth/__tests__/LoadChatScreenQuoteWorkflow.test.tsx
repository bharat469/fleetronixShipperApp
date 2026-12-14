import React from 'react';
import { StyleSheet, Alert } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import LoadChatScreen from '../LoadChatScreen';
import loadsApi from '../../../api/loadsApi';

// Mock navigation
const mockGoBack = jest.fn();
const mockRouteParams = {
  loadId: '6a7b1bc74fa1326d7151ca83',
  load_id: '6a7b1bc74fa1326d7151ca83',
  quoteRequestId: '6ac72da131c21d25c46cb025',
  quote_id: 'quote-101',
  companyName: 'Express Logistics',
  origin: 'New Delhi',
  destination: 'Mumbai',
};

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    goBack: mockGoBack,
    navigate: jest.fn(),
  }),
  useRoute: () => ({
    params: mockRouteParams,
  }),
}));

// Mock safe area
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: any) => children,
}));

let mockCurrentUser = {
  user_id: 'transporter-1',
  first_name: 'Saqib',
  role: 'transporter',
};

// Mock Redux store
jest.mock('../../../store', () => ({
  useAppSelector: (selector: any) =>
    selector({
      auth: {
        user: mockCurrentUser,
      },
    }),
}));

// Mock image picker helper
jest.mock('../../../helpers/imagePickerHelper', () => ({
  openCamera: jest.fn(),
  openGallery: jest.fn(),
  openDocumentPicker: jest.fn(),
}));

// Mock loadsApi
jest.mock('../../../api/loadsApi', () => ({
  getMessages: jest.fn(),
  sendMessage: jest.fn(),
  respondToQuote: jest.fn(),
  respondToQuoteRequest: jest.fn(),
  setUserRole: jest.fn(),
  getUserRole: jest.fn(),
}));

const renderWithQueryClient = (component: React.ReactElement, initialMessages?: any[]) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  if (initialMessages) {
    queryClient.setQueryData(['load-chat', '6a7b1bc74fa1326d7151ca83'], {
      pages: [
        {
          raw: null,
          messages: initialMessages,
          page: 1,
        },
      ],
      pageParams: [1],
    });
  }

  let tree: any;
  act(() => {
    tree = renderer.create(
      <QueryClientProvider client={queryClient}>
        {component}
      </QueryClientProvider>
    );
  });
  return { tree, queryClient };
};

describe('LoadChatScreen Quote Request Workflow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (loadsApi.getMessages as jest.Mock).mockResolvedValue({
      messages: [
        {
          _id: 'msg-1',
          text: 'Load request received',
          from_role: 'system',
          created_at: new Date().toISOString(),
        },
      ],
      total: 1,
      page: 1,
    });
  });

  it('renders chat screen and opens quote request form when clip icon is tapped', () => {
    const { tree } = renderWithQueryClient(<LoadChatScreen />);

    // Initially quote form is not visible
    const initialQuoteTitles = tree.root.findAll((n: any) => n.props.children === 'Your Quote');
    expect(initialQuoteTitles.length).toBe(0);

    // Tap clip icon (testID="quote-clip-btn")
    const clipBtn = tree.root.findByProps({ testID: 'quote-clip-btn' });
    expect(clipBtn).toBeDefined();

    act(() => {
      clipBtn.props.onPress();
    });

    // Quote form should now appear
    const afterQuoteTitles = tree.root.findAll((n: any) => n.props.children === 'Your Quote');
    expect(afterQuoteTitles.length).toBeGreaterThan(0);
  });

  it('submits quote with entered values to the dynamic endpoint on send button press', async () => {
    (loadsApi.respondToQuoteRequest as jest.Mock).mockResolvedValueOnce({
      success: true,
      message: 'Quote submitted',
    });

    const { tree } = renderWithQueryClient(<LoadChatScreen />);

    // Open form
    const clipBtn = tree.root.findByProps({ testID: 'quote-clip-btn' });
    act(() => {
      clipBtn.props.onPress();
    });

    // Fill fleet rent
    const fleetInput = tree.root.findByProps({ testID: 'quote-fleet-rent-input' });
    expect(fleetInput).toBeDefined();
    act(() => {
      fleetInput.props.onChangeText('1000');
    });

    // Tap send button
    const sendBtn = tree.root.findByProps({ testID: 'chat-send-btn' });
    await act(async () => {
      sendBtn.props.onPress();
    });

    // Same fields as the web: rent sent once as fleet_rent, so the stored total is not doubled
    expect(loadsApi.respondToQuoteRequest).toHaveBeenCalledWith(
      '6ac72da131c21d25c46cb025',
      expect.objectContaining({
        action: 'quote',
        fleet_rent: 1000,
        toll: 0,
        driver: 0,
        taxes: 0,
        total: 1000,
        estimated_delivery_time_hours: 24,
      })
    );
    const body = (loadsApi.respondToQuoteRequest as jest.Mock).mock.calls[0][1];
    expect(body).not.toHaveProperty('base_freight_rate');
    expect(body).not.toHaveProperty('toll_tax');
    expect(body).not.toHaveProperty('driver_allowance');
    expect(body).not.toHaveProperty('gst_percentage');
  });

  it('closes quote form without submitting when close button (✕) is pressed', () => {
    const { tree } = renderWithQueryClient(<LoadChatScreen />);

    // Open form
    const clipBtn = tree.root.findByProps({ testID: 'quote-clip-btn' });
    act(() => {
      clipBtn.props.onPress();
    });

    expect(tree.root.findAll((n: any) => n.props.children === 'Your Quote').length).toBeGreaterThan(0);

    // Press close
    const closeBtn = tree.root.findByProps({ testID: 'quote-close-btn' });
    act(() => {
      closeBtn.props.onPress();
    });

    // Form should be closed and no API called
    expect(tree.root.findAll((n: any) => n.props.children === 'Your Quote').length).toBe(0);
    expect(loadsApi.respondToQuoteRequest).not.toHaveBeenCalled();
  });

  it('triggers pull-to-refresh on message list without errors', async () => {
    const { tree } = renderWithQueryClient(<LoadChatScreen />);

    const refreshElement = tree.root.findAll((n: any) => n.props?.onRefresh && typeof n.props.onRefresh === 'function')[0];
    expect(refreshElement).toBeDefined();

    await act(async () => {
      refreshElement.props.onRefresh();
    });

    expect(loadsApi.getMessages).toHaveBeenCalled();
  });

  it('renders backend quote_data with fleet_rent, toll, driver, taxes, and quote_number correctly', async () => {
    const initialQuoteMsg = [
      {
        _id: 'quote-msg-1',
        text: 'Quote received',
        from_role: 'transporter',
        message_type: 'quote',
        quote_id: '6ac8654331c21d25c46cbc77',
        quote_data: {
          driver: 0,
          estimated_delivery_hours: null,
          fleet_rent: 1000,
          load_id: '6ac72da131c21d25c46cb024',
          quote_id: '6ac8654331c21d25c46cbc77',
          quote_number: 'QT20261009001',
          taxes: 0,
          toll: 20,
          total: 1020.0,
          vehicle_registration_no: null,
        },
        created_at: new Date().toISOString(),
      },
    ];

    const { tree } = renderWithQueryClient(<LoadChatScreen />, initialQuoteMsg);

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('1,020');
    expect(textContents).toContain('QT20261009001');

    // Tap to expand breakdown
    const compactBar = tree.root.findAll((n: any) => n.props?.style && JSON.stringify(n.props.style).includes('quoteCompactBar'))[0];
    if (compactBar) {
      await act(async () => {
        compactBar.props.onPress();
      });

      const expandedTextNodes = tree.root.findAllByType('Text' as any);
      const expandedText = expandedTextNodes.map((n: any) => n.props.children).flat().join(' ');

      expect(expandedText).toContain('Fleet Rent');
      expect(expandedText).toContain('1,000');
      expect(expandedText).toContain('Toll');
      expect(expandedText).toContain('20');
      expect(expandedText).toContain('Driver Allowance');
      expect(expandedText).toContain('Taxes');
      expect(expandedText).toContain('Total');
      expect(expandedText).toContain('1,020');
    }
  });

  it('renders quote details when navigated with quote_data from loads screen even if messages array is empty', async () => {
    (mockRouteParams as any).quote_data = {
      driver: 0,
      estimated_delivery_hours: null,
      fleet_rent: 1000,
      load_id: '6ac72da131c21d25c46cb024',
      quote_id: '6ac8654331c21d25c46cbc77',
      quote_number: 'QT20261009001',
      taxes: 0,
      toll: 20,
      total: 1020.0,
      vehicle_registration_no: null,
    };

    const { tree } = renderWithQueryClient(<LoadChatScreen />, []);

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('1,020');
    expect(textContents).toContain('QT20261009001');
    expect(textContents).toContain('Fleet Rent');
    expect(textContents).toContain('1,000');
    expect(textContents).toContain('Toll');
    expect(textContents).toContain('20');

    delete (mockRouteParams as any).quote_data;
  });

  it('corrects doubled 2x total (e.g. 2000 for 1000 fleet rent) in message card and last offer bar', async () => {
    const doubledQuoteMsg = [
      {
        _id: 'quote-msg-doubled',
        text: 'Quote received',
        from_role: 'transporter',
        message_type: 'quote',
        quote_id: '6ac8654331c21d25c46cbc99',
        quote_data: {
          fleet_rent: 1000,
          base_freight_rate: 1000,
          toll: 0,
          driver: 0,
          taxes: 0,
          total: 2000.0, // Backend doubled total
          total_amount: 2000.0,
          quote_number: 'QT-DOUBLED-TEST',
        },
        created_at: new Date().toISOString(),
      },
    ];

    const { tree } = renderWithQueryClient(<LoadChatScreen />, doubledQuoteMsg);

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    // Should display corrected single total ₹1,000, NOT ₹2,000
    expect(textContents).toContain('1,000');
    expect(textContents).not.toContain('2,000');
  });

  it('opens Give Counter Offer modal when clicked in shipper persona and hits respondToQuote with counter_amount 3000', async () => {
    mockCurrentUser = {
      user_id: 'shipper-1',
      first_name: 'ShipperUser',
      role: 'shipper',
    };

    (loadsApi.respondToQuote as jest.Mock).mockResolvedValueOnce({
      success: true,
      message: 'Counter offer submitted',
    });

    const quoteMsg = [
      {
        _id: 'quote-transporter-msg',
        text: 'Quote received',
        from_user_id: 'transporter-1',
        from_role: 'transporter',
        message_type: 'quote',
        quote_id: '6ad8a0745978d00778caf4fd',
        quote_data: {
          quote_id: '6ad8a0745978d00778caf4fd',
          fleet_rent: 4000,
          total: 4000,
          quote_number: 'QT-TEST-123',
        },
        created_at: new Date().toISOString(),
      },
    ];

    const { tree } = renderWithQueryClient(<LoadChatScreen />, quoteMsg);

    // Expand quote if collapsed or find give counter button
    const giveCounterBtn = tree.root.findByProps({ testID: 'give-counter-btn' });
    expect(giveCounterBtn).toBeDefined();

    act(() => {
      giveCounterBtn.props.onPress();
    });

    // Modal should now have the input with placeholder "Enter counter offer"
    const counterInput = tree.root.findByProps({ testID: 'counter-offer-amount-input' });
    expect(counterInput).toBeDefined();
    expect(counterInput.props.placeholder).toBe('Enter counter offer');

    // Type 3000
    act(() => {
      counterInput.props.onChangeText('3000');
    });

    // Tap submit counter button
    const submitBtn = tree.root.findByProps({ testID: 'counter-offer-submit-btn' });
    await act(async () => {
      submitBtn.props.onPress();
    });

    expect(loadsApi.respondToQuote).toHaveBeenCalledWith(
      '6a7b1bc74fa1326d7151ca83',
      {
        action: 'counter',
        counter_amount: 3000,
        quote_id: '6ad8a0745978d00778caf4fd',
      }
    );
  });

  it('displays counter offer card with 3000 and Pending status when present in backend JSON', () => {
    mockCurrentUser = {
      user_id: '6a5dadc4569c4b6fa1fcc8b4',
      first_name: 'LocalAggregator',
      role: 'shipper',
    };

    const backendApiResponse = {
      data: {
        result: [
          {
            _id: '6ac4da6731c21d25c46ca96c',
            created_at: 'Tue, 06 Oct 2026 11:24:23 GMT',
            from_company: 'Local Aggregators',
            from_role: 'shipper',
            from_user_id: '6a5dadc4569c4b6fa1fcc8b4',
            is_read: false,
            load_id: '6ac4da6731c21d25c46ca96a',
            message_type: 'quote_request',
            quote_request_data: {
              destination_address: 'Anand Vihar, Delhi, India',
              destination_city: 'Delhi',
              estimated_distance_km: 480.93,
              load_id: '6ac4da6731c21d25c46ca96a',
              load_number: 'LD20261006001',
              source_city: 'Lucknow',
            },
            text: 'Quote Request',
          },
          {
            _id: '6ad8a0745978d00778caf4fe',
            created_at: 'Wed, 21 Oct 2026 11:22:28 GMT',
            from_company: 'Maersk Pvt Ltd',
            from_role: 'transporter',
            from_user_id: '6a5dac9d569c4b6fa1fcc8ad',
            is_read: true,
            load_id: '6ac4da6731c21d25c46ca96a',
            message_type: 'quote_response',
            quote_data: {
              fleet_rent: 1000,
              toll: 0,
              driver: 0,
              taxes: 0,
              total: 2000.0,
              quote_id: '6ad8a0745978d00778caf4fd',
              quote_number: 'QT20261021002',
            },
            status: 'counter_offered',
            text: '💰 Quote Submitted: Quote sent to transporter',
            to_user_id: '6a5dadc4569c4b6fa1fcc8b4',
          },
          {
            _id: '6ad8a7c25978d00778caf57c',
            accepted_quote_id: null,
            counter_quote_id: '6ad8a7c25978d00778caf577',
            created_at: 'Wed, 21 Oct 2026 11:53:38 GMT',
            from_user_id: '6a5dadc4569c4b6fa1fcc8b4',
            is_read: false,
            load_id: '6ac4da6731c21d25c46ca96a',
            message_type: 'counter_offer',
            remark: '',
            status: 'pending',
            text: '💰 Counter Offer: INR 3000.00',
            to_user_id: '6a5dac9d569c4b6fa1fcc8ad',
          },
        ],
      },
    };

    const messages = require('../../../hooks/chat/useLoadChat').extractMessagesList(backendApiResponse);
    expect(messages).toHaveLength(3);

    const { tree } = renderWithQueryClient(<LoadChatScreen />, messages);

    // 1. Counter offer card must be rendered in the chat stream
    const counterCard = tree.root.findByProps({ testID: 'counter-offer-message-card' });
    expect(counterCard).toBeDefined();

    const textNodes = counterCard.findAllByType('Text');
    const textJoined = textNodes.map((n: any) => n.props.children).flat().join(' ');
    expect(textJoined).toContain('3000.00');
    expect(textJoined).toContain('Counter Offer');

    // For the sender (Shipper who sent the counter offer):
    // Actions must be hidden, and "Counter Offer Sent" status card must be displayed
    const statusCard = tree.root.findByProps({ testID: 'counter-offer-sent-status' });
    expect(statusCard).toBeDefined();
    expect(tree.root.findAllByProps({ testID: 'counter-card-accept-btn' })).toHaveLength(0);
    expect(tree.root.findAllByProps({ testID: 'counter-card-give-counter-btn' })).toHaveLength(0);

    // 2. The quote card must reflect Counter: ₹3,000 rather than showing action buttons
    const counterOfferedStatus = tree.root.findAllByProps({ testID: 'counter-offered-status' });
    expect(counterOfferedStatus.length).toBeGreaterThan(0);

    // The old give-counter-btn should NOT be visible on this countered quote
    const giveCounterBtns = tree.root.findAllByProps({ testID: 'give-counter-btn' });
    expect(giveCounterBtns).toHaveLength(0);

    // For the recipient (Transporter):
    // The received counter offer MUST show Accept and Give Counter Offer buttons
    mockCurrentUser = {
      user_id: '6a5dac9d569c4b6fa1fcc8ad',
      first_name: 'FastTransporter',
      role: 'transporter',
    };
    const { tree: recipientTree } = renderWithQueryClient(<LoadChatScreen />, messages);
    expect(recipientTree.root.findByProps({ testID: 'counter-card-accept-btn' })).toBeDefined();
    expect(recipientTree.root.findByProps({ testID: 'counter-card-give-counter-btn' })).toBeDefined();
  });

  it('in transporter persona, counter offer from shipper is shown as second ss (purple card) and clicking Accept invokes respondToQuote', async () => {
    mockCurrentUser = {
      user_id: '6a5dac9d569c4b6fa1fcc8ad',
      first_name: 'FastTransporter',
      role: 'transporter',
    };

    (loadsApi.respondToQuote as jest.Mock).mockResolvedValueOnce({
      success: true,
      message: 'Quote accepted successfully',
    });

    const messages = [
      {
        _id: 'quote-1',
        from_company: 'FastTransporter Pvt Ltd',
        from_role: 'transporter',
        from_user_id: '6a5dac9d569c4b6fa1fcc8ad',
        message_type: 'quote',
        quote_data: {
          fleet_rent: 2000,
          toll: 0,
          driver: 0,
          taxes: 0,
          total: 2000,
          quote_id: 'quote-1-id',
        },
        quote_id: 'quote-1-id',
        status: 'counter_offered',
        text: 'Initial quote',
      },
      {
        _id: 'counter-1',
        from_role: 'shipper',
        from_user_id: '6a5dadc4569c4b6fa1fcc8b4',
        message_type: 'counter_offer',
        quote_id: 'quote-1-id',
        counter_amount: 3000,
        text: '💰 Counter Offer: INR 3000.00',
        to_user_id: '6a5dac9d569c4b6fa1fcc8ad',
      },
    ];

    const { tree } = renderWithQueryClient(<LoadChatScreen />, messages);

    // 1. Counter offer card is rendered
    const counterCard = tree.root.findByProps({ testID: 'counter-offer-message-card' });
    expect(counterCard).toBeDefined();

    // From shipper in transporter view -> purple theme style applied
    const flatStyle = StyleSheet.flatten(counterCard.props.style);
    expect(flatStyle.backgroundColor).toBe('#DEDDF9');

    // Title: 💰 Counter Offer: INR 3000.00
    const titleText = tree.root.findByProps({ testID: 'counter-card-title-text' });
    expect(titleText.props.children).toBe('💰 Counter Offer: INR 3000.00');

    // 2. Accept and Give Counter Offer buttons exist
    const acceptBtn = tree.root.findByProps({ testID: 'counter-card-accept-btn' });
    const giveCounterBtn = tree.root.findByProps({ testID: 'counter-card-give-counter-btn' });
    expect(acceptBtn).toBeDefined();
    expect(giveCounterBtn).toBeDefined();

    const alertSpy = jest.spyOn(Alert, 'alert');

    // 3. Tap Accept button
    act(() => {
      acceptBtn.props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledWith(
      'Accept Quote',
      expect.any(String),
      expect.any(Array)
    );

    const alertButtons = alertSpy.mock.calls[0]?.[2];
    const confirmAcceptBtn = alertButtons?.find((b: any) => b.text === 'Accept');
    expect(confirmAcceptBtn).toBeDefined();

    await act(async () => {
      confirmAcceptBtn?.onPress?.();
    });

    alertSpy.mockRestore();

    expect(loadsApi.respondToQuote).toHaveBeenCalledWith(
      mockRouteParams.load_id,
      expect.objectContaining({
        quote_id: 'quote-1-id',
        action: 'accept',
      })
    );
  });

  it('in transporter persona, clicking Give Counter Offer opens modal, allows submitting 2500, and displays green card with Counter Offer Sent for sender and action buttons for recipient', async () => {
    mockCurrentUser = {
      user_id: '6a5dac9d569c4b6fa1fcc8ad',
      first_name: 'FastTransporter',
      role: 'transporter',
    };

    (loadsApi.respondToQuote as jest.Mock).mockResolvedValueOnce({
      success: true,
      message: 'Counter offer submitted successfully',
    });

    const messages = [
      {
        _id: 'counter-from-shipper',
        from_role: 'shipper',
        from_user_id: '6a5dadc4569c4b6fa1fcc8b4',
        message_type: 'counter_offer',
        quote_id: 'quote-1-id',
        counter_amount: 3000,
        text: '💰 Counter Offer: INR 3000.00',
        to_user_id: '6a5dac9d569c4b6fa1fcc8ad',
      },
    ];

    const { tree } = renderWithQueryClient(<LoadChatScreen />, messages);

    // 1. Click Give Counter Offer on the card
    const giveCounterBtn = tree.root.findByProps({ testID: 'counter-card-give-counter-btn' });
    act(() => {
      giveCounterBtn.props.onPress();
    });

    // Modal is opened
    const amountInput = tree.root.findByProps({ testID: 'counter-offer-amount-input' });
    expect(amountInput).toBeDefined();

    // Enter counter offer amount 2500
    act(() => {
      amountInput.props.onChangeText('2500');
    });

    // Submit counter
    const submitBtn = tree.root.findByProps({ testID: 'counter-offer-submit-btn' });
    await act(async () => {
      submitBtn.props.onPress();
    });

    expect(loadsApi.respondToQuote).toHaveBeenCalledWith(
      mockRouteParams.load_id,
      expect.objectContaining({
        quote_id: 'quote-1-id',
        action: 'counter',
        counter_amount: 2500,
      })
    );

    // When counter is given through transporter, it renders green card (Screenshot 3)
    const transporterCounterMessage = [
      {
        _id: 'counter-from-transporter',
        from_role: 'transporter',
        from_user_id: '6a5dac9d569c4b6fa1fcc8ad',
        message_type: 'counter_offer',
        quote_id: 'quote-1-id',
        counter_amount: 2500,
        text: '💰 Counter Offer: INR 2500.00',
        to_user_id: '6a5dadc4569c4b6fa1fcc8b4',
      },
    ];

    const { tree: treeGreen } = renderWithQueryClient(<LoadChatScreen />, transporterCounterMessage);
    const greenCounterCard = treeGreen.root.findByProps({ testID: 'counter-offer-message-card' });
    expect(greenCounterCard).toBeDefined();

    // Green theme style applied (#D8F7E5)
    const greenStyle = StyleSheet.flatten(greenCounterCard.props.style);
    expect(greenStyle.backgroundColor).toBe('#D8F7E5');

    // Title: 💰 Counter Offer: INR 2500.00
    const greenTitleText = treeGreen.root.findByProps({ testID: 'counter-card-title-text' });
    expect(greenTitleText.props.children).toBe('💰 Counter Offer: INR 2500.00');

    // For the transporter who submitted this counter offer:
    // It must display "Counter Offer Sent" and hide Accept/Give Counter buttons
    expect(treeGreen.root.findByProps({ testID: 'counter-offer-sent-status' })).toBeDefined();
    expect(treeGreen.root.findAllByProps({ testID: 'counter-card-accept-btn' })).toHaveLength(0);
    expect(treeGreen.root.findAllByProps({ testID: 'counter-card-give-counter-btn' })).toHaveLength(0);

    // For the recipient (Shipper):
    mockCurrentUser = {
      user_id: '6a5dadc4569c4b6fa1fcc8b4',
      first_name: 'LocalAggregator',
      role: 'shipper',
    };
    const { tree: treeShipper } = renderWithQueryClient(<LoadChatScreen />, transporterCounterMessage);
    expect(treeShipper.root.findByProps({ testID: 'counter-card-accept-btn' })).toBeDefined();
    expect(treeShipper.root.findByProps({ testID: 'counter-card-give-counter-btn' })).toBeDefined();
  });

  it('once again quote is given by transporter, show give counter offer button on the newly given quote', () => {
    mockCurrentUser = {
      user_id: '6a5dadc4569c4b6fa1fcc8b4',
      first_name: 'LocalAggregator',
      role: 'shipper',
    };

    const backendApiResponseWithNewQuote = {
      data: {
        result: [
          {
            _id: 'msg-1-req',
            from_role: 'shipper',
            from_user_id: '6a5dadc4569c4b6fa1fcc8b4',
            message_type: 'quote_request',
            text: 'Quote Request',
          },
          {
            _id: 'msg-2-q1',
            from_company: 'Maersk Pvt Ltd',
            from_role: 'transporter',
            from_user_id: '6a5dac9d569c4b6fa1fcc8ad',
            message_type: 'quote_response',
            quote_data: {
              total: 2000.0,
              quote_id: 'q1-id',
              quote_number: 'QT-001',
            },
            status: 'counter_offered',
            text: 'Quote 1',
          },
          {
            _id: 'msg-3-counter',
            from_user_id: '6a5dadc4569c4b6fa1fcc8b4',
            message_type: 'counter_offer',
            status: 'pending',
            text: '💰 Counter Offer: INR 3000.00',
            to_user_id: '6a5dac9d569c4b6fa1fcc8ad',
          },
          // Once again quote is given by transporter!
          {
            _id: 'msg-4-q2',
            from_company: 'Maersk Pvt Ltd',
            from_role: 'transporter',
            from_user_id: '6a5dac9d569c4b6fa1fcc8ad',
            message_type: 'quote_response',
            quote_data: {
              total: 2500.0,
              quote_id: 'q2-id',
              quote_number: 'QT-002',
            },
            status: 'pending',
            text: 'Revised quote 2',
          },
        ],
      },
    };

    const messages = require('../../../hooks/chat/useLoadChat').extractMessagesList(backendApiResponseWithNewQuote);
    const { tree } = renderWithQueryClient(<LoadChatScreen />, messages);

    // On the newly given quote (q2-id), give-counter-btn MUST be shown!
    const giveCounterBtns = tree.root.findAllByProps({ testID: 'give-counter-btn' });
    expect(giveCounterBtns.length).toBeGreaterThan(0);
  });

  describe('Counter-Offer Card Negotiation Flow (Scenarios 1, 2, 3 for Shipper and Transporter)', () => {
    it('Scenario 1: Initial quote received displays Accept and Give Counter Offer buttons for the recipient', () => {
      mockCurrentUser = {
        user_id: 'shipper-1',
        first_name: 'TestShipper',
        role: 'shipper',
      };

      const messages = [
        {
          _id: 'quote-msg-1',
          from_role: 'transporter',
          from_user_id: 'transporter-1',
          from_company: 'Maersk Transport',
          message_type: 'quote',
          quote_data: {
            fleet_rent: 4000,
            toll: 0,
            driver: 0,
            taxes: 0,
            total: 4000,
            quote_id: 'q-4000',
            quote_number: 'QT-4000',
          },
          quote_id: 'q-4000',
          status: 'pending',
          text: 'Initial quote 4000',
        },
      ];

      const { tree } = renderWithQueryClient(<LoadChatScreen />, messages);

      // Shipper received quote: both Accept and Give Counter Offer buttons are visible
      expect(tree.root.findByProps({ testID: 'quote-accept-btn' })).toBeDefined();
      expect(tree.root.findByProps({ testID: 'give-counter-btn' })).toBeDefined();
    });

    it('Scenario 2: When user submits first counter-offer, action buttons are hidden and Counter Offer Sent card is shown', async () => {
      mockCurrentUser = {
        user_id: 'shipper-1',
        first_name: 'TestShipper',
        role: 'shipper',
      };

      (loadsApi.respondToQuote as jest.Mock).mockResolvedValueOnce({
        success: true,
        message: 'Counter offer submitted',
      });

      const messages = [
        {
          _id: 'quote-msg-1',
          from_role: 'transporter',
          from_user_id: 'transporter-1',
          from_company: 'Maersk Transport',
          message_type: 'quote',
          quote_data: {
            fleet_rent: 4000,
            toll: 0,
            driver: 0,
            taxes: 0,
            total: 4000,
            quote_id: 'q-4000',
            quote_number: 'QT-4000',
          },
          quote_id: 'q-4000',
          status: 'pending',
          text: 'Initial quote 4000',
        },
      ];

      (loadsApi.getMessages as jest.Mock).mockResolvedValue({
        data: {
          result: [
            {
              ...messages[0],
              status: 'counter_offered',
            },
            {
              _id: 'counter-sent-1',
              from_role: 'shipper',
              from_user_id: 'shipper-1',
              message_type: 'counter_offer',
              counter_amount: 3500,
              text: '💰 Counter Offer: INR 3500.00',
              status: 'pending',
            },
          ],
        },
      });

      const { tree } = renderWithQueryClient(<LoadChatScreen />, messages);

      // Tap give counter offer button
      const giveBtn = tree.root.findByProps({ testID: 'give-counter-btn' });
      act(() => {
        giveBtn.props.onPress();
      });

      // Type counter offer amount
      const amountInput = tree.root.findByProps({ testID: 'counter-offer-amount-input' });
      act(() => {
        amountInput.props.onChangeText('3500');
      });

      // Submit counter offer
      const submitBtn = tree.root.findByProps({ testID: 'counter-offer-submit-btn' });
      await act(async () => {
        submitBtn.props.onPress();
      });

      expect(loadsApi.respondToQuote).toHaveBeenCalledWith(
        mockRouteParams.load_id,
        expect.objectContaining({
          quote_id: 'q-4000',
          action: 'counter',
          counter_amount: 3500,
        })
      );

      // The responded quote card no longer shows action buttons
      expect(tree.root.findAllByProps({ testID: 'quote-accept-btn' })).toHaveLength(0);
      expect(tree.root.findAllByProps({ testID: 'give-counter-btn' })).toHaveLength(0);

      // The newly added counter offer card in the tree shows Counter Offer Sent (not action buttons)
      const counterStatus = tree.root.findAllByProps({ testID: 'counter-offer-sent-status' });
      expect(counterStatus.length).toBeGreaterThan(0);
      expect(tree.root.findAllByProps({ testID: 'counter-card-accept-btn' })).toHaveLength(0);
      expect(tree.root.findAllByProps({ testID: 'counter-card-give-counter-btn' })).toHaveLength(0);
    });

    it('Scenario 3: In multi-turn negotiation, already responded offers maintain Counter Offer Sent and only latest awaiting offer is actionable', () => {
      // Current user is Transporter reviewing multi-turn negotiation history
      mockCurrentUser = {
        user_id: 'transporter-1',
        first_name: 'TestTransporter',
        role: 'transporter',
      };

      const multiTurnMessages = [
        // 1. Initial quote from Transporter (4000)
        {
          _id: 'msg-1',
          from_role: 'transporter',
          from_user_id: 'transporter-1',
          message_type: 'quote',
          quote_data: { total: 4000, quote_id: 'q-1' },
          quote_id: 'q-1',
          status: 'counter_offered',
          text: 'Quote 4000',
        },
        // 2. Shipper countered with 3500
        {
          _id: 'msg-2',
          from_role: 'shipper',
          from_user_id: 'shipper-1',
          message_type: 'counter_offer',
          quote_id: 'q-1',
          counter_amount: 3500,
          status: 'counter_offered',
          text: '💰 Counter Offer: INR 3500.00',
          to_user_id: 'transporter-1',
        },
        // 3. Transporter countered back with 3800
        {
          _id: 'msg-3',
          from_role: 'transporter',
          from_user_id: 'transporter-1',
          message_type: 'counter_offer',
          quote_id: 'q-1',
          counter_amount: 3800,
          status: 'counter_offered',
          text: '💰 Counter Offer: INR 3800.00',
          to_user_id: 'shipper-1',
        },
        // 4. Latest: Shipper countered again with 3600 (awaiting Transporter response)
        {
          _id: 'msg-4',
          from_role: 'shipper',
          from_user_id: 'shipper-1',
          message_type: 'counter_offer',
          quote_id: 'q-1',
          counter_amount: 3600,
          status: 'pending',
          text: '💰 Counter Offer: INR 3600.00',
          to_user_id: 'transporter-1',
        },
      ];

      const { tree } = renderWithQueryClient(<LoadChatScreen />, multiTurnMessages);

      // All counter offer cards are rendered (3 counter offers present)
      const allCounterCards = tree.root.findAllByProps({ testID: 'counter-offer-message-card' });
      expect(allCounterCards.length).toBeGreaterThanOrEqual(3);

      // Only EXACTLY ONE offer has actionable Accept and Give Counter Offer buttons: the latest one (msg-4)
      const acceptBtns = tree.root.findAllByProps({ testID: 'counter-card-accept-btn' });
      const directAcceptBtns = acceptBtns.filter((b: any) => b.parent?.props?.testID === 'counter-offer-message-card');
      expect(directAcceptBtns).toHaveLength(1);

      const giveCounterBtns = tree.root.findAllByProps({ testID: 'counter-card-give-counter-btn' });
      const directGiveBtns = giveCounterBtns.filter((b: any) => b.parent?.props?.testID === 'counter-offer-message-card');
      expect(directGiveBtns).toHaveLength(1);

      // msg-2 and msg-3 show non-actionable "Counter Offer Sent" status
      const sentStatusPills = tree.root.findAllByProps({ testID: 'counter-offer-sent-status' });
      expect(sentStatusPills.length).toBeGreaterThanOrEqual(2);
    });

    it('Scenario 3 (Persistence): Screen rerender or refetch preserves non-actionable status and does not restore hidden buttons', () => {
      mockCurrentUser = {
        user_id: 'shipper-1',
        first_name: 'TestShipper',
        role: 'shipper',
      };

      const messages = [
        {
          _id: 'msg-1',
          from_role: 'transporter',
          from_user_id: 'transporter-1',
          message_type: 'quote',
          quote_data: { total: 4000, quote_id: 'q-1' },
          quote_id: 'q-1',
          status: 'counter_offered',
          text: 'Quote 4000',
        },
        {
          _id: 'msg-2',
          from_role: 'shipper',
          from_user_id: 'shipper-1',
          message_type: 'counter_offer',
          quote_id: 'q-1',
          counter_amount: 3500,
          status: 'pending',
          text: '💰 Counter Offer: INR 3500.00',
          to_user_id: 'transporter-1',
        },
      ];

      const { tree, queryClient } = renderWithQueryClient(<LoadChatScreen />, messages);

      // For Shipper (sender of 3500), buttons must NOT be present
      expect(tree.root.findAllByProps({ testID: 'counter-card-accept-btn' })).toHaveLength(0);
      expect(tree.root.findAllByProps({ testID: 'counter-card-give-counter-btn' })).toHaveLength(0);
      expect(tree.root.findByProps({ testID: 'counter-offer-sent-status' })).toBeDefined();

      // Trigger re-render / simulated query refetch
      act(() => {
        queryClient.setQueryData(['load-chat', '6a7b1bc74fa1326d7151ca83'], {
          pages: [
            {
              raw: null,
              messages: [...messages],
              page: 1,
            },
          ],
          pageParams: [1],
        });
      });

      // After refetch, action buttons MUST STILL be hidden
      expect(tree.root.findAllByProps({ testID: 'counter-card-accept-btn' })).toHaveLength(0);
      expect(tree.root.findAllByProps({ testID: 'counter-card-give-counter-btn' })).toHaveLength(0);
      expect(tree.root.findByProps({ testID: 'counter-offer-sent-status' })).toBeDefined();
    });

    it('Failure handling: when API fails, error alert is shown and offer is not marked as sent locally', async () => {
      mockCurrentUser = {
        user_id: 'shipper-1',
        first_name: 'TestShipper',
        role: 'shipper',
      };

      (loadsApi.respondToQuote as jest.Mock).mockRejectedValueOnce(
        new Error('Network error submitting counter')
      );

      const alertSpy = jest.spyOn(Alert, 'alert');

      const messages = [
        {
          _id: 'quote-msg-1',
          from_role: 'transporter',
          from_user_id: 'transporter-1',
          from_company: 'Maersk Transport',
          message_type: 'quote',
          quote_data: {
            fleet_rent: 4000,
            toll: 0,
            driver: 0,
            taxes: 0,
            total: 4000,
            quote_id: 'q-4000',
          },
          quote_id: 'q-4000',
          status: 'pending',
          text: 'Initial quote 4000',
        },
      ];

      const { tree } = renderWithQueryClient(<LoadChatScreen />, messages);

      // Open counter modal
      const giveBtn = tree.root.findByProps({ testID: 'give-counter-btn' });
      act(() => {
        giveBtn.props.onPress();
      });

      const amountInput = tree.root.findByProps({ testID: 'counter-offer-amount-input' });
      act(() => {
        amountInput.props.onChangeText('3500');
      });

      // Submit
      const submitBtn = tree.root.findByProps({ testID: 'counter-offer-submit-btn' });
      await act(async () => {
        submitBtn.props.onPress();
      });

      // Error alert was displayed
      expect(alertSpy).toHaveBeenCalledWith(
        'Error',
        'Network error submitting counter'
      );

      // Action buttons remain intact on the original quote
      expect(tree.root.findByProps({ testID: 'quote-accept-btn' })).toBeDefined();
      expect(tree.root.findByProps({ testID: 'give-counter-btn' })).toBeDefined();

      alertSpy.mockRestore();
    });

    it('User Screenshot Scenario (Shipper Sender): 3 counter-offers (20000, 2000, 2000) with status pending never show action buttons for sender, all show Counter Offer Sent', () => {
      mockCurrentUser = {
        user_id: 'shipper-test-1',
        first_name: 'Vikas',
        role: 'shipper',
      };

      const screenshotMessages = [
        // Initial Quote from Transporter
        {
          _id: 'msg-q-1',
          from_role: 'transporter',
          from_user_id: 'transporter-test-1',
          from_company: 'Local Aggregators',
          message_type: 'quote',
          quote_data: { total: 1000, fleet_rent: 1000, quote_id: 'shared-quote-id' },
          quote_id: 'shared-quote-id',
          status: 'counter_offered',
          text: 'Quote breakdown',
        },
        // Counter Offer 1: 20000 (status: pending in MongoDB)
        {
          _id: 'msg-co-1',
          from_role: 'shipper',
          from_user_id: 'shipper-test-1',
          message_type: 'counter_offer',
          quote_id: 'shared-quote-id',
          counter_quote_id: 'shared-quote-id',
          counter_amount: 20000,
          status: 'pending',
          text: '💰 Counter Offer: INR 20000.00',
          to_user_id: 'transporter-test-1',
        },
        // Counter Offer 2: 2000 (status: pending in MongoDB)
        {
          _id: 'msg-co-2',
          from_role: 'shipper',
          from_user_id: 'shipper-test-1',
          message_type: 'counter_offer',
          quote_id: 'shared-quote-id',
          counter_quote_id: 'shared-quote-id',
          counter_amount: 2000,
          status: 'pending',
          text: '💰 Counter Offer: INR 2000.00',
          to_user_id: 'transporter-test-1',
        },
        // Counter Offer 3: 2000 (status: pending in MongoDB)
        {
          _id: 'msg-co-3',
          from_role: 'shipper',
          from_user_id: 'shipper-test-1',
          message_type: 'counter_offer',
          quote_id: 'shared-quote-id',
          counter_quote_id: 'shared-quote-id',
          counter_amount: 2000,
          status: 'pending',
          text: '💰 Counter Offer: INR 2000.00',
          to_user_id: 'transporter-test-1',
        },
      ];

      const { tree } = renderWithQueryClient(<LoadChatScreen />, screenshotMessages);

      // All 3 counter cards render
      const cards = tree.root.findAllByProps({ testID: 'counter-offer-message-card' });
      expect(cards.length).toBeGreaterThanOrEqual(3);

      // ZERO action buttons for the sender on all 3 cards!
      const acceptBtns = tree.root.findAllByProps({ testID: 'counter-card-accept-btn' });
      expect(acceptBtns).toHaveLength(0);

      const giveCounterBtns = tree.root.findAllByProps({ testID: 'counter-card-give-counter-btn' });
      expect(giveCounterBtns).toHaveLength(0);

      // All 3 cards display Counter Offer Sent
      const sentStatuses = tree.root.findAllByProps({ testID: 'counter-offer-sent-status' });
      expect(sentStatuses.length).toBeGreaterThanOrEqual(3);
    });

    it('User Screenshot Scenario (Transporter Recipient): Only the single latest counter-offer (2000) shows Accept and Give Counter Offer, superseded offers (20000, 2000) show Counter Offer Sent', () => {
      mockCurrentUser = {
        user_id: 'transporter-test-1',
        first_name: 'TransporterPartner',
        role: 'transporter',
      };

      const screenshotMessages = [
        // Initial Quote from Transporter
        {
          _id: 'msg-q-1',
          from_role: 'transporter',
          from_user_id: 'transporter-test-1',
          from_company: 'Local Aggregators',
          message_type: 'quote',
          quote_data: { total: 1000, fleet_rent: 1000, quote_id: 'shared-quote-id' },
          quote_id: 'shared-quote-id',
          status: 'counter_offered',
          text: 'Quote breakdown',
        },
        // Counter Offer 1: 20000 (status: pending in MongoDB)
        {
          _id: 'msg-co-1',
          from_role: 'shipper',
          from_user_id: 'shipper-test-1',
          message_type: 'counter_offer',
          quote_id: 'shared-quote-id',
          counter_quote_id: 'shared-quote-id',
          counter_amount: 20000,
          status: 'pending',
          text: '💰 Counter Offer: INR 20000.00',
          to_user_id: 'transporter-test-1',
        },
        // Counter Offer 2: 2000 (status: pending in MongoDB)
        {
          _id: 'msg-co-2',
          from_role: 'shipper',
          from_user_id: 'shipper-test-1',
          message_type: 'counter_offer',
          quote_id: 'shared-quote-id',
          counter_quote_id: 'shared-quote-id',
          counter_amount: 2000,
          status: 'pending',
          text: '💰 Counter Offer: INR 2000.00',
          to_user_id: 'transporter-test-1',
        },
        // Counter Offer 3: 2000 (status: pending in MongoDB)
        {
          _id: 'msg-co-3',
          from_role: 'shipper',
          from_user_id: 'shipper-test-1',
          message_type: 'counter_offer',
          quote_id: 'shared-quote-id',
          counter_quote_id: 'shared-quote-id',
          counter_amount: 2000,
          status: 'pending',
          text: '💰 Counter Offer: INR 2000.00',
          to_user_id: 'transporter-test-1',
        },
      ];

      const { tree } = renderWithQueryClient(<LoadChatScreen />, screenshotMessages);

      // All 3 counter cards render
      const cards = tree.root.findAllByProps({ testID: 'counter-offer-message-card' });
      expect(cards.length).toBeGreaterThanOrEqual(3);

      // EXACTLY ONE card has action buttons: the single latest offer (msg-co-3)
      const acceptBtns = tree.root.findAllByProps({ testID: 'counter-card-accept-btn' });
      const directAcceptBtns = acceptBtns.filter((b: any) => b.parent?.props?.testID === 'counter-offer-message-card');
      expect(directAcceptBtns).toHaveLength(1);

      const giveCounterBtns = tree.root.findAllByProps({ testID: 'counter-card-give-counter-btn' });
      const directGiveBtns = giveCounterBtns.filter((b: any) => b.parent?.props?.testID === 'counter-offer-message-card');
      expect(directGiveBtns).toHaveLength(1);

      // The 2 older superseded cards (msg-co-1, msg-co-2) display Counter Offer Sent
      const sentStatuses = tree.root.findAllByProps({ testID: 'counter-offer-sent-status' });
      expect(sentStatuses.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Shipper No Quote Empty State Screen', () => {
    it('displays dedicated empty screen with Messages header and truck illustration when shipper views load with no quotes', () => {
      mockCurrentUser.role = 'shipper';
      delete (mockRouteParams as any).quote_id;
      delete (mockRouteParams as any).quoteId;
      delete (mockRouteParams as any).quote_data;
      delete (mockRouteParams as any).quoteData;
      delete (mockRouteParams as any).quotedAmount;

      const { tree } = renderWithQueryClient(<LoadChatScreen />, []);

      const textNodes = tree.root.findAllByType('Text' as any);
      const allText = textNodes.map((n: any) => n.props.children).flat().join(' ');

      expect(allText).toContain('Messages');
      expect(allText).toContain('No transporter has quoted for this load yet');

      // Verify search input is present with placeholder
      const textInputs = tree.root.findAllByType('TextInput' as any);
      expect(textInputs.some((input: any) => input.props.placeholder === 'Enter Search Text...')).toBe(true);

      // Reset
      mockCurrentUser.role = 'transporter';
      (mockRouteParams as any).quote_id = 'quote-101';
    });
  });
});
