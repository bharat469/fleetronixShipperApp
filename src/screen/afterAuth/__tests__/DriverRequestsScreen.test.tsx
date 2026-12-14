import React from 'react';
import renderer, { act } from 'react-test-renderer';

// Mock safe area context
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: any) => children,
}));

// Mock ProfileBottomSheet
jest.mock('../../../components/common/ProfileBottomSheet', () => 'ProfileBottomSheet');
jest.mock('../../../components/driverRequests/SelectLoadSheet', () => 'SelectLoadSheet');

// Mock navigation
const mockNavigate = jest.fn();
const mockDispatch = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
    dispatch: mockDispatch,
  }),
  DrawerActions: {
    openDrawer: () => ({ type: 'OPEN_DRAWER' }),
  },
}));

// Mock TransporterDrawerContext
const mockOpenTransporterDrawer = jest.fn();
jest.mock('../../../components/navigation/TransporterDrawerContext', () => ({
  useTransporterDrawer: () => ({
    openDrawer: mockOpenTransporterDrawer,
    closeDrawer: jest.fn(),
    toggleDrawer: jest.fn(),
    isDrawerOpen: false,
  }),
}));

// Mock user profile query
jest.mock('../../../hooks/user/useUserProfileQuery', () => ({
  useUserProfileQuery: () => ({
    data: {
      first_name: 'Saqib',
      last_name: 'Chaudhary',
      email: 'saqib@fleetronix.com',
      role: 'transporter',
    },
  }),
}));

// Mock logout
jest.mock('../../../hooks/auth/useLogout', () => ({
  useLogout: () => ({
    logout: jest.fn(),
  }),
}));

// Mock notifications
jest.mock('../../../hooks/notifications/useNotificationUnreadCount', () => ({
  useNotificationUnreadCount: () => ({
    hasUnread: true,
  }),
}));

// Mock useDriverRequests hook
const mockUseDriverRequests = jest.fn();
jest.mock('../../../hooks/transporter/useDriverRequests', () => ({
  useDriverRequests: (params: any, options: any) => mockUseDriverRequests(params, options),
  useRespondToDriverRequest: () => ({ mutate: jest.fn(), isPending: false, variables: undefined }),
}));

import { DriverRequestsScreen } from '../DriverRequestsScreen';

describe('DriverRequestsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const mockItems = [
    {
      id: 'req-1',
      request_number: 'DR20261009004',
      request_type: 'public' as const,
      origin: 'Agartala',
      destination: 'Ajmer',
      from_date: '2026-10-10',
      to_date: '2026-10-13',
      vehicle_type: 'Container Truck',
      status: 'pending',
    },
    {
      id: 'req-2',
      request_number: 'DR20261009002',
      request_type: 'public' as const,
      origin: 'Agra',
      destination: 'Ahmedabad',
      from_date: '2026-10-08',
      to_date: '2026-10-18',
      vehicle_type: 'Flatbed Trailer',
      status: 'pending',
    },
  ];

  it('renders breadcrumb header and all three tabs', () => {
    mockUseDriverRequests.mockReturnValue({
      data: {
        items: mockItems,
        total: 2,
        page: 1,
        per_page: 20,
        pages: 1,
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: jest.fn(),
    });

    let tree: any;
    act(() => {
      tree = renderer.create(<DriverRequestsScreen />);
    });

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('Driver Request');
    expect(textContents).toContain('Open Requests');
    expect(textContents).toContain('Public Listing');
    expect(textContents).toContain('Driver Requested');
    expect(textContents).toContain('Accepted Request');
    expect(textContents).toContain('DR20261009004');
    expect(textContents).toContain('DR20261009002');
  });

  it('opens drawer when hamburger menu button is clicked', () => {
    mockUseDriverRequests.mockReturnValue({
      data: { items: [], total: 0, page: 1, per_page: 20, pages: 1 },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: jest.fn(),
    });

    let tree: any;
    act(() => {
      tree = renderer.create(<DriverRequestsScreen />);
    });

    const menuBtn = tree.root.findByProps({ testID: 'driver-requests-menu-btn' });
    act(() => {
      menuBtn.props.onPress();
    });

    expect(mockOpenTransporterDrawer).toHaveBeenCalledTimes(1);
  });

  it('switches tabs and fetches with corresponding tab parameters', () => {
    mockUseDriverRequests.mockReturnValue({
      data: { items: [], total: 0, page: 1, per_page: 20, pages: 1 },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: jest.fn(),
    });

    let tree: any;
    act(() => {
      tree = renderer.create(<DriverRequestsScreen />);
    });

    // Initially Public Listing
    expect(mockUseDriverRequests).toHaveBeenLastCalledWith(
      expect.objectContaining({
        tab: 'public_listing',
        page: 1,
        per_page: 20,
        sort_by: 'created_at',
        sort_order: 'desc',
      }),
      undefined
    );

    // Switch to Driver Requested
    const driverReqTab = tree.root.findByProps({ testID: 'tab-driver_requested' });
    act(() => {
      driverReqTab.props.onPress();
    });

    expect(mockUseDriverRequests).toHaveBeenLastCalledWith(
      expect.objectContaining({
        tab: 'driver_requested',
        page: 1,
        per_page: 20,
        sort_by: 'created_at',
        sort_order: 'desc',
      }),
      undefined
    );

    // Switch to Accepted Request
    const acceptedTab = tree.root.findByProps({ testID: 'tab-accepted' });
    act(() => {
      acceptedTab.props.onPress();
    });

    expect(mockUseDriverRequests).toHaveBeenLastCalledWith(
      expect.objectContaining({
        tab: 'accepted',
        page: 1,
        per_page: 20,
        sort_by: 'created_at',
        sort_order: 'desc',
      }),
      undefined
    );
  });

  it('displays empty state when no items are returned', () => {
    mockUseDriverRequests.mockReturnValue({
      data: { items: [], total: 0, page: 1, per_page: 20, pages: 1 },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: jest.fn(),
    });

    let tree: any;
    act(() => {
      tree = renderer.create(<DriverRequestsScreen />);
    });

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('No Public Requests Found');
  });

  it('displays error state with retry when request fails', () => {
    const refetchMock = jest.fn();
    mockUseDriverRequests.mockReturnValue({
      data: undefined,
      isLoading: false,
      isFetching: false,
      isError: true,
      error: { message: 'Network connection error' },
      refetch: refetchMock,
    });

    let tree: any;
    act(() => {
      tree = renderer.create(<DriverRequestsScreen />);
    });

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('Failed to Load Requests');
    expect(textContents).toContain('Network connection error');
  });
});
