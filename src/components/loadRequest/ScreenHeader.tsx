import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MenuIcon, BellIcon, SearchIcon, FontFamily, ms, mvs, rf } from '../../helpers';

interface ScreenHeaderProps {
  showMenu?: boolean;
  onMenuPress?: () => void;
  onNotificationPress?: () => void;
  onSearchPress?: () => void;
  onProfilePress?: () => void;
  userInitials?: string;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  showMenu = false,
  onMenuPress,
  onNotificationPress,
  onSearchPress,
  onProfilePress,
  userInitials = 'SA',
}) => {
  return (
    <View style={styles.container}>
      {/* Left Section: Menu (optional) + Fleetronix Brand Header */}
      <View style={styles.leftSection}>
        {showMenu && (
          <TouchableOpacity onPress={onMenuPress} activeOpacity={0.7} style={styles.iconBtn}>
            <MenuIcon width={ms(20)} height={mvs(20)} color="#1E293B" />
          </TouchableOpacity>
        )}

        <View style={styles.brandWrapper}>
          <Text style={styles.brandTitle}>Fleetronix</Text>
          <Text style={styles.brandSubtitle}>SHIPPER HUB</Text>
        </View>
      </View>

      {/* Right Section: Search, Bell Notification, Navy Profile Avatar */}
      <View style={styles.rightSection}>
        <TouchableOpacity onPress={onSearchPress} activeOpacity={0.7} style={styles.iconBtn}>
          <SearchIcon width={ms(18)} height={mvs(18)} color="#475569" />
        </TouchableOpacity>

        <TouchableOpacity onPress={onNotificationPress} activeOpacity={0.7} style={styles.iconBtn}>
          <View style={styles.bellWrapper}>
            <BellIcon width={ms(18)} height={mvs(18)} color="#475569" />
            <View style={styles.notificationDot} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity onPress={onProfilePress} activeOpacity={0.7} style={styles.profileBtn}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{userInitials}</Text>
          </View>
        </TouchableOpacity>
      </View>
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
