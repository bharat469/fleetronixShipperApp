import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from 'react-native';
import { FontFamily } from '../../helpers/fonts';
import { ms, mvs, rf } from '../../helpers/dimensions';

export interface GiveCounterOfferSectionProps {
  visible: boolean;
  amount: string;
  onChangeAmount: (text: string) => void;
  onClose: () => void;
  onSubmit: () => void;
  isSubmitting?: boolean;
  theme?: 'green' | 'purple';
}

export const GiveCounterOfferSection: React.FC<GiveCounterOfferSectionProps> = ({
  visible,
  amount,
  onChangeAmount,
  onClose,
  onSubmit,
  isSubmitting = false,
  theme = 'green',
}) => {
  const isGreen = theme === 'green';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardAvoid}
          >
            <TouchableWithoutFeedback>
              <View
                style={[
                  styles.cardContainer,
                  isGreen ? styles.cardContainerGreen : styles.cardContainerPurple,
                ]}
              >
                {/* Header: Title and Close (✕) */}
                <View style={styles.headerRow}>
                  <Text style={styles.title}>Give Counter Offer</Text>
                  <TouchableOpacity
                    onPress={onClose}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    style={styles.closeBtn}
                    accessibilityLabel="Close Counter Offer"
                    testID="counter-offer-close-btn"
                  >
                    <Text style={styles.closeBtnText}>✕</Text>
                  </TouchableOpacity>
                </View>

                {/* Input Field: "Enter counter offer" */}
                <View style={styles.inputWrapper}>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter counter offer"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={amount}
                    onChangeText={onChangeAmount}
                    autoFocus
                    testID="counter-offer-amount-input"
                    accessibilityLabel="Counter Offer Amount"
                  />
                </View>

                {/* Submit Counter Button */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={onSubmit}
                  disabled={isSubmitting}
                  style={[
                    styles.submitBtn,
                    isGreen ? styles.submitBtnGreen : styles.submitBtnPurple,
                    isSubmitting && styles.submitBtnDisabled,
                  ]}
                  testID="counter-offer-submit-btn"
                  accessibilityLabel="Submit Counter"
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color="#1E293B" />
                  ) : (
                    <Text style={styles.submitBtnText}>Submit Counter</Text>
                  )}
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </KeyboardAvoidingView>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default GiveCounterOfferSection;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(20),
  },
  keyboardAvoid: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContainer: {
    width: '100%',
    borderRadius: ms(24),
    paddingHorizontal: ms(20),
    paddingTop: mvs(18),
    paddingBottom: mvs(20),
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  cardContainerGreen: {
    backgroundColor: '#D8F7E5',
    borderColor: '#B9ECCF',
  },
  cardContainerPurple: {
    backgroundColor: '#DEDDF9',
    borderColor: '#C7CEFA',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(14),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(18),
    color: '#1E293B',
  },
  closeBtn: {
    padding: ms(4),
  },
  closeBtnText: {
    fontSize: rf(20),
    color: '#475569',
    fontFamily: FontFamily.medium,
    lineHeight: rf(22),
  },
  inputWrapper: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    height: mvs(52),
    justifyContent: 'center',
    paddingHorizontal: ms(16),
    marginBottom: mvs(14),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  input: {
    fontFamily: FontFamily.medium,
    fontSize: rf(16),
    color: '#0F172A',
    height: '100%',
  },
  submitBtn: {
    borderRadius: ms(16),
    height: mvs(50),
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  submitBtnGreen: {
    backgroundColor: '#C2EDD5',
  },
  submitBtnPurple: {
    backgroundColor: '#C8C5F0',
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#1E293B',
  },
});
