import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { FontFamily, ms, mvs, rf } from '../../helpers';

const AlertCircleIcon: React.FC<{ size?: number; color?: string }> = ({
  size = ms(40),
  color = '#DC2626',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="1.8" />
    <Path d="M12 8V12M12 16H12.01" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

export interface PaymentsErrorStateProps {
  errorMessage?: string;
  onRetry: () => void;
}

export const PaymentsErrorState: React.FC<PaymentsErrorStateProps> = ({
  errorMessage = 'Unable to load payment history. Please try again.',
  onRetry,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <AlertCircleIcon size={ms(36)} color="#DC2626" />
      </View>
      <Text style={styles.title}>Something went wrong</Text>
      <Text style={styles.subText}>{errorMessage}</Text>

      <TouchableOpacity
        style={styles.retryBtn}
        activeOpacity={0.8}
        onPress={onRetry}
      >
        <Text style={styles.retryBtnText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );
};

export default PaymentsErrorState;

const styles = StyleSheet.create({
  container: {
    paddingVertical: mvs(60),
    paddingHorizontal: ms(24),
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: ms(68),
    height: ms(68),
    borderRadius: ms(34),
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: mvs(16),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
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
  retryBtn: {
    backgroundColor: '#CA1C24',
    paddingHorizontal: ms(24),
    paddingVertical: mvs(11),
    borderRadius: ms(8),
    shadowColor: '#CA1C24',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  retryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#FFFFFF',
  },
});
