import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { FontFamily, ms, mvs, rf, RedCrossIcon, CalendarIcon } from '../../helpers';
import CalendarPicker from './CalendarPicker';

interface DatePickerModalProps {
  visible: boolean;
  title: string;
  value?: string; // YYYY-MM-DD
  minDate?: string;
  maxDate?: string;
  onSelect: (date: string) => void;
  onClose: () => void;
}

export const DatePickerModal: React.FC<DatePickerModalProps> = ({
  visible,
  title,
  value,
  minDate,
  maxDate,
  onSelect,
  onClose,
}) => {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={styles.container}>
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.titleRow}>
                  <CalendarIcon width={ms(18)} height={mvs(18)} color="#DC2626" />
                  <Text style={styles.title}>{title}</Text>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  style={styles.closeBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityLabel="Close date picker"
                >
                  <RedCrossIcon width={ms(14)} height={mvs(14)} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Calendar Control */}
              <View style={styles.calendarWrapper}>
                <CalendarPicker
                  value={value}
                  onChange={(selectedDate) => {
                    onSelect(selectedDate);
                    onClose();
                  }}
                  minDate={minDate}
                  maxDate={maxDate}
                />
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default DatePickerModal;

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
    paddingBottom: mvs(24),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ms(20),
    paddingTop: mvs(18),
    paddingBottom: mvs(14),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  closeBtn: {
    padding: ms(6),
  },
  calendarWrapper: {
    paddingHorizontal: ms(16),
    paddingTop: mvs(10),
  },
});
