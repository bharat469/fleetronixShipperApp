import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { FontFamily, ms, mvs, rf, UserIcon, RightArrowIcon, RedCrossIcon } from '../../helpers';
import Svg, { Path, Circle } from 'react-native-svg';

// --- Local SVG icons used in this sheet ---

const LogOutIcon: React.FC<{ color?: string }> = ({ color = '#DC2626' }) => (
  <Svg width={ms(20)} height={mvs(20)} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const PersonIcon: React.FC<{ color?: string }> = ({ color = '#0F172A' }) => (
  <Svg width={ms(20)} height={mvs(20)} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Path
      d="M4 20c0-4 3.6-7 8-7s8 3 8 7"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// -----------------------------------------------

interface ProfileBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  onViewProfile: () => void;
  onLogout: () => void;
  userInitials?: string;
  userName?: string;
  userEmail?: string;
  userRole?: string;
}

export const ProfileBottomSheet: React.FC<ProfileBottomSheetProps> = ({
  visible,
  onClose,
  onViewProfile,
  onLogout,
  userInitials = '?',
  userName,
  userEmail,
  userRole,
}) => {
  const roleLabel =
    userRole === 'transporter' ? 'Transporter' : userRole === 'shipper' ? 'Shipper' : 'User';

  const handleViewProfile = () => {
    onClose();
    // Small delay so the sheet closes visually before navigating
    setTimeout(() => {
      onViewProfile();
    }, 200);
  };

  const handleLogout = () => {
    onClose();
    setTimeout(() => {
      onLogout();
    }, 200);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.sheet}>
              {/* Drag Handle */}
              <View style={styles.dragHandle} />

              {/* Header – close button */}
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Account</Text>
                <TouchableOpacity
                  onPress={onClose}
                  activeOpacity={0.7}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  style={styles.closeBtn}
                >
                  <RedCrossIcon width={ms(18)} height={mvs(18)} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* User Avatar & Info Card */}
              <View style={styles.userCard}>
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarText}>{userInitials}</Text>
                </View>
                <View style={styles.userInfo}>
                  {userName ? (
                    <Text style={styles.userName} numberOfLines={1}>
                      {userName}
                    </Text>
                  ) : null}
                  {userEmail ? (
                    <Text style={styles.userEmail} numberOfLines={1}>
                      {userEmail}
                    </Text>
                  ) : null}
                  <View style={styles.roleBadge}>
                    <Text style={styles.roleText}>{roleLabel}</Text>
                  </View>
                </View>
              </View>

              {/* Divider */}
              <View style={styles.divider} />

              {/* Action Items */}
              <View style={styles.actionsContainer}>
                {/* View Profile */}
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={handleViewProfile}
                  style={styles.actionRow}
                >
                  <View style={styles.actionIconWrap}>
                    <PersonIcon color="#0F172A" />
                  </View>
                  <View style={styles.actionTextWrap}>
                    <Text style={styles.actionLabel}>View Profile</Text>
                    <Text style={styles.actionSubLabel}>Manage your account details</Text>
                  </View>
                  <RightArrowIcon width={ms(18)} height={mvs(18)} color="#94A3B8" />
                </TouchableOpacity>

                <View style={styles.actionDivider} />

                {/* Log Out */}
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={handleLogout}
                  style={styles.actionRow}
                >
                  <View style={[styles.actionIconWrap, styles.logoutIconWrap]}>
                    <LogOutIcon color="#DC2626" />
                  </View>
                  <View style={styles.actionTextWrap}>
                    <Text style={[styles.actionLabel, styles.logoutLabel]}>Log Out</Text>
                    <Text style={styles.actionSubLabel}>Sign out of your account</Text>
                  </View>
                  <RightArrowIcon width={ms(18)} height={mvs(18)} color="#DC2626" />
                </TouchableOpacity>
              </View>

              {/* Bottom safe padding */}
              <View style={styles.bottomPad} />
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default ProfileBottomSheet;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(24),
    borderTopRightRadius: ms(24),
    paddingHorizontal: ms(20),
    paddingTop: mvs(10),
  },
  dragHandle: {
    alignSelf: 'center',
    width: ms(40),
    height: mvs(4),
    borderRadius: ms(2),
    backgroundColor: '#CBD5E1',
    marginBottom: mvs(12),
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(16),
  },
  sheetTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(17),
    color: '#0F172A',
  },
  closeBtn: {
    padding: ms(4),
  },
  // User card
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: ms(16),
    padding: ms(14),
    marginBottom: mvs(16),
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  avatarCircle: {
    width: ms(52),
    height: ms(52),
    borderRadius: ms(26),
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ms(14),
  },
  avatarText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(18),
    color: '#FFFFFF',
  },
  userInfo: {
    flex: 1,
    gap: mvs(3),
  },
  userName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
  },
  userEmail: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
  },
  roleBadge: {
    alignSelf: 'flex-start',
    marginTop: mvs(4),
    backgroundColor: '#EFF6FF',
    paddingHorizontal: ms(10),
    paddingVertical: mvs(2),
    borderRadius: ms(10),
  },
  roleText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#2563EB',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginBottom: mvs(12),
  },
  // Actions
  actionsContainer: {
    backgroundColor: '#F8F9FA',
    borderRadius: ms(16),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: mvs(14),
    paddingHorizontal: ms(14),
  },
  actionIconWrap: {
    width: ms(38),
    height: ms(38),
    borderRadius: ms(10),
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ms(12),
  },
  logoutIconWrap: {
    backgroundColor: '#FEF2F2',
  },
  actionTextWrap: {
    flex: 1,
  },
  actionLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
  },
  logoutLabel: {
    color: '#DC2626',
  },
  actionSubLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
    marginTop: mvs(1),
  },
  actionDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginHorizontal: ms(14),
  },
  bottomPad: {
    height: mvs(24),
  },
});
