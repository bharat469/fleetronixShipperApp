import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { CalendarIcon, FilterSlidersIcon, FontFamily, ms, mvs, rf, formatShortDate } from '../../helpers';

interface LoadsFilterBarProps {
  fromDate?: string;
  toDate?: string;
  onDatePress: () => void;
  onFilterPress: () => void;
  hasActiveFilters?: boolean;
}

export const LoadsFilterBar: React.FC<LoadsFilterBarProps> = ({
  fromDate,
  toDate,
  onDatePress,
  onFilterPress,
  hasActiveFilters = false,
}) => {
  return (
    <View style={styles.container}>
      {/* Date Range Selector Pill */}
      <TouchableOpacity
        onPress={onDatePress}
        activeOpacity={0.7}
        style={styles.dateRangePill}
      >
        <CalendarIcon width={ms(16)} height={mvs(16)} color="#475569" />
        <View style={styles.dateCol}>
          <Text style={styles.dateCaption}>From</Text>
          <Text style={[styles.dateValue, !fromDate && styles.datePlaceholder]} numberOfLines={1}>
            {fromDate ? formatShortDate(fromDate) : 'Any'}
          </Text>
        </View>
        <Text style={styles.dateArrow}>→</Text>
        <View style={styles.dateCol}>
          <Text style={styles.dateCaption}>To</Text>
          <Text style={[styles.dateValue, !toDate && styles.datePlaceholder]} numberOfLines={1}>
            {toDate ? formatShortDate(toDate) : 'Any'}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Filter Button */}
      <TouchableOpacity
        onPress={onFilterPress}
        activeOpacity={0.7}
        style={[styles.filterButton, hasActiveFilters && styles.filterButtonActive]}
      >
        <FilterSlidersIcon
          width={ms(18)}
          height={mvs(18)}
          color={hasActiveFilters ? '#DC2626' : '#1E293B'}
        />
        {hasActiveFilters && <View style={styles.activeFilterDot} />}
      </TouchableOpacity>
    </View>
  );
};

export default LoadsFilterBar;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(16),
    marginBottom: mvs(12),
    gap: ms(10),
  },
  dateRangePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
    backgroundColor: '#F8F9FA',
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(14),
    height: mvs(46),
  },
  dateCol: {
    flex: 1,
  },
  dateCaption: {
    fontFamily: FontFamily.medium,
    fontSize: rf(10),
    color: '#94A3B8',
  },
  dateValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#0F172A',
  },
  datePlaceholder: {
    fontFamily: FontFamily.medium,
    color: '#64748B',
  },
  dateArrow: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#94A3B8',
  },
  filterButton: {
    width: ms(46),
    height: mvs(46),
    borderRadius: ms(12),
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  filterButtonActive: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  activeFilterDot: {
    position: 'absolute',
    top: mvs(8),
    right: ms(8),
    width: ms(7),
    height: ms(7),
    borderRadius: ms(3.5),
    backgroundColor: '#DC2626',
  },
});
