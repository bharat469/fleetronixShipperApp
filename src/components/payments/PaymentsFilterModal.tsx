import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { FontFamily, ms, mvs, rf } from '../../helpers';

export interface PaymentsFilterState {
  status?: string;
  paymentMode?: string;
  sortOrder?: 'desc' | 'asc';
  sortBy?: 'date' | 'amount';
}

export interface PaymentsFilterModalProps {
  visible: boolean;
  filters: PaymentsFilterState;
  onClose: () => void;
  onApply: (filters: PaymentsFilterState) => void;
}

const STATUS_OPTIONS: Array<{ label: string; value: string | undefined }> = [
  { label: 'All Statuses', value: undefined },
  { label: 'Completed', value: 'completed' },
  { label: 'Pending', value: 'pending' },
  { label: 'Failed', value: 'failed' },
];

const MODE_OPTIONS: Array<{ label: string; value: string | undefined }> = [
  { label: 'All Modes', value: undefined },
  { label: 'UPI', value: 'UPI' },
  { label: 'NEFT / RTGS', value: 'NEFT_RTGS' },
  { label: 'Bank Transfer', value: 'BANK_TRANSFER' },
  { label: 'Cash', value: 'CASH' },
];

const SORT_OPTIONS: Array<{ label: string; value: 'desc' | 'asc'; sortBy: 'date' | 'amount' }> = [
  { label: 'Newest First', value: 'desc', sortBy: 'date' },
  { label: 'Oldest First', value: 'asc', sortBy: 'date' },
  { label: 'Highest Amount', value: 'desc', sortBy: 'amount' },
  { label: 'Lowest Amount', value: 'asc', sortBy: 'amount' },
];

export const PaymentsFilterModal: React.FC<PaymentsFilterModalProps> = ({
  visible,
  filters,
  onClose,
  onApply,
}) => {
  const [selectedStatus, setSelectedStatus] = useState<string | undefined>(filters.status);
  const [selectedMode, setSelectedMode] = useState<string | undefined>(filters.paymentMode);
  const [selectedSort, setSelectedSort] = useState<'desc' | 'asc'>(filters.sortOrder || 'desc');
  const [selectedSortBy, setSelectedSortBy] = useState<'date' | 'amount'>(filters.sortBy || 'date');

  const handleApply = () => {
    onApply({
      status: selectedStatus,
      paymentMode: selectedMode,
      sortOrder: selectedSort,
      sortBy: selectedSortBy,
    });
    onClose();
  };

  const handleReset = () => {
    setSelectedStatus(undefined);
    setSelectedMode(undefined);
    setSelectedSort('desc');
    setSelectedSortBy('date');
    onApply({
      status: undefined,
      paymentMode: undefined,
      sortOrder: 'desc',
      sortBy: 'date',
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
              <Text style={styles.title}>Filter & Sort Payments</Text>

              <ScrollView showsVerticalScrollIndicator={false}>
                {/* 1. Sort Options */}
                <Text style={styles.sectionHeader}>Sort Order</Text>
                <View style={styles.optionsWrap}>
                  {SORT_OPTIONS.map((item) => {
                    const isSelected = selectedSort === item.value && selectedSortBy === item.sortBy;
                    return (
                      <TouchableOpacity
                        key={item.label}
                        style={[styles.chip, isSelected && styles.chipSelected]}
                        activeOpacity={0.7}
                        onPress={() => {
                          setSelectedSort(item.value);
                          setSelectedSortBy(item.sortBy);
                        }}
                      >
                        <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* 2. Payment Status Filter */}
                <Text style={styles.sectionHeader}>Payment Status</Text>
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

                {/* 3. Payment Mode Filter */}
                <Text style={styles.sectionHeader}>Payment Mode</Text>
                <View style={styles.optionsWrap}>
                  {MODE_OPTIONS.map((item) => {
                    const isSelected = selectedMode === item.value;
                    return (
                      <TouchableOpacity
                        key={item.label}
                        style={[styles.chip, isSelected && styles.chipSelected]}
                        activeOpacity={0.7}
                        onPress={() => setSelectedMode(item.value)}
                      >
                        <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              {/* Actions Footer */}
              <View style={styles.footerRow}>
                <TouchableOpacity
                  style={styles.resetBtn}
                  activeOpacity={0.7}
                  onPress={handleReset}
                >
                  <Text style={styles.resetBtnText}>Reset</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.applyBtn}
                  activeOpacity={0.85}
                  onPress={handleApply}
                >
                  <Text style={styles.applyBtnText}>Apply Filters</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default PaymentsFilterModal;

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
    paddingBottom: mvs(30),
    maxHeight: '80%',
  },
  handle: {
    width: ms(40),
    height: mvs(4),
    backgroundColor: '#CBD5E1',
    borderRadius: ms(2),
    alignSelf: 'center',
    marginBottom: mvs(14),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(17),
    color: '#0F172A',
    marginBottom: mvs(16),
  },
  sectionHeader: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#334155',
    marginBottom: mvs(10),
    marginTop: mvs(6),
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(8),
    marginBottom: mvs(14),
  },
  chip: {
    paddingHorizontal: ms(14),
    paddingVertical: mvs(8),
    borderRadius: ms(20),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  chipSelected: {
    backgroundColor: '#FEF2F2',
    borderColor: '#DC2626',
  },
  chipText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#475569',
  },
  chipTextSelected: {
    color: '#DC2626',
    fontFamily: FontFamily.bold,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(12),
    marginTop: mvs(16),
  },
  resetBtn: {
    flex: 1,
    height: mvs(44),
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  resetBtnText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#475569',
  },
  applyBtn: {
    flex: 2,
    height: mvs(44),
    borderRadius: ms(8),
    backgroundColor: '#CA1C24',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#CA1C24',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  applyBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#FFFFFF',
  },
});
