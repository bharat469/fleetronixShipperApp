import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { TruckIcon, FontFamily, ms, mvs, rf } from '../../helpers';

export interface ShipmentsEmptyStateProps {
  onRefresh?: () => void;
  message?: string;
  subtitle?: string;
}

export const ShipmentsEmptyState: React.FC<ShipmentsEmptyStateProps> = ({
  onRefresh,
  message = 'No active shipments found',
  subtitle = 'Active consignments and vehicles in transit will appear here in real time.',
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <TruckIcon width={ms(32)} height={mvs(32)} color="#94A3B8" />
      </View>
      <Text style={styles.title}>{message}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>

      {onRefresh ? (
        <TouchableOpacity style={styles.refreshBtn} activeOpacity={0.8} onPress={onRefresh}>
          <Text style={styles.refreshBtnText}>Refresh Shipments</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

export default ShipmentsEmptyState;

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
    backgroundColor: '#F1F5F9',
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
    marginBottom: mvs(16),
  },
  refreshBtn: {
    paddingHorizontal: ms(18),
    paddingVertical: mvs(8),
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  refreshBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#DC2626',
  },
});
