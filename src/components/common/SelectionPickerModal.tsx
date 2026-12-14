import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  TextInput,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { FontFamily, ms, mvs, rf, SearchIcon, RedCrossIcon, CheckCircleIcon } from '../../helpers';

export interface SelectionPickerItem {
  id: string;
  label: string;
  sublabel?: string;
  raw?: any;
}

interface SelectionPickerModalProps {
  visible: boolean;
  title: string;
  items: SelectionPickerItem[];
  selectedId?: string;
  /** Multi-select: marks every listed id; the parent toggles and decides when to close */
  selectedIds?: string[];
  onSelect: (item: SelectionPickerItem) => void;
  onClose: () => void;
  isLoading?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
}

export const SelectionPickerModal: React.FC<SelectionPickerModalProps> = ({
  visible,
  title,
  items,
  selectedId,
  selectedIds,
  onSelect,
  onClose,
  isLoading = false,
  searchPlaceholder = 'Search...',
  emptyText = 'No options available',
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLowerCase().trim();
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.sublabel && item.sublabel.toLowerCase().includes(q))
    );
  }, [items, searchQuery]);

  const handleClose = () => {
    setSearchQuery('');
    onClose();
  };

  const handleItemSelect = (item: SelectionPickerItem) => {
    setSearchQuery('');
    onSelect(item);
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <TouchableWithoutFeedback onPress={handleClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={styles.container}>
              {/* Header */}
              <View style={styles.header}>
                <Text style={styles.title}>{title}</Text>
                <TouchableOpacity
                  onPress={handleClose}
                  style={styles.closeBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityLabel="Close picker"
                >
                  <RedCrossIcon width={ms(14)} height={mvs(14)} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Search Bar */}
              <View style={styles.searchBar}>
                <SearchIcon width={ms(16)} height={mvs(16)} color="#94A3B8" />
                <TextInput
                  style={styles.searchInput}
                  placeholder={searchPlaceholder}
                  placeholderTextColor="#94A3B8"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCapitalize="none"
                  clearButtonMode="while-editing"
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearBtn}>
                    <RedCrossIcon width={ms(12)} height={mvs(12)} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Content List */}
              {isLoading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color="#DC2626" />
                  <Text style={styles.loadingText}>Loading options...</Text>
                </View>
              ) : (
                <FlatList
                  data={filteredItems}
                  keyExtractor={(item, index) => item.id || `item-${index}`}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.listContent}
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item }) => {
                    const isSelected = selectedIds
                      ? selectedIds.includes(item.id)
                      : item.id === selectedId;
                    return (
                      <TouchableOpacity
                        style={[styles.itemRow, isSelected && styles.itemRowSelected]}
                        activeOpacity={0.7}
                        onPress={() => handleItemSelect(item)}
                      >
                        <View style={styles.itemTextCol}>
                          <Text style={[styles.itemLabel, isSelected && styles.itemLabelSelected]}>
                            {item.label}
                          </Text>
                          {item.sublabel ? (
                            <Text style={styles.itemSublabel}>{item.sublabel}</Text>
                          ) : null}
                        </View>
                        {isSelected && (
                          <CheckCircleIcon width={ms(18)} height={mvs(18)} color="#DC2626" />
                        )}
                      </TouchableOpacity>
                    );
                  }}
                  ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                      <Text style={styles.emptyText}>{emptyText}</Text>
                    </View>
                  }
                />
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default SelectionPickerModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(20),
    borderTopRightRadius: ms(20),
    maxHeight: '80%',
    minHeight: mvs(320),
    paddingBottom: mvs(24),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(20),
    paddingTop: mvs(18),
    paddingBottom: mvs(12),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  closeBtn: {
    padding: ms(6),
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: ms(10),
    marginHorizontal: ms(16),
    marginTop: mvs(12),
    marginBottom: mvs(8),
    paddingHorizontal: ms(12),
    height: mvs(42),
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchInput: {
    flex: 1,
    marginLeft: ms(8),
    fontFamily: FontFamily.medium,
    fontSize: rf(14),
    color: '#0F172A',
    paddingVertical: 0,
  },
  clearBtn: {
    padding: ms(4),
  },
  listContent: {
    paddingHorizontal: ms(16),
    paddingVertical: mvs(6),
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: mvs(13),
    paddingHorizontal: ms(12),
    borderRadius: ms(8),
    marginBottom: mvs(2),
  },
  itemRowSelected: {
    backgroundColor: '#FEF2F2',
  },
  itemTextCol: {
    flex: 1,
  },
  itemLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(14.5),
    color: '#1E293B',
  },
  itemLabelSelected: {
    fontFamily: FontFamily.bold,
    color: '#DC2626',
  },
  itemSublabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
    marginTop: mvs(2),
  },
  loadingContainer: {
    padding: ms(32),
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#64748B',
    marginTop: mvs(8),
  },
  emptyContainer: {
    padding: ms(32),
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#94A3B8',
  },
});
