import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Rect, Path } from 'react-native-svg';
import { FontFamily, ms, mvs, rf } from '../../helpers';

const ReceiptIcon: React.FC<{ size?: number; color?: string }> = ({
  size = ms(48),
  color = '#94A3B8',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="4" y="2" width="16" height="20" rx="2" stroke={color} strokeWidth="1.8" />
    <Path d="M8 7H16M8 11H16M8 15H13" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
  </Svg>
);

export interface PaymentsEmptyStateProps {
  onRefresh?: () => void;
  message?: string;
}

export const PaymentsEmptyState: React.FC<PaymentsEmptyStateProps> = ({
  onRefresh,
  message = 'No payment records found',
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <ReceiptIcon size={ms(38)} color="#94A3B8" />
      </View>
      <Text style={styles.title}>{message}</Text>
      <Text style={styles.subText}>
        When payments are recorded for your completed trips, they will appear here.
      </Text>

      {onRefresh && (
        <TouchableOpacity
          style={styles.refreshBtn}
          activeOpacity={0.8}
          onPress={onRefresh}
        >
          <Text style={styles.refreshBtnText}>Refresh</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default PaymentsEmptyState;

const styles = StyleSheet.create({
  container: {
    paddingVertical: mvs(60),
    paddingHorizontal: ms(24),
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: ms(72),
    height: ms(72),
    borderRadius: ms(36),
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: mvs(16),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#1E293B',
    textAlign: 'center',
    marginBottom: mvs(6),
  },
  subText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#64748B',
    textAlign: 'center',
    lineHeight: mvs(18),
    marginBottom: mvs(20),
  },
  refreshBtn: {
    backgroundColor: '#CA1C24',
    paddingHorizontal: ms(20),
    paddingVertical: mvs(10),
    borderRadius: ms(8),
  },
  refreshBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
});
