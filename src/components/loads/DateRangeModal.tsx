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
import {
  FontFamily,
  ms,
  mvs,
  rf,
  DateRangePreset,
  getPresetDateRange,
  getDeviceLocalDate,
  formatShortDate,
  CalendarIcon,
} from '../../helpers';
import CalendarPicker from '../common/CalendarPicker';

interface DateRangeModalProps {
  visible: boolean;
  onClose: () => void;
  selectedPreset: DateRangePreset;
  fromDate?: string;
  toDate?: string;
  onApply: (preset: DateRangePreset, fromDate?: string, toDate?: string) => void;
}

const PRESET_OPTIONS: { key: DateRangePreset; label: string }[] = [
  { key: 'all_time', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'this_week', label: 'This Week' },
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
];

type ActiveField = 'from' | 'to';

export const DateRangeModal: React.FC<DateRangeModalProps> = ({
  visible,
  onClose,
  selectedPreset,
  fromDate,
  toDate,
  onApply,
}) => {
  const [currentPreset, setCurrentPreset] = useState<DateRangePreset>(selectedPreset);
  const [draftFrom, setDraftFrom] = useState<string | undefined>(fromDate);
  const [draftTo, setDraftTo] = useState<string | undefined>(toDate);
  const [activeField, setActiveField] = useState<ActiveField>('from');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setCurrentPreset(selectedPreset);
      setDraftFrom(fromDate);
      setDraftTo(toDate);
      setActiveField('from');
      setErrorMsg(null);
    }
  }, [visible, selectedPreset, fromDate, toDate]);

  const handleSelectPreset = (preset: DateRangePreset) => {
    const { from_date, to_date } = getPresetDateRange(preset);
    setCurrentPreset(preset);
    setDraftFrom(from_date);
    setDraftTo(to_date);
    setErrorMsg(null);
  };

  const handlePickDate = (date: string) => {
    setCurrentPreset('custom');
    setErrorMsg(null);
    if (activeField === 'from') {
      setDraftFrom(date);
      // Keep range valid: push To forward if it is now before From
      if (draftTo && draftTo < date) setDraftTo(date);
      setActiveField('to');
    } else {
      setDraftTo(date);
    }
  };

  const handleApply = () => {
    if (currentPreset === 'custom') {
      if (!draftFrom || !draftTo) {
        setErrorMsg('Please select both From and To dates.');
        return;
      }
      if (draftFrom > draftTo) {
        setErrorMsg('From date cannot be after To date.');
        return;
      }
    }
    onApply(currentPreset, draftFrom, draftTo);
    onClose();
  };

  const handleReset = () => {
    setCurrentPreset('all_time');
    onApply('all_time', undefined, undefined);
    onClose();
  };

  const today = getDeviceLocalDate();

  const renderDateField = (field: ActiveField, label: string, value?: string) => {
    const isActive = activeField === field;
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => setActiveField(field)}
        style={[styles.dateField, isActive && styles.dateFieldActive]}
      >
        <Text style={[styles.inputLabel, isActive && styles.inputLabelActive]}>{label}</Text>
        <View style={styles.dateFieldValueRow}>
          <CalendarIcon width={ms(15)} height={ms(15)} color={isActive ? '#DC2626' : '#64748B'} />
          <Text style={[styles.dateFieldValue, !value && styles.dateFieldPlaceholder]} numberOfLines={1}>
            {value ? formatShortDate(value) : 'Select date'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.sheetContainer}>
              {/* Header */}
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Select Date Range</Text>
                <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                {/* From / To fields */}
                <View style={styles.customInputRow}>
                  {renderDateField('from', 'From', draftFrom)}
                  <Text style={styles.rangeArrow}>→</Text>
                  {renderDateField('to', 'To', draftTo)}
                </View>

                {/* Calendar for the active field */}
                <View style={styles.calendarWrap}>
                  <CalendarPicker
                    value={activeField === 'from' ? draftFrom : draftTo}
                    onChange={handlePickDate}
                    minDate={activeField === 'to' ? draftFrom : undefined}
                    maxDate={today}
                    rangeStart={draftFrom}
                    rangeEnd={draftTo}
                  />
                </View>

                {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

                {/* Quick presets */}
                <Text style={styles.customSectionLabel}>Quick select</Text>
                <View style={styles.presetsContainer}>
                  {PRESET_OPTIONS.map((option) => {
                    const isSelected = currentPreset === option.key;
                    return (
                      <TouchableOpacity
                        key={option.key}
                        onPress={() => handleSelectPreset(option.key)}
                        activeOpacity={0.7}
                        style={[styles.presetChip, isSelected && styles.presetItemSelected]}
                      >
                        <Text style={[styles.presetText, isSelected && styles.presetTextSelected]}>
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              {/* Action Buttons */}
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  onPress={handleReset}
                  activeOpacity={0.7}
                  style={styles.resetBtn}
                >
                  <Text style={styles.resetBtnText}>Reset</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleApply}
                  activeOpacity={0.7}
                  style={styles.applyBtn}
                >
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

export default DateRangeModal;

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
    maxHeight: '90%',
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
  presetsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(8),
  },
  presetChip: {
    paddingVertical: mvs(7),
    paddingHorizontal: ms(12),
    borderRadius: ms(18),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8F9FA',
  },
  calendarWrap: {
    marginTop: mvs(12),
  },
  rangeArrow: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#94A3B8',
  },
  dateField: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: ms(10),
    paddingHorizontal: ms(12),
    paddingVertical: mvs(8),
  },
  dateFieldActive: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  dateFieldValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  dateFieldValue: {
    flex: 1,
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
  },
  dateFieldPlaceholder: {
    fontFamily: FontFamily.medium,
    color: '#94A3B8',
  },
  inputLabelActive: {
    color: '#DC2626',
  },
  presetItemSelected: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  presetText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(14),
    color: '#334155',
  },
  presetTextSelected: {
    fontFamily: FontFamily.bold,
    color: '#DC2626',
  },
  customSectionLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#334155',
    marginTop: mvs(16),
    marginBottom: mvs(10),
  },
  customInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  inputLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#64748B',
    marginBottom: mvs(4),
  },
  errorText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#DC2626',
    marginTop: mvs(8),
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: mvs(20),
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
