import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FontFamily, ms, mvs, rf } from '../../helpers';

interface ProfileBreadcrumbProps {
  currentPath?: string;
  kycStatus?: string | null;
}

export const ProfileBreadcrumb: React.FC<ProfileBreadcrumbProps> = ({
  currentPath = 'Profile / Company Details',
  kycStatus,
}) => {
  const normalizedStatus = kycStatus?.trim();
  const lowerStatus = normalizedStatus?.toLowerCase();

  const isApproved = lowerStatus === 'approved';
  const isPending = lowerStatus === 'pending';
  const isRejected = lowerStatus === 'rejected';

  const badgeStyle = isApproved
    ? styles.approvedBadge
    : isPending
    ? styles.pendingBadge
    : isRejected
    ? styles.rejectedBadge
    : styles.defaultBadge;

  const textStyle = isApproved
    ? styles.approvedText
    : isPending
    ? styles.pendingText
    : isRejected
    ? styles.rejectedText
    : styles.defaultText;

  return (
    <View style={styles.container}>
      <View style={styles.breadcrumbWrapper}>
        <Text style={styles.breadcrumbText}>{currentPath}</Text>
      </View>

      {normalizedStatus ? (
        <View style={[styles.kycBadge, badgeStyle]}>
          <Text style={[styles.kycBadgeText, textStyle]}>KYC: {normalizedStatus}</Text>
        </View>
      ) : null}
    </View>
  );
};

export default ProfileBreadcrumb;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(10),
    backgroundColor: '#FFFFFF',
  },
  breadcrumbWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  breadcrumbText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#697386',
  },
  kycBadge: {
    borderWidth: 1,
    borderRadius: ms(12),
    paddingHorizontal: ms(10),
    paddingVertical: mvs(3),
  },
  approvedBadge: {
    backgroundColor: '#E9FFF1',
    borderColor: '#C0F2CE',
  },
  pendingBadge: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  rejectedBadge: {
    backgroundColor: '#FDE8E9',
    borderColor: '#F8BCC0',
  },
  defaultBadge: {
    backgroundColor: '#F5F6F8',
    borderColor: '#E2E5E9',
  },
  kycBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
  },
  approvedText: {
    color: '#16A34A',
  },
  pendingText: {
    color: '#D97706',
  },
  rejectedText: {
    color: '#CA1C24',
  },
  defaultText: {
    color: '#697386',
  },
});

