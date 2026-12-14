import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ms, mvs, rf } from '../../helpers/dimensions';
import { FontFamily } from '../../helpers/fonts';
import {
  PulseActivityIcon,
  SearchIcon,
  CoinsStackIcon,
  ChevronDownIcon,
  CrossedArrowsIcon,
  TabShipmentIcon,
  VerifiedBadgeIcon,
  UserIcon,
} from '../../helpers/svgs';
import { useUserProfileQuery } from '../../hooks/user/useUserProfileQuery';

export interface TransporterDrawerContentProps {
  state?: {
    routes: Array<{ name: string; key?: string }>;
    index: number;
    [key: string]: any;
  };
  navigation: {
    navigate: (name: string, params?: any) => void;
    closeDrawer?: () => void;
    openDrawer?: () => void;
    toggleDrawer?: () => void;
    [key: string]: any;
  };
  [key: string]: any;
}

export const TransporterDrawerContent: React.FC<TransporterDrawerContentProps> = ({
  state,
  navigation,
}) => {
  const insets = useSafeAreaInsets();
  const { data: userProfile } = useUserProfileQuery();
  const [isAccountExpanded, setIsAccountExpanded] = useState(false);

  // Active route detection
  const activeRouteName = state?.routes?.[state?.index ?? 0]?.name || 'Dashboard';

  const userName =
    userProfile?.first_name && userProfile?.last_name
      ? `${userProfile.first_name} ${userProfile.last_name}`
      : userProfile?.first_name || 'Saqib Chaudhary';

  const userInitials =
    userProfile?.first_name && userProfile?.last_name
      ? `${userProfile.first_name[0]}${userProfile.last_name[0]}`.toUpperCase()
      : 'SC';

  const handleNavigate = (route: string, params?: any) => {
    if (typeof navigation.closeDrawer === 'function') {
      navigation.closeDrawer();
    }
    if (route === 'Dashboard') {
      navigation.navigate('HomeTabs', { screen: 'Dashboard' });
    } else if (route === 'Loads') {
      navigation.navigate('HomeTabs', { screen: 'Loads' });
    } else if (route === 'Shipments') {
      navigation.navigate('HomeTabs', { screen: 'Shipments' });
    } else if (route === 'Payments') {
      navigation.navigate('HomeTabs', { screen: 'Payments' });
    } else {
      navigation.navigate(route, params);
    }
  };

  const isDriverRequestActive = activeRouteName === 'DriverRequests';

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, mvs(16)), paddingBottom: Math.max(insets.bottom, mvs(16)) }]}>
      {/* Brand Header */}
      <View style={styles.brandHeader}>
        <Text style={styles.brandTitle}>Fleetronix</Text>
        <Text style={styles.brandSubtitle}>Transporter Hub</Text>
      </View>

      {/* Menu Items List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.menuList}
      >
        {/* 1. Dashboard */}
        <TouchableOpacity
          style={[styles.menuItem, activeRouteName === 'MainTabs' && !isDriverRequestActive ? styles.menuItemDefault : null]}
          activeOpacity={0.7}
          onPress={() => handleNavigate('Dashboard')}
          testID="drawer-item-dashboard"
        >
          <View style={styles.menuIconWrapper}>
            <PulseActivityIcon width={ms(20)} height={mvs(20)} color="#64748B" />
          </View>
          <Text style={styles.menuLabel}>Dashboard</Text>
        </TouchableOpacity>

        {/* 2. Search Driver */}
        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          onPress={() => handleNavigate('SearchDrivers')}
          testID="drawer-item-search-driver"
        >
          <View style={styles.menuIconWrapper}>
            <SearchIcon width={ms(18)} height={mvs(18)} color="#64748B" />
          </View>
          <Text style={styles.menuLabel}>Search Driver</Text>
        </TouchableOpacity>


        {/* 3. My Account */}
        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          onPress={() => setIsAccountExpanded(!isAccountExpanded)}
          testID="drawer-item-my-account"
        >
          <View style={styles.menuIconWrapper}>
            <CoinsStackIcon width={ms(18)} height={mvs(18)} color="#64748B" />
          </View>
          <Text style={[styles.menuLabel, { flex: 1 }]}>My Account</Text>
          <View style={[styles.chevronWrapper, isAccountExpanded && styles.chevronRotated]}>
            <ChevronDownIcon width={ms(16)} height={mvs(16)} color="#64748B" />
          </View>
        </TouchableOpacity>

        {/* Sub-menu if expanded */}
        {isAccountExpanded && (
          <View style={styles.subAccountMenu}>
            <TouchableOpacity
              style={styles.subMenuItem}
              onPress={() => handleNavigate('Profile')}
              activeOpacity={0.7}
            >
              <Text style={styles.subMenuLabel}>View Profile</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 4. Load Request */}
        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          onPress={() => handleNavigate('Loads')}
          testID="drawer-item-load-request"
        >
          <View style={styles.menuIconWrapper}>
            <CrossedArrowsIcon width={ms(18)} height={mvs(18)} color="#64748B" />
          </View>
          <Text style={styles.menuLabel}>Load Request</Text>
        </TouchableOpacity>

        {/* 5. Shipments */}
        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          onPress={() => handleNavigate('Shipments')}
          testID="drawer-item-shipments"
        >
          <View style={styles.menuIconWrapper}>
            <TabShipmentIcon width={ms(20)} height={mvs(18)} color="#64748B" />
          </View>
          <Text style={styles.menuLabel}>Shipments</Text>
        </TouchableOpacity>

        {/* 6. Payments */}
        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          onPress={() => handleNavigate('Payments')}
          testID="drawer-item-payments"
        >
          <View style={styles.menuIconWrapper}>
            <VerifiedBadgeIcon width={ms(18)} height={mvs(18)} color="#64748B" />
          </View>
          <Text style={styles.menuLabel}>Payments</Text>
        </TouchableOpacity>

        {/* 7. Driver Request (Highlighted Active Item) */}
        <TouchableOpacity
          style={[styles.menuItem, isDriverRequestActive ? styles.menuItemActive : null]}
          activeOpacity={0.7}
          onPress={() => handleNavigate('DriverRequests')}
          testID="drawer-item-driver-request"
        >
          <View style={styles.menuIconWrapper}>
            <VerifiedBadgeIcon
              width={ms(18)}
              height={mvs(18)}
              color={isDriverRequestActive ? '#0F172A' : '#64748B'}
            />
          </View>
          <Text
            style={[
              styles.menuLabel,
              isDriverRequestActive ? styles.menuLabelActive : null,
            ]}
          >
            Driver Request
          </Text>
        </TouchableOpacity>

        {/* 8. Independent Trip Creation */}
        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          onPress={() => handleNavigate('IndependentTrip')}
          testID="drawer-item-trip-creation"
        >
          <View style={styles.menuIconWrapper}>
            <VerifiedBadgeIcon width={ms(18)} height={mvs(18)} color="#64748B" />
          </View>
          <Text style={styles.menuLabel}>Independent Trip Creation</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Bottom Profile Row */}
      <TouchableOpacity
        style={styles.footerProfileRow}
        activeOpacity={0.8}
        onPress={() => handleNavigate('Profile')}
        testID="drawer-footer-profile"
      >
        <View style={styles.profileAvatar}>
          <UserIcon width={ms(18)} height={mvs(18)} color="#0F172A" />
        </View>
        <Text numberOfLines={1} style={styles.profileName}>
          {userName}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default TransporterDrawerContent;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8F8',
    paddingHorizontal: ms(20),
    justifyContent: 'space-between',
  },
  brandHeader: {
    marginTop: mvs(10),
    marginBottom: mvs(24),
    paddingHorizontal: ms(4),
  },
  brandTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(24),
    color: '#DC2626',
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#64748B',
    marginTop: mvs(2),
  },
  menuList: {
    flexGrow: 1,
    gap: mvs(6),
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: mvs(10),
    paddingHorizontal: ms(12),
    borderRadius: ms(10),
  },
  menuItemDefault: {
    backgroundColor: 'transparent',
  },
  menuItemActive: {
    backgroundColor: '#FCE8E8',
  },
  menuIconWrapper: {
    width: ms(26),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: ms(12),
  },
  menuLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(15),
    color: '#64748B',
    flexShrink: 1,
  },
  menuLabelActive: {
    fontFamily: FontFamily.bold,
    color: '#0F172A',
  },
  chevronWrapper: {
    marginLeft: ms(6),
  },
  chevronRotated: {
    transform: [{ rotate: '180deg' }],
  },
  subAccountMenu: {
    paddingLeft: ms(44),
    paddingVertical: mvs(4),
  },
  subMenuItem: {
    paddingVertical: mvs(6),
  },
  subMenuLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(14),
    color: '#475569',
  },
  footerProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: mvs(16),
    paddingBottom: mvs(8),
    borderTopWidth: 1,
    borderTopColor: '#FEE2E2',
    gap: ms(12),
  },
  profileAvatar: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#0F172A',
  },
  profileName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
    flex: 1,
  },
});
