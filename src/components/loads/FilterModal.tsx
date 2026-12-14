import React, { useState, useEffect } from 'react';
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
import { LoadsFilterState } from '../../types/loads/browseLoads';
import { useVehicleTypes } from '../../hooks/master/useVehicleTypes';
import { useMaterialTypes } from '../../hooks/master/useMaterialTypes';

interface FilterModalProps {
  visible: boolean;
  onClose: () => void;
  filters: LoadsFilterState;
  onApply: (filters: LoadsFilterState) => void;
}

const STATUS_OPTIONS = ['Open', 'Accepted', 'Requested', 'Rejected'];

export const FilterModal: React.FC<FilterModalProps> = ({
  visible,
  onClose,
  filters,
  onApply,
}) => {
  const [selectedVehicle, setSelectedVehicle] = useState<string | undefined>(filters.vehicleType);
  const [selectedMaterial, setSelectedMaterial] = useState<string | undefined>(filters.material);
  const [selectedStatus, setSelectedStatus] = useState<string | undefined>(filters.status);

  // Complete option lists from master data (loads store these same names)
  const { data: vehicleTypes = [], isLoading: isVehicleTypesLoading } = useVehicleTypes();
  const { data: materialTypes = [], isLoading: isMaterialTypesLoading } = useMaterialTypes();
  const vehicleOptions = vehicleTypes.map((vt) => vt.name).filter(Boolean);
  const materialOptions = materialTypes.map((mt) => mt.name).filter(Boolean);

  useEffect(() => {
    if (visible) {
      setSelectedVehicle(filters.vehicleType);
      setSelectedMaterial(filters.material);
      setSelectedStatus(filters.status);
    }
  }, [visible, filters]);

  const handleApply = () => {
    onApply({
      vehicleType: selectedVehicle,
      material: selectedMaterial,
      status: selectedStatus,
    });
    onClose();
  };

  const handleReset = () => {
    setSelectedVehicle(undefined);
    setSelectedMaterial(undefined);
    setSelectedStatus(undefined);
    onApply({});
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.sheetContainer}>
              {/* Header */}
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Filters</Text>
                <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* 1. Vehicle Type */}
                <View style={styles.sectionContainer}>
                  <Text style={styles.sectionTitle}>Vehicle Type</Text>
                  <View style={styles.chipsRow}>
                    {vehicleOptions.length === 0 ? (
                      <Text style={styles.optionsHint}>
                        {isVehicleTypesLoading ? 'Loading vehicle types…' : 'Vehicle types unavailable'}
                      </Text>
                    ) : null}
                    {vehicleOptions.map((type) => {
                      const isSelected = selectedVehicle === type;
                      return (
                        <TouchableOpacity
                          key={type}
                          onPress={() => setSelectedVehicle(isSelected ? undefined : type)}
                          activeOpacity={0.7}
                          style={[styles.chip, isSelected && styles.chipSelected]}
                        >
                          <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                            {type}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* 2. Material */}
                <View style={styles.sectionContainer}>
                  <Text style={styles.sectionTitle}>Material / Goods</Text>
                  <View style={styles.chipsRow}>
                    {materialOptions.length === 0 ? (
                      <Text style={styles.optionsHint}>
                        {isMaterialTypesLoading ? 'Loading materials…' : 'Materials unavailable'}
                      </Text>
                    ) : null}
                    {materialOptions.map((mat) => {
                      const isSelected = selectedMaterial === mat;
                      return (
                        <TouchableOpacity
                          key={mat}
                          onPress={() => setSelectedMaterial(isSelected ? undefined : mat)}
                          activeOpacity={0.7}
                          style={[styles.chip, isSelected && styles.chipSelected]}
                        >
                          <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                            {mat}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* 3. Status */}
                <View style={styles.sectionContainer}>
                  <Text style={styles.sectionTitle}>Load Status</Text>
                  <View style={styles.chipsRow}>
                    {STATUS_OPTIONS.map((st) => {
                      const isSelected = selectedStatus === st;
                      return (
                        <TouchableOpacity
                          key={st}
                          onPress={() => setSelectedStatus(isSelected ? undefined : st)}
                          activeOpacity={0.7}
                          style={[styles.chip, isSelected && styles.chipSelected]}
                        >
                          <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                            {st}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </ScrollView>

              {/* Action Buttons */}
              <View style={styles.actionsRow}>
                <TouchableOpacity onPress={handleReset} activeOpacity={0.7} style={styles.resetBtn}>
                  <Text style={styles.resetBtnText}>Clear All</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={handleApply} activeOpacity={0.7} style={styles.applyBtn}>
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

export default FilterModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(20),
    borderTopRightRadius: ms(20),
    paddingHorizontal: ms(20),
    paddingTop: mvs(18),
    paddingBottom: mvs(28),
    maxHeight: '85%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(14),
    paddingBottom: mvs(10),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  sheetTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  closeBtnText: {
    fontSize: rf(18),
    color: '#64748B',
    padding: ms(4),
  },
  scrollContent: {
    paddingBottom: mvs(12),
  },
  sectionContainer: {
    marginBottom: mvs(16),
  },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#334155',
    marginBottom: mvs(8),
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(8),
  },
  chip: {
    paddingHorizontal: ms(12),
    paddingVertical: mvs(7),
    borderRadius: ms(20),
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
  optionsHint: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#94A3B8',
  },
  chipTextSelected: {
    fontFamily: FontFamily.bold,
    color: '#DC2626',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: mvs(16),
    gap: ms(12),
  },
  resetBtn: {
    flex: 1,
    paddingVertical: mvs(12),
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  resetBtnText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#64748B',
  },
  applyBtn: {
    flex: 1,
    paddingVertical: mvs(12),
    borderRadius: ms(10),
    backgroundColor: '#DC2626',
    alignItems: 'center',
  },
  applyBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
  },
});
