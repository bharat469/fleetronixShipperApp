import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { FontFamily, ms, mvs, rf } from '../../helpers';

export interface ShipmentsFilterState {
  status?: string;
  sortOrder?: 'desc' | 'asc';
}

export interface ShipmentsFilterModalProps {
  visible: boolean;
  filters: ShipmentsFilterState;
  onClose: () => void;
  onApply: (filters: ShipmentsFilterState) => void;
}

const STATUS_OPTIONS = [
  { label: 'All Shipments', value: undefined },
  { label: 'In Transit', value: 'in_transit' },
  { label: 'SOS / Breakdown', value: 'sos' },
  { label: 'Assigned', value: 'assigned' },
  { label: 'Delivered', value: 'delivered' },
];

const SORT_OPTIONS: Array<{ label: string; value: 'desc' | 'asc' }> = [
  { label: 'Newest First (Default)', value: 'desc' },
  { label: 'Oldest First', value: 'asc' },
];

export const ShipmentsFilterModal: React.FC<ShipmentsFilterModalProps> = ({
  visible,
  filters,
  onClose,
  onApply,
}) => {
  const [selectedStatus, setSelectedStatus] = useState<string | undefined>(filters.status);
  const [selectedSort, setSelectedSort] = useState<'desc' | 'asc'>(filters.sortOrder || 'desc');

  const handleApply = () => {
    onApply({
      status: selectedStatus,
      sortOrder: selectedSort,
    });
    onClose();
  };

  const handleReset = () => {
    setSelectedStatus(undefined);
    setSelectedSort('desc');
    onApply({
      status: undefined,
      sortOrder: 'desc',
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={() => {}}>
            <View style={styles.container}>
              <View style={styles.handle} />
              <Text style={styles.title}>Filter & Sort Shipments</Text>

              {/* Sort Order */}
              <Text style={styles.sectionHeader}>Sort Order</Text>
              <View style={styles.optionsWrap}>
                {SORT_OPTIONS.map((item) => {
                  const isSelected = selectedSort === item.value;
                  return (
                    <TouchableOpacity
                      key={item.value}
                      style={[styles.chip, isSelected && styles.chipSelected]}
                      activeOpacity={0.7}
                      onPress={() => setSelectedSort(item.value)}
                    >
                      <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Status Filter */}
              <Text style={styles.sectionHeader}>Status</Text>
              <View style={styles.optionsWrap}>
                {STATUS_OPTIONS.map((item) => {
                  const isSelected = selectedStatus === item.value;
                  return (
                    <TouchableOpacity
                      key={item.label}
                      style={[styles.chip, isSelected && styles.chipSelected]}
                      activeOpacity={0.7}
                      onPress={() => setSelectedStatus(item.value)}
                    >
                      <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Actions */}
              <View style={styles.buttonRow}>
                <TouchableOpacity style={styles.resetBtn} activeOpacity={0.7} onPress={handleReset}>
                  <Text style={styles.resetBtnText}>Reset</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.applyBtn} activeOpacity={0.8} onPress={handleApply}>
                  <Text style={styles.applyBtnText}>Apply</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default ShipmentsFilterModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(20),
    borderTopRightRadius: ms(20),
    paddingHorizontal: ms(20),
    paddingTop: mvs(12),
    paddingBottom: mvs(32),
  },
  handle: {
    width: ms(40),
    height: mvs(4),
    backgroundColor: '#E2E8F0',
    borderRadius: ms(2),
    alignSelf: 'center',
    marginBottom: mvs(14),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(17),
    color: '#0F172A',
    marginBottom: mvs(14),
  },
  sectionHeader: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#334155',
    marginTop: mvs(10),
    marginBottom: mvs(8),
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(8),
  },
  chip: {
    paddingHorizontal: ms(12),
    paddingVertical: mvs(6),
    borderRadius: ms(20),
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipSelected: {
    backgroundColor: '#FEF2F2',
    borderColor: '#DC2626',
  },
  chipText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#475569',
  },
  chipTextSelected: {
    fontFamily: FontFamily.bold,
    color: '#DC2626',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: ms(12),
    marginTop: mvs(24),
  },
  resetBtn: {
    flex: 0.8,
    height: mvs(42),
    backgroundColor: '#F1F5F9',
    borderRadius: ms(8),
    justifyContent: 'center',
    alignItems: 'center',
  },
  resetBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#475569',
  },
  applyBtn: {
    flex: 1.2,
    height: mvs(42),
    backgroundColor: '#DC2626',
    borderRadius: ms(8),
    justifyContent: 'center',
    alignItems: 'center',
  },
  applyBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
});
