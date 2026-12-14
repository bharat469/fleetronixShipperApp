import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, FontFamily, SvgImage, Svgs, ms, mvs, rf } from '../../helpers';
import RoleLogo from '../RoleLogo';

interface OnboardingHeaderProps {
  onSkip: () => void;
  showSkip?: boolean;
}

export const OnboardingHeader: React.FC<OnboardingHeaderProps> = ({ onSkip, showSkip = true }) => {
  return (
    <View style={styles.container}>
      {/* Decorative Wavy Background Blob in Top-Right */}
      <View style={styles.topRightWave} />

      {/* Fleetronix Logo */}
      <View style={styles.logoContainer}>
        <RoleLogo width={ms(135)} height={mvs(34)} />
      </View>

      {/* Skip Button */}
      {showSkip ? (
        <TouchableOpacity style={styles.skipButton} onPress={onSkip}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.skipPlaceholder} />
      )}
    </View>
  );
};

export default OnboardingHeader;

const styles = StyleSheet.create({
  container: {
    height: mvs(65),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
    position: 'relative',
    marginTop: mvs(8),
  },
  topRightWave: {
    position: 'absolute',
    top: mvs(-15),
    right: ms(-15),
    width: ms(140),
    height: mvs(110),
    borderBottomLeftRadius: ms(85),
    backgroundColor: Colors.overlay.wave,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoImage: {
    width: ms(120),
    height: mvs(36),
  },
  skipButton: {
    width: ms(62),
    height: mvs(34),
    borderRadius: ms(17),
    backgroundColor: Colors.overlay.white35,
    borderWidth: 1,
    borderColor: Colors.overlay.white65,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ms(6),
    shadowColor: Colors.black.pure,
    shadowOffset: {
      width: 0,
      height: mvs(8),
    },
    shadowOpacity: 0.46,
    shadowRadius: ms(11),
    right: ms(12),
    elevation: 17,
  },
  skipText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: Colors.white,
  },
  skipPlaceholder: {
    width: ms(62),
  },
});
