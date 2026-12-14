import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import {
  FontFamily,
  SvgImage,
  Svgs,

  ms,
  mvs,
  rf,
  Radius,
} from '../../helpers';
import { BeforeAuthNavigationProp, BeforeAuthParamList } from '../../navigation/types';

type RegistrationSuccessRouteProp = RouteProp<BeforeAuthParamList, 'RegistrationSuccess'>;

export const RegistrationSuccessScreen: React.FC = () => {
  const navigation = useNavigation<BeforeAuthNavigationProp>();
  const route = useRoute<RegistrationSuccessRouteProp>();

  const accountType = route.params?.accountType || 'Transporter';

  const handleLogin = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  return (
    <SafeAreaView style={styles.outerContainer} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.whiteCard}>
        {/* Top-Right Decorative Background Shape */}
        <View style={styles.topRightDecorativeShape} pointerEvents="none" />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.cardContent}>
            {/* Top Section: Fleetronix Logo */}
            <View style={styles.topSection}>
              <View style={styles.logoWrapper}>
                <SvgImage
                  source={accountType === 'shipper' ? Svgs.logoShipper : Svgs.logoTransporter}
                  width={ms(135)}
                  height={mvs(34)}
                />
              </View>
            </View>

            {/* Middle Success Content Section */}
            <View style={styles.centerSection}>
              {/* Scalloped Badge with Tick Icon */}
              <View style={styles.tickWrapper}>
                <SvgImage source={Svgs.tick} width={ms(90)} height={mvs(90)} />
              </View>

              {/* Success Title */}
              <Text style={styles.titleText}>
                {accountType} Account created successfully!
              </Text>

              {/* Subtitle Message */}
              <Text style={styles.subtitleText}>
                Welcome aboard! Start your success journey with Fleetronix
              </Text>

              {/* Success Transport & Containers Illustration */}
              <View style={styles.imageContainer}>
                <Image
                  source={require('../../assets/images/onboarding/Success.png')}
                  style={styles.successImage}
                  resizeMode="contain"
                />
              </View>
            </View>

            {/* Bottom Right Login Navigation Pill Button */}
            <View style={styles.bottomSection}>
              <TouchableOpacity
                style={styles.loginPillButton}
                onPress={handleLogin}
                activeOpacity={0.85}
              >
                <Text style={styles.loginBtnText}>Login</Text>
                <View style={styles.arrowBadge}>
                  <SvgImage
                    source={Svgs.rightArrow}
                    width={ms(16)}
                    height={mvs(16)}
                    color="#FFFFFF"
                  />
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

export default RegistrationSuccessScreen;

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    flexGrow: 1,
  },
  whiteCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    marginHorizontal: ms(14),
    marginVertical: mvs(10),
    overflow: 'hidden',
    position: 'relative',
    minHeight: mvs(680),
  },

  /* Decorative Background Shape */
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

  cardContent: {
    flex: 1,
    justifyContent: 'space-between',
    zIndex: 1,
    paddingBottom: mvs(20),
  },

  /* Top Logo Header */
  topSection: {
    paddingTop: mvs(14),
  },
  logoWrapper: {
    alignSelf: 'flex-start',
    paddingHorizontal: ms(24),
    marginTop: mvs(8),
  },

  /* Center Success Content */
  centerSection: {
    alignItems: 'center',
    paddingHorizontal: ms(24),
    marginTop: mvs(20),
  },
  tickWrapper: {
    marginBottom: mvs(16),
    justifyContent: 'center',
    alignItems: 'center',
    padding: ms(4),
  },
  titleText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(18),
    color: '#D91F2A',
    textAlign: 'center',
    marginBottom: mvs(8),
    paddingHorizontal: ms(10),
  },
  subtitleText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#4A5568',
    textAlign: 'center',
    lineHeight: mvs(20),
    paddingHorizontal: ms(20),
    marginBottom: mvs(20),
  },
  imageContainer: {
    width: '100%',
    height: mvs(200),
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: mvs(4),
  },
  successImage: {
    width: '100%',
    height: '100%',
  },

  /* Bottom Right Navigation Pill */
  bottomSection: {
    alignItems: 'flex-end',
    paddingHorizontal: ms(24),
    marginTop: mvs(16),
  },
  loginPillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF2F3',
    paddingLeft: ms(24),
    paddingRight: ms(4),
    paddingVertical: mvs(4),
    borderRadius: Radius.xl,
    shadowColor: '#D91F2A',
    shadowOffset: { width: 0, height: mvs(2) },
    shadowOpacity: 0.12,
    shadowRadius: ms(4),
    elevation: 2,
    gap: ms(10),
  },
  loginBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#CA1C24',
  },
  arrowBadge: {
    width: mvs(32),
    height: mvs(32),
    borderRadius: ms(16),
    backgroundColor: '#CA1C24',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
