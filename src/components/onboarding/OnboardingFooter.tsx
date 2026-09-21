import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, FontFamily, ms, mvs, rf, Radius, SvgImage, Svgs } from '../../helpers';
import { OnboardingPagination } from './OnboardingPagination';

interface OnboardingFooterProps {
  total: number;
  currentIndex: number;
  onNext: () => void;
  onSelectIndex: (index: number) => void;
}

export const OnboardingFooter: React.FC<OnboardingFooterProps> = ({
  total,
  currentIndex,
  onNext,
  onSelectIndex,
}) => {
  const isLastSlide = currentIndex === total - 1;
  const isSecondSlide = currentIndex === 1;
  const showTextPill = isSecondSlide || isLastSlide;

  return (
    <View style={styles.container}>
      {/* Pagination Dots */}
      <OnboardingPagination
        total={total}
        currentIndex={currentIndex}
        onSelectIndex={onSelectIndex}
      />

      {/* Action Button */}
      {showTextPill ? (
        <TouchableOpacity
          style={styles.pillButton}
          onPress={onNext}
          activeOpacity={0.85}
        >
          <Text style={styles.nextText}>
            {isLastSlide ? 'Get Started' : 'Next'}
          </Text>

          <View style={styles.arrowCircle}>
            <SvgImage source={Svgs.rightArrow} width={ms(20)} height={mvs(20)} />
          </View>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={styles.squareRedButton}
          onPress={onNext}
          activeOpacity={0.85}
        >
          <SvgImage source={Svgs.rightArrow} width={ms(20)} height={mvs(20)} />
        </TouchableOpacity>
      )}
    </View>
  );
};

export default OnboardingFooter;

const styles = StyleSheet.create({
  container: {
    height: mvs(70),
    paddingHorizontal: ms(28),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: mvs(20),
    zIndex: 10,
  },
  squareRedButton: {
    width: ms(38),
    height: mvs(38),
    borderRadius: Radius.sm,
    backgroundColor: Colors.primary.main, // #CA1C24
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary.main,
    shadowOffset: { width: 0, height: mvs(2) },
    shadowOpacity: 0.25,
    shadowRadius: ms(4),
    elevation: 3,
  },
  squareArrowText: {
    color: Colors.white,
    fontSize: rf(29),
    fontFamily: FontFamily.bold,
    marginTop: mvs(-2),
  },
  pillButton: {
    flexDirection: 'row',
    alignItems: 'center', 
    backgroundColor: Colors.white,
    paddingLeft: ms(16),
    paddingRight: ms(6),
    paddingVertical: mvs(6),
    borderRadius: Radius.xl,
    shadowColor: Colors.primary.main,
    shadowOffset: { width: 0, height: mvs(2) },
    shadowOpacity: 0.15,
    shadowRadius: ms(6),
    elevation: 3,
    gap: ms(8),
  },
  nextText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: Colors.primary.main,
  },
  arrowCircle: {
    width: ms(36),
    height: mvs(36),
    borderRadius: ms(18),
    backgroundColor: Colors.primary.main,
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowText: {
    color: Colors.white,
    fontSize: rf(18),
    fontFamily: FontFamily.bold,
    marginTop: mvs(-2),
  },
});
