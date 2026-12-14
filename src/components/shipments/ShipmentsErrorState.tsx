import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { WarningTriangleIcon, FontFamily, ms, mvs, rf } from '../../helpers';

export interface ShipmentsErrorStateProps {
  onRetry: () => void;
  errorMessage?: string;
}

export const ShipmentsErrorState: React.FC<ShipmentsErrorStateProps> = ({
  onRetry,
  errorMessage = 'Unable to load active shipments. Please check your connection and try again.',
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <WarningTriangleIcon width={ms(32)} height={mvs(32)} color="#DC2626" />
      </View>
      <Text style={styles.title}>Failed to Load Shipments</Text>
      <Text style={styles.subtitle}>{errorMessage}</Text>

      <TouchableOpacity style={styles.retryBtn} activeOpacity={0.8} onPress={onRetry}>
        <Text style={styles.retryBtnText}>Retry</Text>
      </TouchableOpacity>
    </View>
  );
};

export default ShipmentsErrorState;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: ms(24),
    paddingVertical: mvs(48),
  },
  iconCircle: {
    width: ms(64),
    height: ms(64),
    borderRadius: ms(32),
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(14),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: mvs(6),
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#64748B',
    textAlign: 'center',
    lineHeight: mvs(18),
    marginBottom: mvs(18),
  },
  retryBtn: {
    paddingHorizontal: ms(24),
    paddingVertical: mvs(9),
    borderRadius: ms(8),
    backgroundColor: '#DC2626',
  },
  retryBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
});
