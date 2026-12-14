import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text, StyleSheet } from 'react-native';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: jest.fn() }) }));
let mockRole = 'transporter';
jest.mock('../../../hooks/user/useUserRole', () => ({ useUserRole: () => mockRole }));
jest.mock('../../../hooks/user/useUserProfileQuery', () => ({ useUserProfileQuery: () => ({ data: undefined }) }));
jest.mock('../../../hooks/auth/useLogout', () => ({ useLogout: () => ({ logout: jest.fn() }) }));
jest.mock('../../../hooks/notifications/useNotificationUnreadCount', () => ({
  useNotificationUnreadCount: () => ({ hasUnread: false }),
}));
jest.mock('../../../hooks/notifications/useNotificationSocket', () => ({ useNotificationSocket: jest.fn() }));
jest.mock('../../navigation/TransporterDrawerContext', () => ({ useTransporterDrawer: () => ({ openDrawer: jest.fn() }) }));
jest.mock('../../common/ProfileBottomSheet', () => 'ProfileBottomSheet');

import ScreenHeader from '../ScreenHeader';
import ShipmentsHeader from '../../shipments/ShipmentsHeader';

const texts = (tree: any): string[] =>
  tree.root.findAllByType(Text).map((t: any) => [].concat(t.props.children).join(''));

const render = (el: React.ReactElement) => {
  let tree: any;
  act(() => {
    tree = renderer.create(el);
  });
  return tree;
};

// The Text's parent View lays the logo and hub label out in a column (label below the logo)
const isBelowLogo = (tree: any, label: string) => {
  const hub = tree.root.findAllByType(Text).find((t: any) => [].concat(t.props.children).join('') === label);
  const style = StyleSheet.flatten(hub.parent.props.style) || {};
  return style.flexDirection === undefined || style.flexDirection === 'column';
};

describe('TRP-37: "Transporter Hub" below the Fleetronix logo', () => {
  it('ScreenHeader (Dashboard, Loads, Profile) spells TRANSPORTER HUB below the logo', () => {
    mockRole = 'transporter';
    const tree = render(<ScreenHeader userInitials="SC" />);
    const shown = texts(tree);
    expect(shown).toContain('Fleetronix');
    expect(shown).toContain('TRANSPORTER HUB');
    expect(shown).not.toContain('TRANSPORT HUB');
    expect(isBelowLogo(tree, 'TRANSPORTER HUB')).toBe(true);
  });

  it('ShipmentsHeader (Shipments, Payments) shows TRANSPORTER HUB below the logo', () => {
    mockRole = 'transporter';
    const tree = render(<ShipmentsHeader />);
    expect(texts(tree)).toContain('TRANSPORTER HUB');
    expect(isBelowLogo(tree, 'TRANSPORTER HUB')).toBe(true);
  });

  it('shipper headers are unchanged', () => {
    mockRole = 'shipper';
    expect(texts(render(<ScreenHeader userInitials="VC" />))).toContain('SHIPPER HUB');
    const tree = render(<ShipmentsHeader />);
    expect(texts(tree)).toContain('SHIPPER HUB');
    // still beside the logo for the shipper
    expect(isBelowLogo(tree, 'SHIPPER HUB')).toBe(false);
  });
});
