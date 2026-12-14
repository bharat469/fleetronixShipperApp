import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Colors, FontFamily, SvgImage, Svgs, ms, mvs, rf, Radius, EyeIcon, EyeOffIcon } from '../../helpers';
import { BeforeAuthNavigationProp } from '../../navigation/types';
import { useSignIn } from '../../hooks/auth/useSignIn';
import RoleLogo from '../../components/RoleLogo';

export const LoginScreen: React.FC = () => {
  const navigation = useNavigation<BeforeAuthNavigationProp>();
  const { mutate: signIn, isPending, error } = useSignIn();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isEmailFocused, setIsEmailFocused] = useState(true);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  const handleLogin = () => {
    if (!email.trim()) {
      Alert.alert('Validation Error', 'Please enter your email address.');
      return;
    }
    if (!password) {
      Alert.alert('Validation Error', 'Please enter your password.');
      return;
    }

    signIn({ email: email.trim(), password });
  };

  const handleCreateAccount = () => {
    navigation.navigate('SignUp');
  };

  return (
    <SafeAreaView style={styles.outerContainer} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flexOne}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          showsVerticalScrollIndicator={false}
          automaticallyAdjustKeyboardInsets={true}
        >
          <View style={styles.cardContainer}>
            {/* Top Section: Logo, Title, & Form */}
            <View style={styles.topFormSection}>
              {/* Fleetronix Logo */}
              <View style={styles.logoWrapper}>
                <RoleLogo width={ms(135)} height={mvs(34)} />
              </View>

              {/* Title */}
              <Text style={styles.title}>Login</Text>

              {/* Form Controls */}
              <View style={styles.formContainer}>
                {/* Email / Phone Input */}
                <View
                  style={[
                    styles.inputWrapper,
                    isEmailFocused ? styles.inputFocused : styles.inputUnfocused,
                  ]}
                >
                  <TextInput
                    style={styles.textInput}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Email or Phone"
                    placeholderTextColor="#9E9E9E"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    onFocus={() => setIsEmailFocused(true)}
                    onBlur={() => setIsEmailFocused(false)}
                  />
                </View>

                {/* Password Input */}
                <View
                  style={[
                    styles.inputWrapper,
                    styles.passwordInputWrapper,
                    isPasswordFocused ? styles.inputFocused : styles.inputUnfocused,
                  ]}
                >
                  <TextInput
                    style={[styles.textInput, styles.passwordTextInput]}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Password"
                    placeholderTextColor="#B8B8B8"
                    secureTextEntry={!isPasswordVisible}
                    autoCapitalize="none"
                    autoCorrect={false}
                    textContentType="password"
                    onFocus={() => setIsPasswordFocused(true)}
                    onBlur={() => setIsPasswordFocused(false)}
                  />
                  <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => setIsPasswordVisible((prev) => !prev)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={isPasswordVisible ? 'Hide password' : 'Show password'}
                    accessibilityHint="Toggles password visibility"
                    hitSlop={{ top: ms(10), bottom: ms(10), left: ms(10), right: ms(10) }}
                    testID="password-visibility-toggle"
                  >
                    {isPasswordVisible ? (
                      <EyeIcon width={ms(20)} height={mvs(20)} color={isPasswordFocused ? '#32383E' : '#9E9E9E'} />
                    ) : (
                      <EyeOffIcon width={ms(20)} height={mvs(20)} color={isPasswordFocused ? '#32383E' : '#9E9E9E'} />
                    )}
                  </TouchableOpacity>
                </View>

                {/* Normalized API Error Message Banner */}
                {error ? (
                  <View style={styles.errorBanner}>
                    <Text style={styles.errorText}>{error.message}</Text>
                  </View>
                ) : null}

                {/* Forgot Password Action */}
                <TouchableOpacity
                  style={styles.forgotPasswordButton}
                  activeOpacity={0.7}
                  onPress={() => {}}
                >
                  <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                </TouchableOpacity>

                {/* Sign In Button */}
                <TouchableOpacity
                  style={[styles.signInButton, isPending && styles.disabledButton]}
                  onPress={handleLogin}
                  disabled={isPending}
                  activeOpacity={0.85}
                >
                  {isPending ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.signInText}>Sign in</Text>
                  )}
                </TouchableOpacity>

                {/* Create Account CTA Row */}
                <TouchableOpacity
                  style={styles.createAccountRow}
                  onPress={handleCreateAccount}
                  activeOpacity={0.88}
                >
                  <View style={styles.createAccountPill}>
                    <Text style={styles.createAccountText}>Create an account</Text>
                  </View>
                  <View style={styles.arrowButtonBadge}>
                    <SvgImage source={Svgs.rightArrow} width={ms(18)} height={mvs(18)} color="#FFFFFF" />
                  </View>
                </TouchableOpacity>
              </View>
            </View>

            {/* Bottom Visual Section: Map, Decorative Outline, & Delivery Trucks */}
            <View style={styles.bottomVisualSection}>
              {/* World Map Background */}
     

           

              {/* Delivery Trucks Foreground */}
              <Image
                source={require('../../assets/images/onboarding/slide1.png')}
                style={styles.trucksImage}
                resizeMode="cover"
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default LoginScreen;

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
    justifyContent: 'center',
  },
  cardContainer: {
    flex: 1,
    backgroundColor: '#FFE3E5',
    borderRadius: Radius.lg,
    marginHorizontal: ms(8),
    marginVertical: mvs(8),
    overflow: 'hidden',
    justifyContent: 'space-between',
    paddingTop: mvs(36),
  },

  /* Top Section */
  topFormSection: {
    paddingHorizontal: ms(28),
  },
  logoWrapper: {
    alignSelf: 'flex-start',
    marginBottom: mvs(38),
    marginLeft: ms(2),
  },
  logoImage: {
    width: ms(135),
    height: mvs(34),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(24),
    color: Colors.primary.main,
    textAlign: 'center',
    marginBottom: mvs(24),
  },

  /* Form Controls */
  formContainer: {
    gap: mvs(14),
  },
  inputWrapper: {
    height: mvs(44),
    backgroundColor: '#FFFFFF',
    borderRadius: ms(14),
    justifyContent: 'center',
    paddingHorizontal: ms(16),
  },
  passwordInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: ms(12),
  },
  inputUnfocused: {
    borderWidth: 1,
    borderColor: 'rgba(215, 185, 188, 0.4)',
  },
  inputFocused: {
    borderWidth: 1.5,
    borderColor: '#32383E',
  },
  textInput: {
    fontFamily: FontFamily.medium,
    fontSize: rf(14),
    color: '#202020',
    paddingVertical: 0,
    height: '100%',
  },
  passwordTextInput: {
    flex: 1,
    paddingRight: ms(8),
  },
  eyeButton: {
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: ms(4),
  },
  errorBanner: {
    backgroundColor: '#FDE8E9',
    borderRadius: ms(10),
    paddingHorizontal: ms(14),
    paddingVertical: mvs(8),
    borderWidth: 1,
    borderColor: '#F5A9AC',
  },
  errorText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#CA1C24',
    textAlign: 'center',
  },
  forgotPasswordButton: {
    alignSelf: 'flex-start',
    marginTop: -mvs(4),
    marginBottom: mvs(4),
    paddingVertical: mvs(2),
  },
  forgotPasswordText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#C5A5A8',
  },
  signInButton: {
    height: mvs(42),
    backgroundColor: '#D91F2A',
    borderRadius: ms(12),
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#D91F2A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  disabledButton: {
    opacity: 0.65,
  },
  signInText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#FFFFFF',
  },

  /* Create Account CTA Row */
  createAccountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: mvs(42),
    marginTop: mvs(2),
  },
  createAccountPill: {
    flex: 1,
    height: mvs(42),
    backgroundColor: 'rgba(255, 245, 246, 0.85)',
    borderTopLeftRadius: ms(12),
    borderBottomLeftRadius: ms(12),
    borderWidth: 1,
    borderRightWidth: 0,
    borderColor: '#F8D7DA',
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: ms(20),
  },
  createAccountText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#3A3A3A',
  },
  arrowButtonBadge: {
    width: mvs(42),
    height: mvs(42),
    backgroundColor: '#D91F2A',
    borderRadius: ms(10),
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: -ms(2),
    shadowColor: '#D91F2A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },

  /* Bottom Visual Illustration Section */
  bottomVisualSection: {
    height: mvs(280),
    width: '100%',
    alignItems: 'center',
    overflow: 'hidden',
  },


  trucksImage: {
    width: '100%',
    height: '100%',
    zIndex: 3,
  },
});

