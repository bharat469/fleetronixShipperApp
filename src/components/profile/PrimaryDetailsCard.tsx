import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { FontFamily, PencilIcon, ms, mvs, rf, Radius } from '../../helpers';
import { UserProfile } from '../../api/types/user';

interface PrimaryDetailsCardProps {
  profile?: UserProfile;
  isEditing: boolean;
  firstName: string;
  lastName: string;
  pan: string;
  mobile: string;
  email: string;
  onFirstNameChange: (val: string) => void;
  onLastNameChange: (val: string) => void;
  onPanChange: (val: string) => void;
  onMobileChange: (val: string) => void;
  onEmailChange: (val: string) => void;
  onEditPress: () => void;
  /** Keep the fields as text even while the profile is in edit mode */
  readOnly?: boolean;
}

const displayValue = (val?: string | null) => (val && val.trim() ? val : '');

export const PrimaryDetailsCard: React.FC<PrimaryDetailsCardProps> = ({
  profile,
  isEditing,
  firstName,
  lastName,
  pan,
  mobile,
  email,
  onFirstNameChange,
  onLastNameChange,
  onPanChange,
  onMobileChange,
  onEmailChange,
  onEditPress,
  readOnly = false,
}) => {
  const showInputs = isEditing && !readOnly;
  const displayEmail = showInputs ? email : displayValue(email || profile?.email);
  const displayMobile = showInputs ? mobile : displayValue(mobile || profile?.mobile);
  const displayPan = showInputs ? pan : displayValue(pan || profile?.pan);
  const displayFirstName = showInputs ? firstName : displayValue(firstName || profile?.first_name);
  const displayLastName = showInputs ? lastName : displayValue(lastName || profile?.last_name);

  return (
    <View style={[styles.card, showInputs && styles.editingCardBg]}>
      {/* Card Header: Title & Edit Button */}
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>Primary Details</Text>

        <TouchableOpacity
          style={[styles.editBtn, isEditing && styles.cancelBtn]}
          onPress={onEditPress}
          activeOpacity={0.8}
        >
          <PencilIcon width={ms(12)} height={mvs(12)} color={isEditing ? '#697386' : '#FFFFFF'} />
          <Text style={[styles.editBtnText, isEditing && styles.cancelBtnText]}>
            {isEditing ? 'Cancel' : 'Edit'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Fields Content */}
      {!showInputs ? (
        /* View Mode Grid */
        <View style={styles.viewGrid}>
          {/* Row 1: First Name & Last Name */}
          <View style={styles.twoColRow}>
            <View style={styles.colHalf}>
              <Text style={styles.label}>First Name</Text>
              <Text style={styles.valueBold}>{displayFirstName}</Text>
            </View>
            <View style={styles.colHalf}>
              <Text style={styles.label}>Last Name</Text>
              <Text style={styles.valueBold}>{displayLastName}</Text>
            </View>
          </View>

          {/* Row 2: PAN */}
          <View style={styles.singleRow}>
            <Text style={styles.label}>PAN</Text>
            <Text style={styles.valueBold}>{displayPan}</Text>
          </View>

          {/* Row 3: Mobile & Email */}
          <View style={styles.twoColRow}>
            <View style={styles.colHalf}>
              <Text style={styles.label}>Mobile</Text>
              <Text style={styles.valueBold}>{displayMobile}</Text>
            </View>
            <View style={styles.colHalf}>
              <Text style={styles.label}>Email</Text>
              <Text style={styles.valueBold}>{displayEmail}</Text>
            </View>
          </View>
        </View>
      ) : (
        /* Edit Mode Form Inputs */
        <View style={styles.editForm}>
          {/* First Name & Last Name Inputs */}
          <View style={styles.twoColRow}>
            <View style={styles.colHalf}>
              <Text style={styles.fieldLabel}>First name</Text>
              <View style={styles.inputBox}>
                <TextInput
                  style={styles.textInput}
                  value={firstName}
                  onChangeText={onFirstNameChange}
                  placeholder="First name"
                  placeholderTextColor="#B8B8B8"
                />
              </View>
            </View>
            <View style={styles.colHalf}>
              <Text style={styles.fieldLabel}>Last name</Text>
              <View style={styles.inputBox}>
                <TextInput
                  style={styles.textInput}
                  value={lastName}
                  onChangeText={onLastNameChange}
                  placeholder="Last name"
                  placeholderTextColor="#B8B8B8"
                />
              </View>
            </View>
          </View>

          {/* PAN Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.fieldLabel}>PAN</Text>
            <View style={styles.inputBox}>
              <TextInput
                style={styles.textInput}
                value={pan}
                onChangeText={onPanChange}
                placeholder="Enter PAN Number"
                placeholderTextColor="#B8B8B8"
                autoCapitalize="characters"
              />
            </View>
          </View>

          {/* Mobile Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.fieldLabel}>Mobile</Text>
            <View style={styles.inputBox}>
              <TextInput
                style={styles.textInput}
                value={mobile}
                onChangeText={onMobileChange}
                placeholder="Mobile Number"
                placeholderTextColor="#B8B8B8"
                keyboardType="phone-pad"
              />
            </View>
          </View>

          {/* Email Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.fieldLabel}>Email</Text>
            <View style={styles.inputBox}>
              <TextInput
                style={styles.textInput}
                value={email}
                onChangeText={onEmailChange}
                placeholder="Email Address"
                placeholderTextColor="#B8B8B8"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

export default PrimaryDetailsCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: ms(16),
    marginHorizontal: ms(16),
    marginVertical: mvs(8),
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  editingCardBg: {
    backgroundColor: '#FFF8F8',
    borderColor: '#F8D7D9',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(14),
  },
  cardTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#151B2B',
  },
  editBtn: {
    backgroundColor: '#2457D6',
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    paddingHorizontal: ms(12),
    paddingVertical: mvs(5),
    borderRadius: ms(8),
  },
  cancelBtn: {
    backgroundColor: '#EAECEF',
  },
  editBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#FFFFFF',
  },
  cancelBtnText: {
    color: '#697386',
  },
  viewGrid: {
    gap: mvs(12),
  },
  twoColRow: {
    flexDirection: 'row',
    gap: ms(12),
  },
  colHalf: {
    flex: 1,
  },
  singleRow: {},
  label: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#888999',
    marginBottom: mvs(2),
  },
  valueBold: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#151B2B',
  },
  editForm: {
    gap: mvs(12),
  },
  inputGroup: {
    gap: mvs(4),
  },
  fieldLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#697386',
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


