import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FontFamily, ms, mvs, rf } from '../../helpers';
import { LoadRequestStatus } from '../../types/loadRequest';

interface RequestStatusBadgeProps {
  status: LoadRequestStatus;
}

export const RequestStatusBadge: React.FC<RequestStatusBadgeProps> = ({ status }) => {
  const getBadgeStyle = () => {
    switch (status) {
      case 'Pending':
        return { container: styles.pendingBg, text: styles.pendingText };
      case 'Sent':
        return { container: styles.sentBg, text: styles.sentText };
      case 'Accepted':
        return { container: styles.sentBg, text: styles.sentText };
      case 'Rejected':
        return { container: styles.rejectedBg, text: styles.rejectedText };
      default:
        return { container: styles.pendingBg, text: styles.pendingText };
    }
  };

  const badgeStyle = getBadgeStyle();

  return (
    <View style={[styles.badgeContainer, badgeStyle.container]}>
      <Text style={[styles.badgeText, badgeStyle.text]}>{status}</Text>
    </View>
  );
};

export default RequestStatusBadge;

const styles = StyleSheet.create({
  badgeContainer: {
    paddingHorizontal: ms(12),
    paddingVertical: mvs(4),
    borderRadius: ms(12),
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
  },
  pendingBg: {
    backgroundColor: '#E6F0FF',
  },
  pendingText: {
    color: '#2457D6',
  },
  sentBg: {
    backgroundColor: '#E9FFF1',
  },
  sentText: {
    color: '#16A34A',
  },
  rejectedBg: {
    backgroundColor: '#FCE8E8',
  },
  rejectedText: {
    color: '#CA1C24',
  },
});
