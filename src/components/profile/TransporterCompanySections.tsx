import React from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardTypeOptions } from 'react-native';
import { ms, mvs, rf, Radius } from '../../helpers/dimensions';
import { FontFamily } from '../../helpers/fonts';

/**
 * Transporter-only profile sections matching the web transporter profile:
 * Company Info, Legal & Financial and Post Detention Charges.
 * (The shared CompanyInfoSection / LegalFinancialSection hold the shipper's fields.)
 */

type TextFieldProps = {
  label: string;
  value: string;
  isEditing: boolean;
  onChangeText: (val: string) => void;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'characters' | 'words';
  maxLength?: number;
  testID?: string;
};

const TextField: React.FC<TextFieldProps> = ({
  label,
  value,
  isEditing,
  onChangeText,
  keyboardType,
  autoCapitalize,
  maxLength,
  testID,
}) => (
  <View style={styles.inputGroup}>
    <Text style={styles.fieldLabel}>{label}</Text>
    {isEditing ? (
      <View style={styles.inputBox}>
        <TextInput
          style={styles.textInput}
          value={value}
          onChangeText={onChangeText}
          placeholder={label.replace('*', '')}
          placeholderTextColor="#B8B8B8"
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          maxLength={maxLength}
          testID={testID}
        />
      </View>
    ) : (
      <View style={styles.displayBox}>
        <Text style={styles.displayText} numberOfLines={1}>
          {value}
        </Text>
      </View>
    )}
  </View>
);

type DropdownFieldProps = {
  label: string;
  value: string;
  isEditing: boolean;
  onPress: () => void;
  testID?: string;
};

const DropdownField: React.FC<DropdownFieldProps> = ({ label, value, isEditing, onPress, testID }) => (
  <View style={styles.inputGroup}>
    <Text style={styles.fieldLabel}>{label}</Text>
    {isEditing ? (
      <TouchableOpacity
        style={[styles.inputBox, styles.dropdownBox]}
        onPress={onPress}
        activeOpacity={0.7}
        testID={testID}
      >
        <Text style={[styles.textInput, styles.dropdownText, !value && styles.placeholder]} numberOfLines={1}>
          {value || `Select ${label.replace('*', '')}`}
        </Text>
        <Text style={styles.chevron}>▾</Text>
      </TouchableOpacity>
    ) : (
      <View style={styles.displayBox}>
        <Text style={styles.displayText} numberOfLines={1}>
          {value}
        </Text>
      </View>
    )}
  </View>
);

/* ------------------------------------------------------------------ */

export interface TransporterCompanyInfoSectionProps {
  isEditing: boolean;
  companyName: string;
  estdYear: string;
  cinNumber: string;
  industryTypeLabel: string;
  businessTypeLabel: string;
  fleetSizeLabel: string;
  operatingStateNames: string[];
  onCompanyNameChange: (val: string) => void;
  onEstdYearChange: (val: string) => void;
  onCinNumberChange: (val: string) => void;
  onIndustryTypePress: () => void;
  onBusinessTypePress: () => void;
  onFleetSizePress: () => void;
  onOperatingStatesPress: () => void;
}

export const TransporterCompanyInfoSection: React.FC<TransporterCompanyInfoSectionProps> = (p) => (
  <View style={[styles.card, p.isEditing && styles.editingCardBg]} testID="transporter-company-info">
    <Text style={styles.sectionTitle}>Company Info</Text>

    <TextField
      label="Company Legal Name*"
      value={p.companyName}
      isEditing={p.isEditing}
      onChangeText={p.onCompanyNameChange}
    />

    <View style={styles.twoColRow}>
      <View style={styles.colHalf}>
        <TextField
          label="Estd. Year*"
          value={p.estdYear}
          isEditing={p.isEditing}
          onChangeText={p.onEstdYearChange}
          keyboardType="number-pad"
          maxLength={4}
        />
      </View>
      <View style={styles.colHalf}>
        <DropdownField
          label="Industry Type*"
          value={p.industryTypeLabel}
          isEditing={p.isEditing}
          onPress={p.onIndustryTypePress}
          testID="transporter-industry-dropdown"
        />
      </View>
    </View>

    <TextField
      label="CIN Number"
      value={p.cinNumber}
      isEditing={p.isEditing}
      onChangeText={p.onCinNumberChange}
      autoCapitalize="characters"
      maxLength={21}
    />

    <View style={styles.twoColRow}>
      <View style={styles.colHalf}>
        <DropdownField
          label="Business Type*"
          value={p.businessTypeLabel}
          isEditing={p.isEditing}
          onPress={p.onBusinessTypePress}
          testID="transporter-business-dropdown"
        />
      </View>
      <View style={styles.colHalf}>
        <DropdownField
          label="Fleet Size*"
          value={p.fleetSizeLabel}
          isEditing={p.isEditing}
          onPress={p.onFleetSizePress}
          testID="transporter-fleet-size-dropdown"
        />
      </View>
    </View>

    <View style={styles.inputGroup}>
      <Text style={styles.fieldLabel}>Operating States*</Text>
      {p.isEditing ? (
        <TouchableOpacity
          style={[styles.inputBox, styles.dropdownBox]}
          onPress={p.onOperatingStatesPress}
          activeOpacity={0.7}
          testID="transporter-states-dropdown"
        >
          <Text
            style={[styles.textInput, styles.dropdownText, p.operatingStateNames.length === 0 && styles.placeholder]}
          >
            {p.operatingStateNames.length > 0
              ? `${p.operatingStateNames.length} selected`
              : 'Select Operating States'}
          </Text>
          <Text style={styles.chevron}>▾</Text>
        </TouchableOpacity>
      ) : null}
      <View style={styles.tagRow}>
        {p.operatingStateNames.length > 0 ? (
          p.operatingStateNames.map((name) => (
            <View key={name} style={styles.tag}>
              <Text style={styles.tagText}>{name}</Text>
            </View>
          ))
        ) : !p.isEditing ? (
          <Text style={styles.emptyText}>No selected states</Text>
        ) : null}
      </View>
    </View>
  </View>
);

/* ------------------------------------------------------------------ */

export interface TransporterLegalFinancialSectionProps {
  isEditing: boolean;
  gstTaxId: string;
  bankAcc: string;
  ifscCode: string;
  upiId: string;
  onGstTaxIdChange: (val: string) => void;
  onBankAccChange: (val: string) => void;
  onIfscCodeChange: (val: string) => void;
  onUpiIdChange: (val: string) => void;
}

export const TransporterLegalFinancialSection: React.FC<TransporterLegalFinancialSectionProps> = (p) => (
  <View style={[styles.card, p.isEditing && styles.editingCardBg]} testID="transporter-legal-financial">
    <Text style={styles.sectionTitle}>Legal & Financial</Text>
    <TextField
      label="GST / Tax ID"
      value={p.gstTaxId}
      isEditing={p.isEditing}
      onChangeText={p.onGstTaxIdChange}
      autoCapitalize="characters"
      maxLength={15}
    />
    <View style={styles.twoColRow}>
      <View style={styles.colHalf}>
        <TextField
          label="Bank Account No."
          value={p.bankAcc}
          isEditing={p.isEditing}
          onChangeText={p.onBankAccChange}
          keyboardType="number-pad"
          maxLength={18}
        />
      </View>
      <View style={styles.colHalf}>
        <TextField
          label="IFSC Code"
          value={p.ifscCode}
          isEditing={p.isEditing}
          onChangeText={p.onIfscCodeChange}
          autoCapitalize="characters"
          maxLength={11}
        />
      </View>
    </View>
    <TextField
      label="UPI ID"
      value={p.upiId}
      isEditing={p.isEditing}
      onChangeText={p.onUpiIdChange}
      autoCapitalize="none"
      testID="transporter-upi-input"
    />
  </View>
);

/* ------------------------------------------------------------------ */

export const DETENTION_CHARGE_UNITS = [
  { id: 'per_day', label: 'Per Day' },
  { id: 'per_hour', label: 'Per Hour' },
];

export interface DetentionChargesSectionProps {
  isEditing: boolean;
  amount: string;
  unit: string;
  onAmountChange: (val: string) => void;
  onUnitPress: () => void;
}

export const DetentionChargesSection: React.FC<DetentionChargesSectionProps> = (p) => {
  const unitLabel = DETENTION_CHARGE_UNITS.find((u) => u.id === p.unit)?.label || p.unit;
  return (
    <View style={[styles.card, p.isEditing && styles.editingCardBg]} testID="transporter-detention">
      <Text style={styles.sectionTitle}>Post Detention Charges</Text>
      <View style={styles.twoColRow}>
        <View style={styles.colHalf}>
          <TextField
            label="Detention Charge Amount"
            value={p.amount}
            isEditing={p.isEditing}
            onChangeText={p.onAmountChange}
            keyboardType="decimal-pad"
            testID="detention-amount-input"
          />
        </View>
        <View style={styles.colHalf}>
          <DropdownField
            label="Charge Unit"
            value={unitLabel}
            isEditing={p.isEditing}
            onPress={p.onUnitPress}
            testID="detention-unit-dropdown"
          />
        </View>
      </View>
    </View>
  );
};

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
  twoColRow: {
    flexDirection: 'row',
    gap: ms(10),
  },
  colHalf: {
    flex: 1,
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
  dropdownBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: {
    flex: 1,
    marginRight: ms(8),
  },
  placeholder: {
    color: '#B8B8B8',
  },
  chevron: {
    fontSize: rf(14),
    color: '#697386',
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(6),
  },
  tag: {
    backgroundColor: '#EEF0F2',
    paddingHorizontal: ms(10),
    paddingVertical: mvs(4),
    borderRadius: ms(6),
  },
  tagText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#2C3137',
  },
  emptyText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#888999',
  },
});
