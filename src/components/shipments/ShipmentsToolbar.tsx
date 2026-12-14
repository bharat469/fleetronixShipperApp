import React from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import {
  SearchIcon,
  FunnelFilterIcon,
  SortArrowsIcon,
  FontFamily,
  ms,
  mvs,
  rf,
} from '../../helpers';

export interface ShipmentsToolbarProps {
  searchText: string;
  onSearchChange: (text: string) => void;
  onFilterPress?: () => void;
  onSortPress?: () => void;
  sortOrder?: 'desc' | 'asc' | string;
  isFilterActive?: boolean;
}

export const ShipmentsToolbar: React.FC<ShipmentsToolbarProps> = ({
  searchText,
  onSearchChange,
  onFilterPress,
  onSortPress,
  isFilterActive = false,
}) => {
  return (
    <View style={styles.container}>
      {/* Search Input Bar */}
      <View style={styles.searchBar}>
        <SearchIcon width={ms(16)} height={mvs(16)} color="#94A3B8" />
        <TextInput
          style={styles.input}
          placeholder="Search"
          placeholderTextColor="#94A3B8"
          value={searchText}
          onChangeText={onSearchChange}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
        />
      </View>

      {/* Filter Button */}
      <TouchableOpacity
        style={[styles.squareBtn, isFilterActive && styles.squareBtnActive]}
        activeOpacity={0.7}
        onPress={onFilterPress}
        accessibilityLabel="Filter shipments"
      >
        <FunnelFilterIcon width={ms(16)} height={mvs(16)} color={isFilterActive ? '#DC2626' : '#334155'} />
      </TouchableOpacity>

      {/* Sort Button */}
      <TouchableOpacity
        style={styles.squareBtn}
        activeOpacity={0.7}
        onPress={onSortPress}
        accessibilityLabel="Sort shipments"
      >
        <SortArrowsIcon width={ms(16)} height={mvs(16)} color="#334155" />
      </TouchableOpacity>
    </View>
  );
};

export default ShipmentsToolbar;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(10),
    backgroundColor: '#FFFFFF',
    gap: ms(10),
  },
  searchBar: {
    flex: 1,
    height: mvs(38),
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(12),
    gap: ms(8),
  },
  input: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#0F172A',
    paddingVertical: 0,
  },
  squareBtn: {
    width: ms(38),
    height: mvs(38),
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  squareBtnActive: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
});
