import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MenuIcon, BellIcon, SearchIcon, FontFamily, ms, mvs, rf } from '../../helpers';
import ProfileBottomSheet from '../common/ProfileBottomSheet';
import { useUserRole } from '../../hooks/user/useUserRole';
import { useUserProfileQuery } from '../../hooks/user/useUserProfileQuery';
import { useLogout } from '../../hooks/auth/useLogout';
import { useNotificationUnreadCount } from '../../hooks/notifications/useNotificationUnreadCount';
import { useNotificationSocket } from '../../hooks/notifications/useNotificationSocket';
import { useTransporterDrawer } from '../navigation/TransporterDrawerContext';

interface ScreenHeaderProps {
  showMenu?: boolean;
  onMenuPress?: () => void;
  onNotificationPress?: () => void;
  onSearchPress?: () => void;
  /** Overrides the default behaviour (opening the profile bottom sheet) */
  onProfilePress?: () => void;
  userInitials?: string;
  /** Controls the subtitle text. Defaults to the logged-in user's role. */
  persona?: 'shipper' | 'transporter';
  hasUnreadNotifications?: boolean;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  showMenu = false,
  onMenuPress,
  onNotificationPress,
  onSearchPress,
  onProfilePress,
  userInitials = 'SA',
  persona,
  hasUnreadNotifications,
}) => {
  const navigation = useNavigation<any>();
  const role = useUserRole();
  const { data: profile } = useUserProfileQuery();
  const { logout } = useLogout();
  const { hasUnread } = useNotificationUnreadCount();
  const { openDrawer: openTransporterDrawer } = useTransporterDrawer();
  useNotificationSocket();
  const [isProfileSheetVisible, setIsProfileSheetVisible] = useState(false);

  const showNotificationDot = hasUnreadNotifications !== undefined ? hasUnreadNotifications : hasUnread;

  const resolvedPersona = persona ?? role;
  const subtitleText = resolvedPersona === 'transporter' ? 'TRANSPORTER HUB' : 'SHIPPER HUB';
  const userName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ');

  const handleProfilePress = onProfilePress ?? (() => setIsProfileSheetVisible(true));
  const handleSearchPress = onSearchPress ?? (() => navigation.navigate('SearchDrivers'));
  const handleNotificationPress = onNotificationPress ?? (() => navigation.navigate('Notifications'));
  const handleMenuPress = onMenuPress ?? (() => {
    openTransporterDrawer();
  });

  return (
    <View style={styles.container}>
      {/* Left Section: Menu (optional) + Fleetronix Brand Header */}
      <View style={styles.leftSection}>
        {showMenu && (
          <TouchableOpacity onPress={handleMenuPress} activeOpacity={0.7} style={styles.iconBtn}>
            <MenuIcon width={ms(20)} height={mvs(20)} color="#1E293B" />
          </TouchableOpacity>
        )}

        <View style={styles.brandWrapper}>
          <Text style={styles.brandTitle}>Fleetronix</Text>
          <Text style={styles.brandSubtitle}>{subtitleText}</Text>
        </View>
      </View>

      {/* Right Section: Search, Bell Notification, Navy Profile Avatar */}
      <View style={styles.rightSection}>
        <TouchableOpacity onPress={handleSearchPress} activeOpacity={0.7} style={styles.iconBtn}>
          <SearchIcon width={ms(18)} height={mvs(18)} color="#475569" />
        </TouchableOpacity>

        <TouchableOpacity onPress={handleNotificationPress} activeOpacity={0.7} style={styles.iconBtn}>
          <View style={styles.bellWrapper}>
            <BellIcon width={ms(18)} height={mvs(18)} color="#475569" />
            {showNotificationDot && <View style={styles.notificationDot} />}
          </View>
        </TouchableOpacity>


        <TouchableOpacity onPress={handleProfilePress} activeOpacity={0.7} style={styles.profileBtn}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{userInitials}</Text>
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

export default ScreenHeader;

const styles = StyleSheet.create({
  container: {
    height: mvs(56),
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
  brandWrapper: {
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(18),
    color: '#DC2626',
    letterSpacing: -0.3,
    lineHeight: mvs(20),
  },
  brandSubtitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(9),
    color: '#475569',
    letterSpacing: 0.8,
    marginTop: mvs(-1),
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(14),
  },
  iconBtn: {
    padding: ms(4),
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
    width: ms(34),
    height: ms(34),
    borderRadius: ms(17),
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#FFFFFF',
  },
});
