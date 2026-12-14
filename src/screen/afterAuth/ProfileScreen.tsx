import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { Colors, FontFamily, ms, mvs, rf } from '../../helpers';
import { useUserRole } from '../../hooks/user/useUserRole';
import { useUserProfileQuery } from '../../hooks/user/useUserProfileQuery';
import { useLogout } from '../../hooks/auth/useLogout';
import ShipperProfile from '../../components/profile/ShipperProfile';
import TransporterProfile from '../../components/profile/TransporterProfile';
import ScreenHeader from '../../components/loadRequest/ScreenHeader';

const BackHeader: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <View style={styles.backHeader}>
    <TouchableOpacity
      onPress={onBack}
      activeOpacity={0.7}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      style={styles.backBtn}
    >
      <Svg width={ms(22)} height={ms(22)} viewBox="0 0 24 24" fill="none">
        <Path d="M15 18l-6-6 6-6" stroke="#0F172A" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </TouchableOpacity>
    <Text style={styles.backTitle}>My Profile</Text>
  </View>
);

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  // Opened as a stack screen (transporter) rather than as a bottom tab (shipper)
  const isStackScreen = navigation.getState()?.type === 'stack';
  const role = useUserRole();
  const { data: profile, isLoading } = useUserProfileQuery();
  const { logout } = useLogout();

  const userInitials = profile?.first_name && profile?.last_name
    ? `${profile.first_name[0]}${profile.last_name[0]}`.toUpperCase()
    : profile?.first_name
    ? profile.first_name.slice(0, 2).toUpperCase()
    : 'VC';

  const header = isStackScreen ? (
    <BackHeader onBack={() => navigation.goBack()} />
  ) : (
    <ScreenHeader showMenu={false} userInitials={userInitials} />
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
        {header}
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.primary.main} />
          <Text style={styles.loadingText}>Resolving Profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      {header}

      {role === 'shipper' ? (
        <ShipperProfile />
      ) : role === 'transporter' ? (
        <TransporterProfile />
      ) : (
        <View style={styles.unknownContainer}>
          <View style={styles.unknownCard}>
            <Text style={styles.unknownTitle}>Unknown Account Type</Text>
            <Text style={styles.unknownSubtitle}>
              Unable to determine account type. Please contact support or log in again.
            </Text>
            <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.85}>
              <Text style={styles.logoutText}>Log Out</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  backHeader: {
    height: mvs(56),
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(12),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: ms(8),
  },
  backBtn: {
    padding: ms(4),
  },
  backTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(17),
    color: '#0F172A',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: mvs(12),
  },
  loadingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#697386',
  },
  unknownContainer: {
    flex: 1,
    padding: ms(20),
    justifyContent: 'center',
    alignItems: 'center',
  },
  unknownCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    padding: ms(24),
    borderWidth: 1,
    borderColor: '#EFEFEF',
    alignItems: 'center',
    gap: mvs(12),
    width: '100%',
  },
  unknownTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(17),
    color: '#151B2B',
  },
  unknownSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#697386',
    textAlign: 'center',
    lineHeight: mvs(18),
  },
  logoutBtn: {
    backgroundColor: '#CA1C24',
    paddingHorizontal: ms(24),
    paddingVertical: mvs(10),
    borderRadius: ms(12),
    marginTop: mvs(8),
  },
  logoutText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
});
