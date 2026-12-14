import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import {
  FontFamily,
  SvgImage,
  Svgs,
  CheckmarkSmallIcon,
  EyeIcon,
  EyeOffIcon,
  ms,
  mvs,
  rf,
  Radius,
  formatErrorMessage,
} from '../../helpers';
import { BeforeAuthNavigationProp, BeforeAuthParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store';
import { clearSignupData, setOptedAssured } from '../../store/slices/signupSlice';
import { useCreatePasswordMutation } from '../../hooks/auth/useCreatePasswordMutation';
import { ErrorBottomSheet } from '../../components/ErrorBottomSheet';
import { CreatePasswordPayload } from '../../api/types/auth';

type ChangePasswordRouteProp = RouteProp<BeforeAuthParamList, 'ChangePassword'>;

export const ChangePasswordScreen: React.FC = () => {
  const navigation = useNavigation<BeforeAuthNavigationProp>();
  const route = useRoute<ChangePasswordRouteProp>();
  const dispatch = useAppDispatch();
  const signupState = useAppSelector((state) => state.signup);

  const createPasswordMutation = useCreatePasswordMutation();

  // Optional user data passed from previous step or Redux
  const userName = route.params?.name || signupState.first_name || 'Prashant';
  const userEmail = signupState.email || route.params?.email || 'xyz@jf@com';
  const accountType = route.params?.accountType || 'Transporter';

  // Password States
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Assured Checkbox state (initial state MUST be false per requirement)
  const [isAssuredOptIn, setIsAssuredOptIn] = useState(signupState.opted_assured || false);

  // Error Bottom Sheet State
  const [isErrorSheetVisible, setIsErrorSheetVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Requirement Validations
  const hasMinLength = newPassword.length >= 8;
  const hasNumberOrSymbol = /[0-9!@#$%^&*(),.?":{}|<>]/.test(newPassword);

  // Name/email check (cannot contain name or email)
  const containsNameOrEmail = React.useMemo(() => {
    if (!newPassword) return false;
    const pwdLower = newPassword.toLowerCase();
    const namePart = userName.toLowerCase().trim();
    const emailPrefix = userEmail.split('@')[0].toLowerCase().trim();

    if (namePart && pwdLower.includes(namePart)) return true;
    if (emailPrefix && pwdLower.includes(emailPrefix)) return true;
    return false;
  }, [newPassword, userName, userEmail]);

  const notContainsNameOrEmail = !containsNameOrEmail;

  // Password Strength Calculator
  const passwordStrength = React.useMemo(() => {
    if (!newPassword) return { text: 'Weak', color: '#CA1C24' };
    let score = 0;
    if (hasMinLength) score += 1;
    if (hasNumberOrSymbol) score += 1;
    if (notContainsNameOrEmail) score += 1;
    if (newPassword.length >= 12) score += 1;

    if (score <= 1) return { text: 'Weak', color: '#CA1C24' };
    if (score === 2) return { text: 'Fair', color: '#FF9B16' };
    return { text: 'Strong', color: '#2E7D32' };
  }, [newPassword, hasMinLength, hasNumberOrSymbol, notContainsNameOrEmail]);

  // Create Password / Submit handler
  const handleCreateAccount = () => {
    // SECURITY GUARD: Check if OTP was verified before allowing Create Password API
    if (!signupState.isOtpVerified) {
      Alert.alert(
        'Verification Required',
        'Please complete OTP verification before creating a password.'
      );
      navigation.navigate('SignUp');
      return;
    }

    if (!newPassword) {
      Alert.alert('Validation Error', 'Please enter your new password.');
      return;
    }
    if (!confirmPassword) {
      Alert.alert('Validation Error', 'Please confirm your password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Validation Error', 'Passwords do not match.');
      return;
    }
    if (!hasMinLength) {
      Alert.alert('Validation Error', 'Password must be at least 8 characters.');
      return;
    }
    if (!hasNumberOrSymbol) {
      Alert.alert('Validation Error', 'Password must contain at least one number or symbol.');
      return;
    }
    if (containsNameOrEmail) {
      Alert.alert('Validation Error', 'Password cannot contain your name or email address.');
      return;
    }

    // Construct API Payload with boolean opted_assured
    const payload: CreatePasswordPayload = {
      email: userEmail.trim(),
      password: newPassword,
      confirm_password: confirmPassword,
      opted_assured: Boolean(isAssuredOptIn),
    };

    // Execute Create Password API Mutation
    createPasswordMutation.mutate(payload, {
      onSuccess: () => {
        // Clear Redux signup state ONLY on confirmed API success
        dispatch(clearSignupData());

        // Navigate to Registration Success Screen
        navigation.navigate('RegistrationSuccess', {
          accountType: accountType,
        });
      },
      onError: (error) => {
        const backendMessage = formatErrorMessage(
          error,
          'Unable to create password. Please try again.'
        );

        setErrorMessage(backendMessage);
        setIsErrorSheetVisible(true);
      },
    });
  };

  return (
    <SafeAreaView style={styles.outerContainer} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flexOne}
      >
        <View style={styles.whiteCard}>
          {/* Top-Right Decorative Arc */}
          <View style={styles.topRightDecorativeShape} pointerEvents="none" />
          <View style={styles.bottomRightDecorativeShape} pointerEvents="none" />

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            automaticallyAdjustKeyboardInsets={true}
            bounces={false}
          >
            <View style={styles.cardContent}>
              {/* Top Navigation Bar & Fleetronix Logo */}
              <View style={styles.topSection}>
                <View style={styles.logoWrapper}>
                  <SvgImage
                    source={accountType === 'shipper' ? Svgs.logoShipper : Svgs.logoTransporter}
                    width={ms(135)}
                    height={mvs(34)}
                  />
                </View>

                {/* Page Title */}
                <Text style={styles.pageTitle}>Create Account</Text>
              </View>

              {/* Password Form Controls */}
              <View style={styles.formContainer}>
                <Text style={styles.descriptionText}>Please enter your password</Text>

                {/* New Password Input */}
                <View style={styles.inputBox}>
                  <TextInput
                    style={styles.textInput}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="Enter new password"
                    placeholderTextColor="#B8B8B8"
                    secureTextEntry={!showNewPassword}
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    onPress={() => setShowNewPassword(!showNewPassword)}
                    activeOpacity={0.7}
                    style={styles.eyeIconBtn}
                  >
                    {showNewPassword ? (
                      <EyeOffIcon width={ms(18)} height={mvs(18)} color="#888999" />
                    ) : (
                      <EyeIcon width={ms(18)} height={mvs(18)} color="#888999" />
                    )}
                  </TouchableOpacity>
                </View>

                {/* Confirm Password Input */}
                <View style={styles.inputBox}>
                  <TextInput
                    style={styles.textInput}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Confirm password"
                    placeholderTextColor="#B8B8B8"
                    secureTextEntry={!showConfirmPassword}
                    autoCapitalize="none"
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    activeOpacity={0.7}
                    style={styles.eyeIconBtn}
                  >
                    {showConfirmPassword ? (
                      <EyeOffIcon width={ms(18)} height={mvs(18)} color="#888999" />
                    ) : (
                      <EyeIcon width={ms(18)} height={mvs(18)} color="#888999" />
                    )}
                  </TouchableOpacity>
                </View>

                {/* Password Strength & Requirements Checklist */}
                <View style={styles.checklistContainer}>
                  {/* Strength Row */}
                  <View style={styles.checkItemRow}>
                    <CheckmarkSmallIcon
                      width={ms(14)}
                      height={mvs(14)}
                      color={passwordStrength.color}
                    />
                    <Text style={styles.checkItemText}>
                      Password Strength :{' '}
                      <Text style={{ color: passwordStrength.color, fontFamily: FontFamily.bold }}>
                        {passwordStrength.text}
                      </Text>
                    </Text>
                  </View>

                  {/* Cannot contain name/email */}
                  <View style={styles.checkItemRow}>
                    <CheckmarkSmallIcon
                      width={ms(14)}
                      height={mvs(14)}
                      color={notContainsNameOrEmail && newPassword.length > 0 ? '#2E7D32' : '#888999'}
                    />
                    <Text
                      style={[
                        styles.checkItemText,
                        notContainsNameOrEmail && newPassword.length > 0
                          ? styles.checkItemActive
                          : null,
                      ]}
                    >
                      Cannot contain your name or email address
                    </Text>
                  </View>

                  {/* At least 8 characters */}
                  <View style={styles.checkItemRow}>
                    <CheckmarkSmallIcon
                      width={ms(14)}
                      height={mvs(14)}
                      color={hasMinLength ? '#2E7D32' : '#888999'}
                    />
                    <Text
                      style={[
                        styles.checkItemText,
                        hasMinLength ? styles.checkItemActive : null,
                      ]}
                    >
                      At least 8 characters
                    </Text>
                  </View>

                  {/* Contains number or symbol */}
                  <View style={styles.checkItemRow}>
                    <CheckmarkSmallIcon
                      width={ms(14)}
                      height={mvs(14)}
                      color={hasNumberOrSymbol ? '#2E7D32' : '#888999'}
                    />
                    <Text
                      style={[
                        styles.checkItemText,
                        hasNumberOrSymbol ? styles.checkItemActive : null,
                      ]}
                    >
                      Contains a number or symbol
                    </Text>
                  </View>
                </View>

                {/* Fleetronix Assured Program Card with Checkbox */}
                <TouchableOpacity
                  style={styles.assuredCard}
                  onPress={() => {
                    const nextVal = !isAssuredOptIn;
                    setIsAssuredOptIn(nextVal);
                    dispatch(setOptedAssured(nextVal));
                  }}
                  activeOpacity={0.9}
                >
                  <View style={styles.checkboxWrapper}>
                    {isAssuredOptIn ? (
                      <View style={styles.checkedSquare}>
                        <CheckmarkSmallIcon width={ms(12)} height={mvs(12)} color="#FFFFFF" />
                      </View>
                    ) : (
                      <View style={styles.uncheckedSquare} />
                    )}
                  </View>
                  <Text style={styles.assuredCardText}>
                    Opt in to get full control over tracking, fleet status, fuel status, performance
                    metrix with Fleetronix assured program
                  </Text>
                  <View style={styles.fAssuredBadge}>
                    <Text style={styles.fAssuredLetter}>F</Text>
                    <Text style={styles.fAssuredWord}>Assured</Text>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Bottom Controls Section */}
              <View style={styles.bottomSection}>
                <View style={styles.bottomRow}>
                  {/* Pagination Dots */}
                  <View style={styles.paginationContainer}>
                    <View style={styles.dotInactive} />
                    <View style={styles.dotInactive} />
                    <View style={styles.dotActive} />
                  </View>

                  {/* Create Account CTA */}
                  <TouchableOpacity
                    style={[
                      styles.createAccountBtn,
                      createPasswordMutation.isPending && styles.buttonDisabled,
                    ]}
                    onPress={handleCreateAccount}
                    disabled={createPasswordMutation.isPending}
                    activeOpacity={0.85}
                  >
                    {createPasswordMutation.isPending ? (
                      <ActivityIndicator color="#CA1C24" size="small" style={styles.buttonLoader} />
                    ) : (
                      <>
                        <Text style={styles.createAccountBtnText}>Create Account</Text>
                        <View style={styles.nextArrowBadge}>
                          <SvgImage
                            source={Svgs.rightArrow}
                            width={ms(14)}
                            height={mvs(14)}
                            color="#FFFFFF"
                          />
                        </View>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>

      {/* Error Bottom Sheet */}
      <ErrorBottomSheet
        visible={isErrorSheetVisible}
        onClose={() => setIsErrorSheetVisible(false)}
        title="Create Password Failed"
        errorMessage={errorMessage}
      />
    </SafeAreaView>
  );
};

export default ChangePasswordScreen;

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  flexOne: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: mvs(30),
  },
  whiteCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    marginHorizontal: ms(14),
    marginVertical: mvs(10),
    overflow: 'hidden',
    position: 'relative',
  },

  /* Decorative Background Shapes */
  topRightDecorativeShape: {
    position: 'absolute',
    top: -mvs(35),
    right: -ms(35),
    width: ms(170),
    height: ms(170),
    borderRadius: ms(50),
    backgroundColor: 'rgba(254, 227, 229, 0.65)',
    transform: [{ rotate: '45deg' }],
    zIndex: 0,
  },
  bottomRightDecorativeShape: {
    position: 'absolute',
    right: -ms(45),
    bottom: -mvs(45),
    width: ms(210),
    height: ms(210),
    borderRadius: ms(65),
    backgroundColor: 'rgba(254, 227, 229, 0.45)',
    transform: [{ rotate: '45deg' }],
    zIndex: 0,
  },

  cardContent: {
    flex: 1,
    justifyContent: 'space-between',
    zIndex: 1,
  },

  /* Top Navigation & Header */
  topSection: {
    paddingTop: mvs(14),
  },
  logoWrapper: {
    alignSelf: 'flex-start',
    paddingHorizontal: ms(24),
    marginTop: mvs(8),
    marginBottom: mvs(24),
  },
  pageTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(20),
    color: '#7E8B99',
    textAlign: 'center',
    marginBottom: mvs(14),
  },
  descriptionText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#2C3137',
    paddingHorizontal: ms(24),
    marginBottom: mvs(16),
  },

  /* Form Controls */
  formContainer: {
    paddingHorizontal: ms(24),
    gap: mvs(12),
    marginVertical: mvs(6),
  },
  inputBox: {
    height: mvs(44),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    borderWidth: 1.2,
    borderColor: '#32383E',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(16),
  },
  textInput: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#2C3137',
    flex: 1,
    height: '100%',
    paddingVertical: 0,
  },
  eyeIconBtn: {
    paddingLeft: ms(8),
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* Password Requirements List */
  checklistContainer: {
    gap: mvs(6),
    marginVertical: mvs(4),
  },
  checkItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  checkItemText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#7E8B99',
  },
  checkItemActive: {
    color: '#2C3137',
  },

  /* Assured Program Card */
  assuredCard: {
    marginTop: mvs(8),
    padding: ms(12),
    backgroundColor: '#FFF2F3',
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#E57C82',
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
  },
  checkboxWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkedSquare: {
    width: ms(18),
    height: ms(18),
    borderRadius: ms(4),
    backgroundColor: '#2C3137',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uncheckedSquare: {
    width: ms(18),
    height: ms(18),
    borderRadius: ms(4),
    borderWidth: 1.5,
    borderColor: '#7E8B99',
    backgroundColor: '#FFFFFF',
  },
  assuredCardText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10),
    lineHeight: mvs(13),
    color: '#2C3137',
    flex: 1,
  },
  fAssuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fAssuredLetter: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#CA1C24',
  },
  fAssuredWord: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11),
    color: '#2E7D32',
    fontStyle: 'italic',
  },

  /* Bottom Controls Section */
  bottomSection: {
    paddingHorizontal: ms(24),
    paddingBottom: mvs(10),
    marginTop: mvs(10),
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paginationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  dotActive: {
    width: ms(24),
    height: mvs(7),
    borderRadius: ms(4),
    backgroundColor: '#CA1C24',
  },
  dotInactive: {
    width: ms(7),
    height: ms(7),
    borderRadius: ms(3.5),
    backgroundColor: '#E0E0E0',
  },

  /* Create Account Button */
  createAccountBtn: {
    height: mvs(32),
    backgroundColor: '#FDE8E9',
    borderRadius: ms(10),
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: ms(14),
  },
  buttonDisabled: {
    opacity: 0.7,
    paddingRight: ms(14),
  },
  buttonLoader: {
    paddingHorizontal: ms(12),
  },
  createAccountBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#CA1C24',
    marginRight: ms(8),
  },
  nextArrowBadge: {
    width: mvs(32),
    height: mvs(32),
    borderRadius: ms(10),
    backgroundColor: '#CA1C24',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
