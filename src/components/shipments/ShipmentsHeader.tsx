import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  BellIcon,
  SearchIcon,
  UserIcon,
  FontFamily,
  ms,
  mvs,
  rf,
} from '../../helpers';
import ProfileBottomSheet from '../common/ProfileBottomSheet';
import { useUserRole } from '../../hooks/user/useUserRole';
import { useUserProfileQuery } from '../../hooks/user/useUserProfileQuery';
import { useLogout } from '../../hooks/auth/useLogout';

export interface ShipmentsHeaderProps {
  onNotificationPress?: () => void;
  onSearchPress?: () => void;
  onProfilePress?: () => void;
  hasUnreadNotifications?: boolean;
}

export const ShipmentsHeader: React.FC<ShipmentsHeaderProps> = ({
  onNotificationPress,
  onSearchPress,
  onProfilePress,
  hasUnreadNotifications = false,
}) => {
  const navigation = useNavigation<any>();
  const role = useUserRole();
  const { data: profile } = useUserProfileQuery();
  const { logout } = useLogout();
  const [isProfileSheetVisible, setIsProfileSheetVisible] = useState(false);

  const userInitials = profile?.first_name
    ? `${profile.first_name[0]}${profile.last_name ? profile.last_name[0] : ''}`.toUpperCase()
    : 'TH';
  const userName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ');

  const handleProfilePress = onProfilePress ?? (() => setIsProfileSheetVisible(true));
  const handleNotificationPress = onNotificationPress ?? (() => navigation.navigate('Notifications'));
  const handleSearchPress = onSearchPress ?? (() => navigation.navigate('SearchDrivers'));

  const hubTagText = role === 'shipper' ? 'SHIPPER HUB' : 'TRANSPORTER HUB';

  return (
    <View style={styles.container}>
      {/* Left: Brand logo + dynamic HUB subtitle (same row for shipper, below the logo for transporter) */}
      <View style={[styles.leftSection, role !== 'shipper' && styles.leftSectionStacked]}>
        <Text style={styles.brandTitle}>Fleetronix</Text>
        <Text style={[styles.hubTag, role !== 'shipper' && styles.hubTagStacked]} testID="header-hub-tag">
          {hubTagText}
        </Text>
      </View>

      {/* Right: Bell, Search, Avatar */}
      <View style={styles.rightSection}>
        <TouchableOpacity
          onPress={handleNotificationPress}
          activeOpacity={0.7}
          style={styles.iconBtn}
          accessibilityLabel="Notifications"
        >
          <View style={styles.bellWrapper}>
            <BellIcon width={ms(18)} height={mvs(18)} color="#64748B" />
            {hasUnreadNotifications && <View style={styles.notificationDot} />}
          </View>
        </TouchableOpacity>


        <TouchableOpacity
          onPress={handleSearchPress}
          activeOpacity={0.7}
          style={styles.iconBtn}
          accessibilityLabel="Search"
        >
          <SearchIcon width={ms(18)} height={mvs(18)} color="#64748B" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleProfilePress}
          activeOpacity={0.7}
          style={styles.profileBtn}
          accessibilityLabel="Profile"
        >
          <View style={styles.avatarCircle}>
            <UserIcon width={ms(16)} height={mvs(16)} color="#94A3B8" />
          </View>
        </TouchableOpacity>
      </View>

      <ProfileBottomSheet
        visible={isProfileSheetVisible}
        onClose={() => setIsProfileSheetVisible(false)}
        onViewProfile={() => navigation.navigate('Profile')}
        onLogout={logout}
        userInitials={userInitials}
        userName={userName || undefined}
        userEmail={profile?.email}
        userRole={role}
      />
    </View>
  );
};

export default ShipmentsHeader;

const styles = StyleSheet.create({
  container: {
    height: mvs(52),
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(16),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
  },
  leftSectionStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 0,
  },
  hubTagStacked: {
    marginTop: mvs(-1),
  },
  brandTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(19),
    color: '#DC2626',
    letterSpacing: -0.4,
  },
  hubTag: {
    fontFamily: FontFamily.medium,
    fontSize: rf(8.5),
    color: '#64748B',
    letterSpacing: 0.8,
    marginTop: mvs(2),
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(12),
  },
  iconBtn: {
    padding: ms(5),
    justifyContent: 'center',
    alignItems: 'center',
  },
  bellWrapper: {
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: mvs(-1),
    right: ms(-1),
    width: ms(7),
    height: ms(7),
    borderRadius: ms(3.5),
    backgroundColor: '#DC2626',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  profileBtn: {
    padding: ms(2),
  },
  avatarCircle: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
});

