import React from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { FontFamily, ms, mvs, rf, Radius } from '../../helpers';
import { UserProfile } from '../../api/types/user';

interface LegalFinancialSectionProps {
  profile?: UserProfile;
  isEditing?: boolean;
  gstTaxId: string;
  cinNumber: string;
  bankAcc: string;
  ifscCode: string;
  paymentPref: string;
  onGstTaxIdChange: (val: string) => void;
  onCinNumberChange: (val: string) => void;
  onBankAccChange: (val: string) => void;
  onIfscCodeChange: (val: string) => void;
  onPaymentPrefChange: (val: string) => void;
}

const displayValue = (val?: string | null) => (val && val.trim() ? val : '');

export const LegalFinancialSection: React.FC<LegalFinancialSectionProps> = ({
  profile,
  isEditing = false,
  gstTaxId,
  cinNumber,
  bankAcc,
  ifscCode,
  paymentPref,
  onGstTaxIdChange,
  onCinNumberChange,
  onBankAccChange,
  onIfscCodeChange,
  onPaymentPrefChange,
}) => {
  const legal = profile?.legal_info;
  const displayGstTaxId = isEditing ? gstTaxId : displayValue(gstTaxId || legal?.gst_tax_id || profile?.gst_tax_id);
  const displayCinNumber = isEditing ? cinNumber : displayValue(cinNumber || legal?.cin_number || profile?.cin_number);
  const displayBankAcc = isEditing ? bankAcc : displayValue(bankAcc || legal?.bank_account_number || profile?.bank_account_number);
  const displayIfscCode = isEditing ? ifscCode : displayValue(ifscCode || legal?.ifsc_code || profile?.ifsc_code);
  const displayPaymentPref = isEditing ? paymentPref : displayValue(paymentPref || legal?.payment_preference || profile?.payment_preference);

  return (
    <View style={[styles.card, isEditing && styles.editingCardBg]}>
      <Text style={styles.sectionTitle}>Legal & Financial</Text>

      {/* GST IN / Tax ID */}
      <View style={styles.inputGroup}>
        <Text style={styles.fieldLabel}>GST IN / Tax ID*</Text>
        {!isEditing ? (
          <View style={styles.displayBox}>
            <Text style={styles.displayText}>{displayGstTaxId}</Text>
          </View>
        ) : (
          <View style={styles.inputBox}>
            <TextInput
              style={styles.textInput}
              value={gstTaxId}
              onChangeText={onGstTaxIdChange}
              placeholder="GST IN / Tax ID"
              placeholderTextColor="#B8B8B8"
              autoCapitalize="characters"
            />
          </View>
        )}
      </View>

      {/* CIN Number */}
      <View style={styles.inputGroup}>
        <Text style={styles.fieldLabel}>CIN Number*</Text>
        {!isEditing ? (
          <View style={styles.displayBox}>
            <Text style={styles.displayText}>{displayCinNumber}</Text>
          </View>
        ) : (
          <View style={styles.inputBox}>
            <TextInput
              style={styles.textInput}
              value={cinNumber}
              onChangeText={onCinNumberChange}
              placeholder="CIN Number"
              placeholderTextColor="#B8B8B8"
              autoCapitalize="characters"
            />
          </View>
        )}
      </View>

      {/* Bank Acc Number */}
      <View style={styles.inputGroup}>
        <Text style={styles.fieldLabel}>Bank Acc Number*</Text>
        {!isEditing ? (
          <View style={styles.displayBox}>
            <Text style={styles.displayText}>{displayBankAcc}</Text>
          </View>
        ) : (
          <View style={styles.inputBox}>
            <TextInput
              style={styles.textInput}
              value={bankAcc}
              onChangeText={onBankAccChange}
              placeholder="Bank Account Number"
              placeholderTextColor="#B8B8B8"
              keyboardType="numeric"
            />
          </View>
        )}
      </View>

      {/* IFSC Code */}
      <View style={styles.inputGroup}>
        <Text style={styles.fieldLabel}>IFSC Code*</Text>
        {!isEditing ? (
          <View style={styles.displayBox}>
            <Text style={styles.displayText}>{displayIfscCode}</Text>
          </View>
        ) : (
          <View style={styles.inputBox}>
            <TextInput
              style={styles.textInput}
              value={ifscCode}
              onChangeText={onIfscCodeChange}
              placeholder="IFSC Code"
              placeholderTextColor="#B8B8B8"
              autoCapitalize="characters"
            />
          </View>
        )}
      </View>

      {/* Payment Preference */}
      <View style={styles.inputGroup}>
        <Text style={styles.fieldLabel}>Payment Preference*</Text>
        {!isEditing ? (
          <View style={styles.displayBox}>
            <Text style={styles.displayText}>{displayPaymentPref}</Text>
          </View>
        ) : (
          <View style={styles.inputBox}>
            <TextInput
              style={styles.textInput}
              value={paymentPref}
              onChangeText={onPaymentPrefChange}
              placeholder="Payment Preference (e.g. ADVANCE 30%)"
              placeholderTextColor="#B8B8B8"
            />
          </View>
        )}
      </View>
    </View>
  );
};

export default LegalFinancialSection;

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: ms(16),
    marginHorizontal: ms(16),
    marginVertical: mvs(8),
    borderWidth: 1,
    borderColor: '#EFEFEF',
    gap: mvs(10),
  },
  editingCardBg: {
    backgroundColor: '#FFF8F8',
    borderColor: '#F8D7D9',
  },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#151B2B',
    marginBottom: mvs(4),
  },
  inputGroup: {
    gap: mvs(4),
  },
  fieldLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#697386',
  },
  displayBox: {
    height: mvs(38),
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E8ECF0',
    borderRadius: Radius.md,
    paddingHorizontal: ms(12),
    justifyContent: 'center',
  },
  displayText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#2C3137',
  },
  inputBox: {
    height: mvs(40),
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E2E5E9',
    borderRadius: Radius.md,
    paddingHorizontal: ms(12),
    justifyContent: 'center',
  },
  textInput: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13),
    color: '#151B2B',
    paddingVertical: 0,
  },
});


