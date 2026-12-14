import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import DriverResultCard from '../DriverResultCard';
import driverRequestsApi from '../../../api/driverRequestsApi';

jest.mock('../../../api/driverRequestsApi', () => ({
  createDirectDriverRequest: jest.fn(),
  createPublicDriverRequest: jest.fn(),
}));

describe('DriverResultCard', () => {
  let queryClient: QueryClient;

  const mockDriver = {
    id: '6a605f9e42df8eb032e6994b',
    driver_name: 'Sahil Modi',
    phone: '9560763295',
    rating: 4,
    status: 'On_trip',
    supported_vehicles: ['Closed Body Truck', 'Container Truck', 'Flatbed Truck'],
    operates_in: 'Operates in: Andhra Pradesh, Arunachal Pradesh, Assam',
    languages: 'English',
  };

  const mockSearchParams = {
    origin_id: '6a5a2a9366dc457cce18cf9a',
    destination_id: '6a5a2a9366dc457cce18d11d',
    from_date: '2026-10-10',
    to_date: '2026-10-14',
    vehicle_type_id: '6a5a2a9266dc457cce18cebc',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  const renderCard = (props = {}) => {
    return renderer.create(
      <QueryClientProvider client={queryClient}>
        <DriverResultCard
          driver={mockDriver}
          searchParams={mockSearchParams}
          {...props}
        />
      </QueryClientProvider>
    );
  };

  it('renders driver name, phone, rating, On_trip status, vehicles, routes, languages, and Connect button', () => {
    let tree: any;
    act(() => {
      tree = renderCard();
    });

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('Sahil Modi');
    expect(textContents).toContain('9560763295');
    expect(textContents).toContain('4');
    expect(textContents).toContain('On_trip');
    expect(textContents).toContain('Closed Body Truck');
    expect(textContents).toContain('Operates in:');
    expect(textContents).toContain('English');
    expect(textContents).toContain('Connect');
  });

  it('calls direct driver request API with exact specified payload and changes button label to Requested', async () => {
    (driverRequestsApi.createDirectDriverRequest as jest.Mock).mockResolvedValueOnce({
      success: true,
      message: 'Direct request created',
    });

    let tree: any;
    act(() => {
      tree = renderCard();
    });

    const connectBtn = tree.root.find(
      (node: any) => node.props?.accessibilityLabel === 'Connect'
    );
    expect(connectBtn).toBeDefined();

    await act(async () => {
      await connectBtn.props.onPress();
    });

    // Check that driver request API was called with exact payload
    expect(driverRequestsApi.createDirectDriverRequest).toHaveBeenCalledWith({
      request_type: 'direct',
      driver_id: '6a605f9e42df8eb032e6994b',
      origin_id: '6a5a2a9366dc457cce18cf9a',
      destination_id: '6a5a2a9366dc457cce18d11d',
      from_date: '2026-10-10',
      to_date: '2026-10-14',
      vehicle_type_id: '6a5a2a9266dc457cce18cebc',
    });

    // Button accessibilityLabel and text should now be 'Requested'
    const requestedBtn = tree.root.find(
      (node: any) => node.props?.accessibilityLabel === 'Requested'
    );
    expect(requestedBtn).toBeDefined();
  });

  it('renders Requested state initially when isRequested prop is true and disables button', () => {
    let tree: any;
    act(() => {
      tree = renderCard({ isRequested: true });
    });

    const requestedBtn = tree.root.find(
      (node: any) => node.props?.accessibilityLabel === 'Requested'
    );
    expect(requestedBtn).toBeDefined();
    expect(requestedBtn.props.disabled).toBe(true);
  });
});
