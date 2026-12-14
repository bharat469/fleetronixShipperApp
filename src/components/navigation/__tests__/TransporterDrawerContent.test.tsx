import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { TransporterDrawerContent } from '../TransporterDrawerContent';

// Mock safe area context
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: any) => children,
}));

// Mock hooks
jest.mock('../../../hooks/user/useUserProfileQuery', () => ({
  useUserProfileQuery: () => ({
    data: {
      first_name: 'Saqib',
      last_name: 'Chaudhary',
      email: 'saqib@fleetronix.com',
      role: 'transporter',
    },
    isLoading: false,
  }),
}));

describe('TransporterDrawerContent', () => {
  const createMockProps = (activeRoute = 'MainTabs'): any => ({
    state: {
      routes: [{ name: activeRoute, key: '1' }],
      index: 0,
      routeNames: [activeRoute],
      history: [],
      type: 'drawer',
      stale: false,
    },
    navigation: {
      navigate: jest.fn(),
      closeDrawer: jest.fn(),
      openDrawer: jest.fn(),
      toggleDrawer: jest.fn(),
    },
    descriptors: {},
  });

  it('renders Fleetronix brand header and Transporter Hub subtitle', () => {
    const props = createMockProps();
    let tree: any;
    act(() => {
      tree = renderer.create(<TransporterDrawerContent {...props} />);
    });

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('Fleetronix');
    expect(textContents).toContain('Transporter Hub');
  });

  it('renders all 8 menu items from reference screenshot', () => {
    const props = createMockProps();
    let tree: any;
    act(() => {
      tree = renderer.create(<TransporterDrawerContent {...props} />);
    });

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('Dashboard');
    expect(textContents).toContain('Search Driver');
    expect(textContents).toContain('My Account');
    expect(textContents).toContain('Load Request');
    expect(textContents).toContain('Shipments');
    expect(textContents).toContain('Payments');
    expect(textContents).toContain('Driver Request');
    expect(textContents).toContain('Independent Trip Creation');
  });

  it('renders user profile footer with user name', () => {
    const props = createMockProps();
    let tree: any;
    act(() => {
      tree = renderer.create(<TransporterDrawerContent {...props} />);
    });

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('Saqib Chaudhary');
  });

  it('navigates to DriverRequests when Driver Request menu item is tapped', () => {
    const props = createMockProps();
    let tree: any;
    act(() => {
      tree = renderer.create(<TransporterDrawerContent {...props} />);
    });

    const driverReqBtn = tree.root.findByProps({ testID: 'drawer-item-driver-request' });
    act(() => {
      driverReqBtn.props.onPress();
    });

    expect(props.navigation.closeDrawer).toHaveBeenCalledTimes(1);
    expect(props.navigation.navigate).toHaveBeenCalledWith('DriverRequests', undefined);
  });

  it('navigates to Dashboard tab when Dashboard is tapped', () => {
    const props = createMockProps();
    let tree: any;
    act(() => {
      tree = renderer.create(<TransporterDrawerContent {...props} />);
    });

    const dashboardBtn = tree.root.findByProps({ testID: 'drawer-item-dashboard' });
    act(() => {
      dashboardBtn.props.onPress();
    });

    expect(props.navigation.closeDrawer).toHaveBeenCalledTimes(1);
    expect(props.navigation.navigate).toHaveBeenCalledWith('HomeTabs', { screen: 'Dashboard' });
  });

  it('navigates to SearchDrivers when Search Driver is tapped', () => {
    const props = createMockProps();
    let tree: any;
    act(() => {
      tree = renderer.create(<TransporterDrawerContent {...props} />);
    });

    const searchDriverBtn = tree.root.findByProps({ testID: 'drawer-item-search-driver' });
    act(() => {
      searchDriverBtn.props.onPress();
    });

    expect(props.navigation.closeDrawer).toHaveBeenCalledTimes(1);
    expect(props.navigation.navigate).toHaveBeenCalledWith('SearchDrivers', undefined);
  });

  it('opens the Independent Trip Creation screen from the menu', () => {
    const props = createMockProps();
    let tree: any;
    act(() => {
      tree = renderer.create(<TransporterDrawerContent {...props} />);
    });
    const item = tree.root.findByProps({ testID: 'drawer-item-trip-creation' });
    act(() => {
      item.props.onPress();
    });
    expect(props.navigation.closeDrawer).toHaveBeenCalledTimes(1);
    expect(props.navigation.navigate).toHaveBeenCalledWith('IndependentTrip', undefined);
  });

  it('toggles My Account submenu when clicked', () => {
    const props = createMockProps();
    let tree: any;
    act(() => {
      tree = renderer.create(<TransporterDrawerContent {...props} />);
    });

    const myAccountBtn = tree.root.findByProps({ testID: 'drawer-item-my-account' });
    act(() => {
      myAccountBtn.props.onPress();
    });

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');
    expect(textContents).toContain('View Profile');
  });
});
