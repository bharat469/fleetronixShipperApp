import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { FontFamily, LoadsIcon, ms, mvs, rf } from '../../helpers';

interface LoadsEmptyStateProps {
  isFiltered?: boolean;
  onClearFilters?: () => void;
  message?: string;
}

export const LoadsEmptyState: React.FC<LoadsEmptyStateProps> = ({
  isFiltered = false,
  onClearFilters,
  message,
}) => {
  const displayTitle = message || (isFiltered ? 'No loads match your search or filters' : 'No open loads available');
  const displaySubtitle = isFiltered
    ? 'Try clearing or changing your search terms and filter criteria.'
    : 'Check back soon for new load postings and requests.';

  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <LoadsIcon width={ms(32)} height={mvs(32)} color="#94A3B8" />
      </View>
      <Text style={styles.title}>{displayTitle}</Text>
      <Text style={styles.subtitle}>{displaySubtitle}</Text>

      {isFiltered && onClearFilters && (
        <TouchableOpacity
          onPress={onClearFilters}
          activeOpacity={0.7}
          style={styles.clearBtn}
        >
          <Text style={styles.clearBtnText}>Clear All Filters & Search</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default LoadsEmptyState;

const styles = StyleSheet.create({
  container: {
    paddingVertical: mvs(48),
    paddingHorizontal: ms(24),
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: ms(68),
    height: ms(68),
    borderRadius: ms(34),
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(16),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#1E293B',
    textAlign: 'center',
    marginBottom: mvs(6),
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#64748B',
    textAlign: 'center',
    lineHeight: mvs(18),
    maxWidth: ms(280),
  },
  clearBtn: {
    marginTop: mvs(18),
    paddingHorizontal: ms(18),
    paddingVertical: mvs(10),
    borderRadius: ms(10),
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  clearBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#DC2626',
  },
});
