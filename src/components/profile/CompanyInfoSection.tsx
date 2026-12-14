import React from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { FontFamily, ms, mvs, rf, Radius } from '../../helpers';
import { UserProfile } from '../../api/types/user';

interface CompanyInfoSectionProps {
  profile?: UserProfile;
  isEditing: boolean;
  companyName: string;
  brandName: string;
  estdYear: string;
  industryType: string;
  businessType: string;
  operatingStates: string;
  shippingVolume: string;
  primaryGoods: string;
  onCompanyNameChange: (val: string) => void;
  onBrandNameChange: (val: string) => void;
  onEstdYearChange: (val: string) => void;
  onIndustryTypeChange: (val: string) => void;
  onBusinessTypeChange: (val: string) => void;
  onOperatingStatesChange: (val: string) => void;
  onShippingVolumeChange: (val: string) => void;
  onPrimaryGoodsChange: (val: string) => void;
  /** When provided, the field is a master-data dropdown in edit mode instead of free text */
  onIndustryTypePress?: () => void;
  onBusinessTypePress?: () => void;
  onOperatingStatesPress?: () => void;
}

/** Tappable box that opens a picker; looks like the text inputs it replaces */
const DropdownField: React.FC<{ value: string; placeholder: string; onPress: () => void; testID?: string }> = ({
  value,
  placeholder,
  onPress,
  testID,
}) => (
  <TouchableOpacity style={[styles.inputBox, styles.dropdownBox]} onPress={onPress} activeOpacity={0.7} testID={testID}>
    <Text style={[styles.textInput, styles.dropdownText, !value && styles.dropdownPlaceholder]} numberOfLines={1}>
      {value || placeholder}
    </Text>
    <Text style={styles.dropdownChevron}>▾</Text>
  </TouchableOpacity>
);

const displayValue = (val?: string | null) => (val && val.trim() ? val : '');

export const CompanyInfoSection: React.FC<CompanyInfoSectionProps> = ({
  profile,
  isEditing,
  companyName,
  brandName,
  estdYear,
  industryType,
  businessType,
  operatingStates,
  shippingVolume,
  primaryGoods,
  onCompanyNameChange,
  onBrandNameChange,
  onEstdYearChange,
  onIndustryTypeChange,
  onBusinessTypeChange,
  onOperatingStatesChange,
  onShippingVolumeChange,
  onPrimaryGoodsChange,
  onIndustryTypePress,
  onBusinessTypePress,
  onOperatingStatesPress,
}) => {
  const company = profile?.company_info;
  const displayCompanyLegalName = isEditing
    ? companyName
    : displayValue(companyName || company?.company_legal_name || profile?.company_legal_name || profile?.company_name);

  const displayBrandName = isEditing
    ? brandName
    : displayValue(brandName || company?.brand_name || profile?.brand_name);

  const displayEstdYear = isEditing
    ? estdYear
    : displayValue(
        estdYear ||
          (company?.estd_year != null ? String(company.estd_year) : '') ||
          (profile?.estimated_year != null ? String(profile.estimated_year) : '') ||
          (profile?.estd_year != null ? String(profile.estd_year) : '')
      );

  const displayIndustryType = isEditing
    ? industryType
    : displayValue(
        industryType ||
          (company as any)?.industry_type ||
          profile?.industry_type ||
          (company?.industry_type_id ? 'Automobiles' : '')
      );

  const displayBusinessType = isEditing
    ? businessType
    : displayValue(
        businessType ||
          (company as any)?.business_type ||
          profile?.business_type ||
          (company?.business_type_id ? 'Corporate' : '')
      );

  const displayShippingVolume = isEditing
    ? shippingVolume
    : displayValue(
        shippingVolume ||
          (company?.annual_shipping_volume != null ? String(company.annual_shipping_volume) : '') ||
          (profile?.annual_shipping_volume != null ? String(profile.annual_shipping_volume) : '')
      );

  const displayPrimaryGoods = isEditing
    ? primaryGoods
    : displayValue(primaryGoods || company?.primary_goods_type || profile?.primary_goods_type);

  // Parse operating states into a list of strings
  const rawStates = company?.operating_states || profile?.operating_states;
  const stateNames: string[] = React.useMemo(() => {
    if (isEditing) {
      return operatingStates ? operatingStates.split(',').map((s) => s.trim()).filter(Boolean) : [];
    }
    if (Array.isArray(rawStates) && rawStates.length > 0) {
      return rawStates.map((s: any) => (typeof s === 'object' && s?.name ? s.name : String(s)));
    }
    if (operatingStates) {
      return operatingStates.split(',').map((s) => s.trim()).filter(Boolean);
    }
    return [];
  }, [isEditing, rawStates, operatingStates]);

  return (
    <View style={[styles.card, isEditing && styles.editingCardBg]}>
      <Text style={styles.sectionTitle}>Company Info</Text>

      {/* Company Legal Name */}
      <View style={styles.inputGroup}>
        <Text style={styles.fieldLabel}>Company Legal Name*</Text>
        {!isEditing ? (
          <View style={styles.displayBox}>
            <Text style={styles.displayText}>{displayCompanyLegalName}</Text>
          </View>
        ) : (
          <View style={styles.inputBox}>
            <TextInput
              style={styles.textInput}
              value={companyName}
              onChangeText={onCompanyNameChange}
              placeholder="Company Legal Name"
              placeholderTextColor="#B8B8B8"
            />
          </View>
        )}
      </View>

      {/* Brand Name */}
      <View style={styles.inputGroup}>
        <Text style={styles.fieldLabel}>Brand Name*</Text>
        {!isEditing ? (
          <View style={styles.displayBox}>
            <Text style={styles.displayText}>{displayBrandName}</Text>
          </View>
        ) : (
          <View style={styles.inputBox}>
            <TextInput
              style={styles.textInput}
              value={brandName}
              onChangeText={onBrandNameChange}
              placeholder="Brand Name"
              placeholderTextColor="#B8B8B8"
            />
          </View>
        )}
      </View>

      {/* Row: Estd. Year & Industry Type */}
      <View style={styles.twoColRow}>
        <View style={styles.colHalf}>
          <Text style={styles.fieldLabel}>Estd. year*</Text>
          {!isEditing ? (
            <View style={styles.displayBox}>
              <Text style={styles.displayText}>{displayEstdYear}</Text>
            </View>
          ) : (
            <View style={styles.inputBox}>
              <TextInput
                style={styles.textInput}
                value={estdYear}
                onChangeText={onEstdYearChange}
                placeholder="Year (e.g. 2015)"
                placeholderTextColor="#B8B8B8"
                keyboardType="numeric"
              />
            </View>
          )}
        </View>

        <View style={styles.colHalf}>
          <Text style={styles.fieldLabel}>Industry Type*</Text>
          {!isEditing ? (
            <View style={styles.displayBox}>
              <Text style={styles.displayText}>{displayIndustryType}</Text>
            </View>
          ) : onIndustryTypePress ? (
            <DropdownField
              value={industryType}
              placeholder="Select Industry Type"
              onPress={onIndustryTypePress}
              testID="industry-type-dropdown"
            />
          ) : (
            <View style={styles.inputBox}>
              <TextInput
                style={styles.textInput}
                value={industryType}
                onChangeText={onIndustryTypeChange}
                placeholder="Industry Type"
                placeholderTextColor="#B8B8B8"
              />
            </View>
          )}
        </View>
      </View>

      {/* Business Type */}
      <View style={styles.inputGroup}>
        <Text style={styles.fieldLabel}>Business Type*</Text>
        {!isEditing ? (
          <View style={styles.displayBox}>
            <Text style={styles.displayText}>{displayBusinessType}</Text>
          </View>
        ) : onBusinessTypePress ? (
          <DropdownField
            value={businessType}
            placeholder="Select Business Type"
            onPress={onBusinessTypePress}
            testID="business-type-dropdown"
          />
        ) : (
          <View style={styles.inputBox}>
            <TextInput
              style={styles.textInput}
              value={businessType}
              onChangeText={onBusinessTypeChange}
              placeholder="Business Type"
              placeholderTextColor="#B8B8B8"
            />
          </View>
        )}
      </View>

      {/* Operating States */}
      <View style={styles.inputGroup}>
        <Text style={styles.fieldLabel}>Operating States*</Text>
        {!isEditing ? (
          <View style={styles.tagDisplayRow}>
            {stateNames.length > 0 ? (
              stateNames.map((state, idx) => (
                <View key={idx} style={styles.stateTag}>
                  <Text style={styles.stateTagText}>{state}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.noStatesText}>No selected states</Text>
            )}
          </View>
        ) : onOperatingStatesPress ? (
          <>
            <DropdownField
              value={stateNames.length > 0 ? `${stateNames.length} selected` : ''}
              placeholder="Select Operating States"
              onPress={onOperatingStatesPress}
              testID="operating-states-dropdown"
            />
            {stateNames.length > 0 ? (
              <View style={styles.tagDisplayRow}>
                {stateNames.map((state, idx) => (
                  <View key={idx} style={styles.stateTag}>
                    <Text style={styles.stateTagText}>{state}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        ) : (
          <View style={styles.inputBox}>
            <TextInput
              style={styles.textInput}
              value={operatingStates}
              onChangeText={onOperatingStatesChange}
              placeholder="Operating States (comma separated)"
              placeholderTextColor="#B8B8B8"
            />
          </View>
        )}
      </View>

      {/* Annual Shipping Volume & Primary Goods */}
      <View style={styles.twoColRow}>
        <View style={styles.colHalf}>
          <Text style={styles.fieldLabel}>Annual Shipping Volume*</Text>
          {!isEditing ? (
            <View style={styles.displayBox}>
              <Text style={styles.displayText}>{displayShippingVolume}</Text>
            </View>
          ) : (
            <View style={styles.inputBox}>
              <TextInput
                style={styles.textInput}
                value={shippingVolume}
                onChangeText={onShippingVolumeChange}
                placeholder="Shipping Volume"
                placeholderTextColor="#B8B8B8"
                keyboardType="numeric"
              />
            </View>
          )}
        </View>

        <View style={styles.colHalf}>
          <Text style={styles.fieldLabel}>Primary Goods Type*</Text>
          {!isEditing ? (
            <View style={styles.displayBox}>
              <Text style={styles.displayText}>{displayPrimaryGoods}</Text>
            </View>
          ) : (
            <View style={styles.inputBox}>
              <TextInput
                style={styles.textInput}
                value={primaryGoods}
                onChangeText={onPrimaryGoodsChange}
                placeholder="Primary Goods"
                placeholderTextColor="#B8B8B8"
              />
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

export default CompanyInfoSection;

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
  dropdownBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: {
    flex: 1,
    marginRight: ms(8),
  },
  dropdownPlaceholder: {
    color: '#B8B8B8',
  },
  dropdownChevron: {
    fontSize: rf(14),
    color: '#697386',
  },
  tagDisplayRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: ms(6),
    paddingVertical: mvs(4),
  },
  stateTag: {
    backgroundColor: '#EEF0F2',
    paddingHorizontal: ms(10),
    paddingVertical: mvs(4),
    borderRadius: ms(6),
  },
  stateTagText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#2C3137',
  },
  noStatesText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#888999',
  },
});


