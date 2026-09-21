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
import { useNavigation } from '@react-navigation/native';
import {
  FontFamily,
  SvgImage,
  Svgs,
  TruckIcon,
  ShipperIcon,
  CheckCircleIcon,
  RedCrossIcon,
  GreenCheckIcon,
  ms,
  mvs,
  rf,
  Radius,
} from '../../helpers';
import { BeforeAuthNavigationProp } from '../../navigation/types';
import { useAppDispatch, useAppSelector, store } from '../../store';
import {
  updateSignupData,
  setOtp as setReduxOtp,
  setOtpVerified,
  clearSignupData,
} from '../../store/slices/signupSlice';
import { useSendOtpMutation } from '../../hooks/auth/useSendOtpMutation';
import { useSignupMutation } from '../../hooks/auth/useSignupMutation';
import { ErrorBottomSheet } from '../../components/ErrorBottomSheet';
import { SignupPayload } from '../../api/types/auth';

// Helper validation functions
const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};

const isValidPhone = (phone: string): boolean => {
  const phoneRegex = /^[6-9]\d{9}$/;
  return phoneRegex.test(phone.trim());
};

const isValidPan = (pan: string): boolean => {
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  return panRegex.test(pan.trim().toUpperCase());
};

export const SignUpScreen: React.FC = () => {
  const navigation = useNavigation<BeforeAuthNavigationProp>();
  const dispatch = useAppDispatch();
  const signupState = useAppSelector((state) => state.signup);

  const sendOtpMutation = useSendOtpMutation();
  const signupMutation = useSignupMutation();

  // Multi-step form state (Step 1: Account Type, Step 2: Personal Details, Step 3: OTP Verification)
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1 State
  const [selectedType, setSelectedType] = useState<'transporter' | 'shipper'>(
    (signupState.role as 'transporter' | 'shipper') || 'transporter'
  );

  // Step 2 Form States (Populated from Redux if available)
  const [firstName, setFirstName] = useState(signupState.first_name || 'Prashant');
  const [lastName, setLastName] = useState(signupState.last_name || '');
  const [email, setEmail] = useState(signupState.email || 'xyz@jf@com');
  const [phone, setPhone] = useState(signupState.mobile || '8181880016');
  const [companyName, setCompanyName] = useState(signupState.company_name || '');
  const [panNumber, setPanNumber] = useState(signupState.pan || '');

  // Step 3 OTP Input State
  const [otpInput, setOtpInput] = useState(signupState.otp || '');

  // Touch / Dirtiness state for validation feedback
  const [emailTouched, setEmailTouched] = useState(true);
  const [phoneTouched, setPhoneTouched] = useState(true);
  const [firstNameTouched, setFirstNameTouched] = useState(false);
  const [lastNameTouched, setLastNameTouched] = useState(false);
  const [panTouched, setPanTouched] = useState(false);
  const [otpTouched, setOtpTouched] = useState(false);

  const [resendStatus, setResendStatus] = useState<string | null>(null);

  // Error Bottom Sheet State
  const [isErrorSheetVisible, setIsErrorSheetVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Validation Flags
  const isEmailValid = isValidEmail(email);
  const isEmailError = emailTouched && email.length > 0 && !isEmailValid;

  const isPhoneValid = isValidPhone(phone);
  const isPhoneError = phoneTouched && phone.length > 0 && !isPhoneValid;

  const isPanValid = isValidPan(panNumber);
  const isPanError = panTouched && panNumber.length > 0 && !isPanValid;

  // Handle Resend OTP on Step 3
  const handleResendOtp = () => {
    if (sendOtpMutation.isPending) return;

    sendOtpMutation.mutate(
      {
        mobile: phone.trim(),
        email: email.trim(),
        purpose: 'register',
      },
      {
        onSuccess: () => {
          setResendStatus('OTP sent!');
          setTimeout(() => setResendStatus(null), 3000);
        },
        onError: (error) => {
          const backendMessage =
            error?.message ||
            (error as any)?.response?.data?.message ||
            'Failed to resend OTP. Please try again.';
          setErrorMessage(backendMessage);
          setIsErrorSheetVisible(true);
        },
      }
    );
  };

  // Step 1 -> Step 2 Navigation
  const handleStep1Next = () => {
    dispatch(updateSignupData({ role: selectedType }));
    setStep(2);
  };

  // Step 2 Submit: Validate details, update Redux, call Send OTP API
  const handleStep2SendOtp = () => {
    setEmailTouched(true);
    setPhoneTouched(true);
    setFirstNameTouched(true);
    setLastNameTouched(true);
    setPanTouched(true);

    if (!firstName.trim()) {
      Alert.alert('Validation Error', 'Please enter your first name.');
      return;
    }
    if (!lastName.trim()) {
      Alert.alert('Validation Error', 'Please enter your last name.');
      return;
    }
    if (!isEmailValid) {
      Alert.alert('Validation Error', 'Please enter a valid email address.');
      return;
    }
    if (!isPhoneValid) {
      Alert.alert('Validation Error', 'Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!companyName.trim()) {
      Alert.alert('Validation Error', 'Please enter your company name.');
      return;
    }
    if (!panNumber.trim()) {
      Alert.alert('Validation Error', 'Please enter your PAN card number.');
      return;
    }
    if (!isValidPan(panNumber)) {
      Alert.alert('Validation Error', 'Please enter a valid 10-character PAN card number (e.g. ABCDE1234F).');
      return;
    }

    // Update Redux state with current signup details
    dispatch(
      updateSignupData({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        mobile: phone.trim(),
        company_name: companyName.trim(),
        pan: panNumber.trim().toUpperCase(),
        role: selectedType,
      })
    );

    // Call Send OTP API
    sendOtpMutation.mutate(
      {
        mobile: phone.trim(),
        email: email.trim(),
        purpose: 'register',
      },
      {
        onSuccess: () => {
          // Navigate to OTP Screen (Step 3) ONLY on Send OTP success
          setStep(3);
        },
        onError: (error) => {
          const backendMessage =
            error?.message ||
            (error as any)?.response?.data?.message ||
            (error as any)?.response?.data?.error ||
            'Failed to send OTP. Please check details and try again.';

          setErrorMessage(backendMessage);
          setIsErrorSheetVisible(true);
        },
      }
    );
  };

  // Step 3 Submit: Signup API -> (On Signup Success) -> Navigate to Create Password Screen
  const handleStep3Signup = () => {
    setOtpTouched(true);

    if (!otpInput.trim()) {
      Alert.alert('Validation Error', 'Please enter the OTP sent to your phone/email.');
      return;
    }

    const trimmedOtp = otpInput.trim();

    // Construct signup payload with all required fields
    const payload: SignupPayload = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      email: email.trim(),
      mobile: phone.trim(),
      otp: trimmedOtp,
      company_name: companyName.trim(),
      pan: panNumber.trim().toUpperCase(),
      role: selectedType,
    };

    // Save OTP into Redux
    dispatch(setReduxOtp(trimmedOtp));

    // Call Signup API Mutation
    signupMutation.mutate(payload, {
      onSuccess: () => {
        // Mark OTP verified in Redux
        dispatch(setOtpVerified(true));

        // Navigate to Create Password screen
        navigation.navigate('ChangePassword', {
          name: `${firstName} ${lastName}`.trim(),
          email: email.trim(),
          accountType: selectedType === 'transporter' ? 'Transporter' : 'Shipper',
        });
      },
      onError: (error) => {
        dispatch(setOtpVerified(false));
        const backendMessage =
          error?.message ||
          (error as any)?.response?.data?.message ||
          (error as any)?.response?.data?.error ||
          'Signup failed. Please check your details and try again.';

        setErrorMessage(backendMessage);
        setIsErrorSheetVisible(true);
      },
    });
  };

  const isSubmitting = signupMutation.isPending;

  return (
    <SafeAreaView style={styles.outerContainer} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flexOne}
      >
        <View style={styles.whiteCard}>
          {/* Top-Right Decorative Background Arc */}
          <View style={styles.topRightDecorativeShape} pointerEvents="none" />
          {/* Bottom-Right Decorative Shape */}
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
                  <SvgImage source={Svgs.logo} width={ms(135)} height={mvs(34)} />
                </View>

                {/* Page Title */}
                <Text style={styles.pageTitle}>Create Account</Text>

                {/* Subtitle / Step Description */}
                {step === 1 && (
                  <Text style={styles.descriptionText}>
                    How do you want to register yourself?
                  </Text>
                )}
                {step === 2 && (
                  <Text style={styles.descriptionText}>
                    Enter your personal and organisation details
                  </Text>
                )}
                {step === 3 && (
                  <Text style={styles.descriptionText}>
                    Enter the OTP sent to {phone || 'your mobile'}
                  </Text>
                )}
              </View>

              {/* STEP 1 CONTENT: Account Type Selector */}
              {step === 1 && (
                <View style={styles.step1Container}>
                  <View style={styles.carouselContainer}>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.carouselScroll}
                      bounces={false}
                    >
                      {/* Transporter Card */}
                      <TouchableOpacity
                        style={[
                          styles.accountCard,
                          selectedType === 'transporter'
                            ? styles.cardSelected
                            : styles.cardUnselected,
                        ]}
                        onPress={() => setSelectedType('transporter')}
                        activeOpacity={0.9}
                      >
                        <View style={styles.cardHeader}>
                          <View
                            style={[
                              styles.iconCircle,
                              selectedType === 'transporter'
                                ? styles.iconCircleSelected
                                : styles.iconCircleUnselected,
                            ]}
                          >
                            <TruckIcon
                              width={ms(18)}
                              height={mvs(18)}
                              color={selectedType === 'transporter' ? '#CA1C24' : '#D7A1A4'}
                            />
                          </View>
                          {selectedType === 'transporter' && (
                            <CheckCircleIcon width={ms(16)} height={mvs(16)} color="#CA1C24" />
                          )}
                        </View>

                        <View>
                          <Text
                            style={[
                              styles.cardTitle,
                              selectedType === 'transporter'
                                ? styles.cardTitleSelected
                                : styles.cardTitleUnselected,
                            ]}
                          >
                            Transporter
                          </Text>
                          <Text
                            style={[
                              styles.cardDescription,
                              selectedType === 'transporter'
                                ? styles.cardDescSelected
                                : styles.cardDescUnselected,
                            ]}
                          >
                            The entity (manufacturer, retailer, or business) that owns the cargo and
                            needs it moved from point A to point B.
                          </Text>
                        </View>
                      </TouchableOpacity>

                      {/* Shipper Card */}
                      <TouchableOpacity
                        style={[
                          styles.accountCard,
                          selectedType === 'shipper' ? styles.cardSelected : styles.cardUnselected,
                        ]}
                        onPress={() => setSelectedType('shipper')}
                        activeOpacity={0.9}
                      >
                        <View style={styles.cardHeader}>
                          <View
                            style={[
                              styles.iconCircle,
                              selectedType === 'shipper'
                                ? styles.iconCircleSelected
                                : styles.iconCircleUnselected,
                            ]}
                          >
                            <ShipperIcon
                              width={ms(18)}
                              height={mvs(18)}
                              color={selectedType === 'shipper' ? '#CA1C24' : '#D7A1A4'}
                            />
                          </View>
                          {selectedType === 'shipper' && (
                            <CheckCircleIcon width={ms(16)} height={mvs(16)} color="#CA1C24" />
                          )}
                        </View>

                        <View>
                          <Text
                            style={[
                              styles.cardTitle,
                              selectedType === 'shipper'
                                ? styles.cardTitleSelected
                                : styles.cardTitleUnselected,
                            ]}
                          >
                            Shipper
                          </Text>
                          <Text
                            style={[
                              styles.cardDescription,
                              selectedType === 'shipper'
                                ? styles.cardDescSelected
                                : styles.cardDescUnselected,
                            ]}
                          >
                            The logistics provider, as the operator that physically runs the
                            transportation using trucks, trains, or planes.
                          </Text>
                        </View>
                      </TouchableOpacity>
                    </ScrollView>
                  </View>
                </View>
              )}

              {/* STEP 2 CONTENT: Personal & Organisation Details Form */}
              {step === 2 && (
                <View style={styles.formContainer}>
                  {/* First Name & Last Name Row */}
                  <View style={styles.rowTwoInputs}>
                    <View style={styles.flexHalf}>
                      <View
                        style={[
                          styles.inputBox,
                          firstNameTouched && !firstName.trim() ? styles.inputBoxError : null,
                        ]}
                      >
                        <TextInput
                          style={styles.textInput}
                          value={firstName}
                          onChangeText={setFirstName}
                          placeholder="First name"
                          placeholderTextColor="#B8B8B8"
                          onBlur={() => setFirstNameTouched(true)}
                        />
                      </View>
                    </View>

                    <View style={styles.flexHalf}>
                      <View
                        style={[
                          styles.inputBox,
                          lastNameTouched && !lastName.trim() ? styles.inputBoxError : null,
                        ]}
                      >
                        <TextInput
                          style={styles.textInput}
                          value={lastName}
                          onChangeText={setLastName}
                          placeholder="Last name"
                          placeholderTextColor="#B8B8B8"
                          onBlur={() => setLastNameTouched(true)}
                        />
                      </View>
                    </View>
                  </View>

                  {/* Email Field with Validation */}
                  <View>
                    <View
                      style={[
                        styles.inputBox,
                        isEmailError ? styles.inputBoxError : null,
                      ]}
                    >
                      <TextInput
                        style={[styles.textInput, styles.flexOneInput]}
                        value={email}
                        onChangeText={(txt) => {
                          setEmail(txt);
                          setEmailTouched(true);
                        }}
                        placeholder="Email"
                        placeholderTextColor="#B8B8B8"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        onBlur={() => setEmailTouched(true)}
                      />
                      {isEmailError && (
                        <TouchableOpacity
                          style={styles.rightIconWrapper}
                          onPress={() => setEmail('')}
                          activeOpacity={0.7}
                        >
                          <RedCrossIcon width={ms(14)} height={mvs(14)} color="#CA1C24" />
                        </TouchableOpacity>
                      )}
                    </View>
                    {isEmailError && (
                      <Text style={styles.fieldErrorText}>Please enter a valid email address</Text>
                    )}
                  </View>

                  {/* Phone Field */}
                  <View>
                    <View
                      style={[
                        styles.inputBox,
                        isPhoneValid ? styles.inputBoxSuccess : isPhoneError ? styles.inputBoxError : null,
                      ]}
                    >
                      <TextInput
                        style={[styles.textInput, styles.flexOneInput]}
                        value={phone}
                        onChangeText={(txt) => {
                          setPhone(txt);
                          setPhoneTouched(true);
                        }}
                        placeholder="Phone number"
                        placeholderTextColor="#B8B8B8"
                        keyboardType="phone-pad"
                        maxLength={10}
                        onBlur={() => setPhoneTouched(true)}
                      />
                      {isPhoneValid && (
                        <View style={styles.rightIconWrapper}>
                          <GreenCheckIcon width={ms(14)} height={mvs(14)} color="#2E7D32" />
                        </View>
                      )}
                      {isPhoneError && (
                        <View style={styles.rightIconWrapper}>
                          <RedCrossIcon width={ms(14)} height={mvs(14)} color="#CA1C24" />
                        </View>
                      )}
                    </View>
                    {isPhoneError && (
                      <Text style={styles.fieldErrorText}>Please enter a valid 10-digit phone number</Text>
                    )}
                  </View>

                  {/* Company Name */}
                  <View>
                    <View style={styles.inputBox}>
                      <TextInput
                        style={styles.textInput}
                        value={companyName}
                        onChangeText={setCompanyName}
                        placeholder="Company Name"
                        placeholderTextColor="#B8B8B8"
                      />
                    </View>
                  </View>

                  {/* PAN Card Number Field */}
                  <View>
                    <View
                      style={[
                        styles.inputBox,
                        isPanValid ? styles.inputBoxSuccess : isPanError ? styles.inputBoxError : null,
                      ]}
                    >
                      <TextInput
                        style={[styles.textInput, styles.flexOneInput]}
                        value={panNumber}
                        onChangeText={(txt) => {
                          setPanNumber(txt.toUpperCase());
                          setPanTouched(true);
                        }}
                        placeholder="PAN Card Number"
                        placeholderTextColor="#B8B8B8"
                        autoCapitalize="characters"
                        maxLength={10}
                        onBlur={() => setPanTouched(true)}
                      />
                      {isPanValid && (
                        <View style={styles.rightIconWrapper}>
                          <GreenCheckIcon width={ms(14)} height={mvs(14)} color="#2E7D32" />
                        </View>
                      )}
                      {isPanError && (
                        <View style={styles.rightIconWrapper}>
                          <RedCrossIcon width={ms(14)} height={mvs(14)} color="#CA1C24" />
                        </View>
                      )}
                    </View>
                    {isPanError && (
                      <Text style={styles.fieldErrorText}>
                        Please enter a valid 10-character PAN number (e.g. ABCDE1234F)
                      </Text>
                    )}
                  </View>
                </View>
              )}

              {/* STEP 3 CONTENT: OTP Verification Screen */}
              {step === 3 && (
                <View style={styles.formContainer}>
                  {/* Info Banner showing verified mobile/email */}
                  <View style={styles.otpInfoBanner}>
                    <Text style={styles.otpInfoTitle}>Verification Code Sent</Text>
                    <Text style={styles.otpInfoText}>
                      We have sent a 4-digit code to{' '}
                      <Text style={styles.otpInfoHighlight}>{phone}</Text> ({email})
                    </Text>
                  </View>

                  {/* OTP Input Field */}
                  <View>
                    <View
                      style={[
                        styles.inputBox,
                        otpTouched && !otpInput.trim() ? styles.inputBoxError : null,
                      ]}
                    >
                      <TextInput
                        style={[styles.textInput, styles.flexOneInput, styles.otpTextInput]}
                        value={otpInput}
                        onChangeText={setOtpInput}
                        placeholder="Enter 4-digit OTP"
                        placeholderTextColor="#B8B8B8"
                        keyboardType="number-pad"
                        maxLength={6}
                        autoFocus
                        onBlur={() => setOtpTouched(true)}
                      />
                      <TouchableOpacity
                        onPress={handleResendOtp}
                        disabled={sendOtpMutation.isPending}
                        activeOpacity={0.7}
                        style={styles.resendButton}
                      >
                        {sendOtpMutation.isPending ? (
                          <ActivityIndicator size="small" color="#CA1C24" />
                        ) : (
                          <Text style={styles.resendText}>
                            {resendStatus ? resendStatus : 'Resend?'}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>
                    {otpTouched && !otpInput.trim() && (
                      <Text style={styles.fieldErrorText}>Please enter the OTP code</Text>
                    )}
                  </View>
                </View>
              )}

              {/* Bottom Controls Section */}
              <View style={styles.bottomSection}>
                {/* GoDriver App Section (Visible in Step 1) */}
                {step === 1 && (
                  <View style={styles.goDriverContainer}>
                    <Text style={styles.goDriverLabel}>For Truck drivers please download</Text>
                    <SvgImage source={Svgs.goDriver} width={ms(130)} height={mvs(24)} />
                  </View>
                )}

                {/* Pagination & Navigation Row */}
                <View style={styles.bottomRow}>
                  {/* Pagination Dots */}
                  <View style={styles.paginationContainer}>
                    {/* Dot 1 */}
                    <TouchableOpacity
                      onPress={() => setStep(1)}
                      disabled={step === 1 || isSubmitting}
                      activeOpacity={0.7}
                    >
                      <View style={step === 1 ? styles.dotActive : styles.dotInactive} />
                    </TouchableOpacity>

                    {/* Dot 2 */}
                    <TouchableOpacity
                      onPress={() => {
                        if (step === 1) handleStep1Next();
                        else if (step === 3) setStep(2);
                      }}
                      disabled={step === 2 || isSubmitting}
                      activeOpacity={0.7}
                    >
                      <View style={step === 2 ? styles.dotActive : styles.dotInactive} />
                    </TouchableOpacity>

                    {/* Dot 3 */}
                    <TouchableOpacity
                      disabled={step === 3 || isSubmitting}
                      activeOpacity={0.7}
                    >
                      <View style={step === 3 ? styles.dotActive : styles.dotInactive} />
                    </TouchableOpacity>
                  </View>

                  {/* Step Buttons */}
                  {step === 1 && (
                    <TouchableOpacity
                      style={styles.nextButton}
                      onPress={handleStep1Next}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.nextButtonText}>Next</Text>
                      <View style={styles.nextArrowBadge}>
                        <SvgImage
                          source={Svgs.rightArrow}
                          width={ms(14)}
                          height={mvs(14)}
                          color="#FFFFFF"
                        />
                      </View>
                    </TouchableOpacity>
                  )}

                  {step === 2 && (
                    <TouchableOpacity
                      style={[styles.nextButton, sendOtpMutation.isPending && styles.buttonDisabled]}
                      onPress={handleStep2SendOtp}
                      disabled={sendOtpMutation.isPending}
                      activeOpacity={0.85}
                    >
                      {sendOtpMutation.isPending ? (
                        <ActivityIndicator color="#CA1C24" size="small" style={styles.buttonLoader} />
                      ) : (
                        <>
                          <Text style={styles.nextButtonText}>Send OTP</Text>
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
                  )}

                  {step === 3 && (
                    <TouchableOpacity
                      style={[styles.nextButton, isSubmitting && styles.buttonDisabled]}
                      onPress={handleStep3Signup}
                      disabled={isSubmitting}
                      activeOpacity={0.85}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator color="#CA1C24" size="small" style={styles.buttonLoader} />
                      ) : (
                        <>
                          <Text style={styles.nextButtonText}>Next</Text>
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
                  )}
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
        title="Action Failed"
        errorMessage={errorMessage}
      />
    </SafeAreaView>
  );
};

export default SignUpScreen;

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
    paddingBottom: mvs(16),
  },

  /* Top Navigation & Title Section */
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

  /* Step 1 Styles */
  step1Container: {
    flex: 1,
    justifyContent: 'center',
  },
  carouselContainer: {
    height: mvs(140),
  },
  carouselScroll: {
    paddingLeft: ms(24),
    paddingRight: ms(10),
    gap: ms(14),
  },
  accountCard: {
    width: ms(190),
    height: mvs(130),
    borderRadius: ms(18),
    padding: ms(12),
    justifyContent: 'space-between',
  },
  cardSelected: {
    backgroundColor: '#FFF2F3',
    borderWidth: 1.8,
    borderColor: '#CA1C24',
  },
  cardUnselected: {
    backgroundColor: '#F9F9F9',
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconCircle: {
    width: ms(34),
    height: ms(34),
    borderRadius: ms(17),
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircleSelected: {
    backgroundColor: '#FDE4E5',
  },
  iconCircleUnselected: {
    backgroundColor: '#FDEEEF',
  },
  cardTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    marginBottom: mvs(3),
  },
  cardTitleSelected: {
    color: '#202020',
  },
  cardTitleUnselected: {
    color: '#A0A0A0',
  },
  cardDescription: {
    fontFamily: FontFamily.regular,
    fontSize: rf(8.5),
    lineHeight: mvs(11),
  },
  cardDescSelected: {
    color: '#5F6365',
  },
  cardDescUnselected: {
    color: '#A8A8A8',
  },

  /* Form Styles */
  formContainer: {
    paddingHorizontal: ms(24),
    gap: mvs(12),
    marginVertical: mvs(10),
  },
  rowTwoInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
  },
  flexHalf: {
    flex: 1,
  },
  inputBox: {
    height: mvs(42),
    backgroundColor: '#FFF2F3',
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: 'rgba(254, 218, 220, 0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(14),
  },
  inputBoxError: {
    backgroundColor: '#FFF2F3',
    borderColor: '#CA1C24',
    borderWidth: 1.5,
  },
  inputBoxSuccess: {
    backgroundColor: '#F4FAF5',
    borderColor: '#2E7D32',
    borderWidth: 1.5,
  },
  textInput: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#2C3137',
    paddingVertical: 0,
    height: '100%',
    width: '100%',
  },
  otpTextInput: {
    fontSize: rf(15),
    letterSpacing: 2,
  },
  flexOneInput: {
    flex: 1,
  },
  rightIconWrapper: {
    paddingLeft: ms(6),
    justifyContent: 'center',
    alignItems: 'center',
  },
  resendButton: {
    paddingLeft: ms(4),
  },
  resendText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#CA1C24',
  },
  fieldErrorText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10),
    color: '#CA1C24',
    marginTop: mvs(2),
    marginLeft: ms(4),
  },

  /* OTP Banner Styles */
  otpInfoBanner: {
    backgroundColor: '#FFF2F3',
    borderRadius: ms(12),
    padding: ms(14),
    borderWidth: 1,
    borderColor: 'rgba(254, 218, 220, 0.8)',
    marginBottom: mvs(4),
  },
  otpInfoTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#CA1C24',
    marginBottom: mvs(4),
  },
  otpInfoText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#5F6365',
    lineHeight: mvs(17),
  },
  otpInfoHighlight: {
    fontFamily: FontFamily.bold,
    color: '#202020',
  },

  /* Bottom Controls Section */
  bottomSection: {
    paddingHorizontal: ms(24),
    paddingBottom: mvs(10),
  },
  goDriverContainer: {
    marginBottom: mvs(28),
  },
  goDriverLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    color: '#888999',
    marginBottom: mvs(6),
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
    paddingVertical: mvs(6),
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

  /* Next & Action Buttons */
  nextButton: {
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
  nextButtonText: {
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
