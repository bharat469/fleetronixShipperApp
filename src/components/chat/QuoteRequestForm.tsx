import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
} from 'react-native';
import { FontFamily } from '../../helpers/fonts';
import { ms, mvs, rf } from '../../helpers/dimensions';
import { QuoteFormValues } from '../../types/chat';

export interface QuoteRequestFormProps {
  values: QuoteFormValues;
  onChangeField: (field: keyof QuoteFormValues, value: string) => void;
  onClose: () => void;
  onSubmit?: () => void;
  isSubmitting?: boolean;
  total: number;
}

export const QuoteRequestForm: React.FC<QuoteRequestFormProps> = ({
  values,
  onChangeField,
  onClose,
  total,
}) => {
  // Stepper helper for Taxes
  const handleTaxStep = (delta: number) => {
    const current = parseFloat(values.taxes) || 0;
    const next = Math.max(0, current + delta);
    onChangeField('taxes', String(next));
  };

  return (
    <View style={styles.container}>
      {/* Header with Title and Close Button */}
      <View style={styles.headerRow}>
        <View style={styles.headerSpacer} />
        <Text style={styles.title}>Your Quote</Text>
        <TouchableOpacity
          onPress={onClose}
          style={styles.closeBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel="Close Quote Form"
          testID="quote-close-btn"
        >
          <Text style={styles.closeBtnText}>✕</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* Row 1: Fleet Rent */}
        <View style={styles.formRow}>
          <Text style={styles.label}>Fleet Rent</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.numericInput}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor="#94A3B8"
              value={values.fleet_rent}
              onChangeText={(txt) => onChangeField('fleet_rent', txt)}
              testID="quote-fleet-rent-input"
            />
          </View>
        </View>

        {/* Row 2: Toll(optional) */}
        <View style={styles.formRow}>
          <Text style={styles.label}>Toll(optional)</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.numericInput}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor="#94A3B8"
              value={values.toll}
              onChangeText={(txt) => onChangeField('toll', txt)}
              testID="quote-toll-input"
            />
          </View>
        </View>

        {/* Row 3: Driver(optional) */}
        <View style={styles.formRow}>
          <Text style={styles.label}>Driver(optional)</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.numericInput}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor="#94A3B8"
              value={values.driver}
              onChangeText={(txt) => onChangeField('driver', txt)}
              testID="quote-driver-input"
            />
          </View>
        </View>

        {/* Row 4: Taxes(optional) */}
        <View style={styles.formRow}>
          <Text style={styles.label}>Taxes(optional)</Text>
          <View style={[styles.inputWrapper, styles.stepperInputWrapper]}>
            <TextInput
              style={[styles.numericInput, styles.stepperTextInput]}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor="#94A3B8"
              value={values.taxes}
              onChangeText={(txt) => onChangeField('taxes', txt)}
              testID="quote-taxes-input"
            />
            {/* Up / Down Steppers */}
            <View style={styles.steppersColumn}>
              <TouchableOpacity
                activeOpacity={0.6}
                onPress={() => handleTaxStep(100)}
                style={styles.stepperArrowBtn}
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                testID="tax-stepper-up"
              >
                <Text style={styles.stepperArrowText}>▲</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.6}
                onPress={() => handleTaxStep(-100)}
                style={styles.stepperArrowBtn}
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                testID="tax-stepper-down"
              >
                <Text style={styles.stepperArrowText}>▼</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Row 5: Vehicle Reg No(optional) */}
        <View style={styles.formRow}>
          <Text style={styles.label}>Vehicle No.(optional)</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.numericInput}
              autoCapitalize="characters"
              placeholder="e.g. DL01AB1234"
              placeholderTextColor="#94A3B8"
              value={values.vehicle_registration_no || ''}
              onChangeText={(txt) => onChangeField('vehicle_registration_no', txt)}
              testID="quote-vehicle-reg-input"
            />
          </View>
        </View>

        {/* Row 6: Remark(optional) */}
        <View style={[styles.formRow, styles.remarkRow]}>
          <Text style={[styles.label, styles.remarkLabel]}>Remark(optional)</Text>
          <View style={[styles.inputWrapper, styles.remarkInputWrapper]}>
            <TextInput
              style={styles.remarkInput}
              placeholder="Enter Remark"
              placeholderTextColor="#94A3B8"
              value={values.remark}
              onChangeText={(txt) => onChangeField('remark', txt)}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              testID="quote-remark-input"
            />
          </View>
        </View>

        {/* Total Summary Strip */}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Calculated Total:</Text>
          <Text style={styles.totalValue}>₹{total.toLocaleString('en-IN')}</Text>
        </View>
      </ScrollView>
    </View>
  );
};

export default QuoteRequestForm;

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#DCFCE7', // Soft mint green background matching screenshot
    borderTopLeftRadius: ms(20),
    borderTopRightRadius: ms(20),
    paddingHorizontal: ms(18),
    paddingTop: mvs(14),
    paddingBottom: mvs(8),
    borderWidth: 1,
    borderColor: '#BBF7D0',
    maxHeight: mvs(380),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: mvs(12),
  },
  headerSpacer: {
    width: ms(24),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
    textAlign: 'center',
  },
  closeBtn: {
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#334155',
    lineHeight: rf(15),
  },
  scrollContent: {
    paddingBottom: mvs(10),
  },
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: mvs(12),
  },
  remarkRow: {
    alignItems: 'flex-start',
  },
  label: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
    flex: 1,
    marginRight: ms(12),
  },
  remarkLabel: {
    marginTop: mvs(6),
  },
  inputWrapper: {
    width: '56%',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(6),
    borderWidth: 1,
    borderColor: '#334155',
    overflow: 'hidden',
  },
  numericInput: {
    height: mvs(38),
    paddingHorizontal: ms(12),
    fontFamily: FontFamily.medium,
    fontSize: rf(14),
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  stepperInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepperTextInput: {
    flex: 1,
  },
  steppersColumn: {
    width: ms(24),
    height: mvs(38),
    justifyContent: 'center',
    alignItems: 'center',
    borderLeftWidth: 1,
    borderLeftColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  stepperArrowBtn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  stepperArrowText: {
    fontSize: rf(8),
    color: '#475569',
  },
  remarkInputWrapper: {
    borderColor: '#CBD5E1',
    height: mvs(76),
  },
  remarkInput: {
    flex: 1,
    paddingHorizontal: ms(12),
    paddingVertical: mvs(8),
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: ms(8),
    marginTop: mvs(2),
    paddingTop: mvs(6),
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  totalLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#334155',
  },
  totalValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#15803D',
  },
});
