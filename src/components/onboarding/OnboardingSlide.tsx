import React from 'react';
import { View, Text, StyleSheet, Image, useWindowDimensions } from 'react-native';
import { Colors, FontFamily, ms, mvs, rf } from '../../helpers';

export interface OnboardingSlideData {
  id: string;
  eyebrow?: string;
  title: string;
  description: string;
  image: any;
  bgMap?: any;
  resizeMode?: 'cover' | 'contain' | 'stretch';
}

interface OnboardingSlideProps {
  item: OnboardingSlideData;
  slideWidth?: number;
}

export const OnboardingSlide: React.FC<OnboardingSlideProps> = ({ item, slideWidth }) => {
  const { width: windowWidth } = useWindowDimensions();
  const effectiveWidth = slideWidth || (windowWidth - ms(16));
  const imageResizeMode = item.resizeMode || (item.id === 'network' ? 'cover' : 'contain');

  return (
    <View style={[styles.slide, { width: effectiveWidth }]}>
      {/* Left-Middle Translucent White Shape (Slide 1) */}
      {item.bgMap ? <View style={styles.leftMiddleGlow} /> : null}

      {/* Text Container */}
      <View style={styles.textContainer}>
        {item.eyebrow ? <Text style={styles.eyebrowText}>{item.eyebrow}</Text> : null}
        <Text style={styles.titleText}>{item.title}</Text>
        <Text style={styles.descriptionText}>{item.description}</Text>
      </View>

      {/* Foreground Transport Illustration (End to End full width) */}
      <View style={styles.illustrationContainer}>
        <Image
          source={item.image}
          style={styles.illustrationImage}
          resizeMode={imageResizeMode}
        />
      </View>
    </View>
  );
};

export default OnboardingSlide;

const styles = StyleSheet.create({
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: mvs(12),
    paddingBottom: 0,
    position: 'relative',
    overflow: 'hidden',
  },
  bgMapFullImage: {
    position: 'absolute',
    left: ms(-30),
    right: ms(-30),
    bottom: mvs(-20),
    top: '32%',
    width: '115%',
    height: '75%',
    opacity: 0.95,
  },
  leftMiddleGlow: {
    position: 'absolute',
    left: ms(-40),
    top: '38%',
    width: ms(140),
    height: mvs(70),
    borderRadius: ms(35),
    backgroundColor: Colors.overlay.white45,
    zIndex: 1,
  },
  textContainer: {
    alignItems: 'center',
    maxWidth: ms(400),
    paddingHorizontal: ms(20),
    zIndex: 3,
    marginTop: mvs(8),
  },
  eyebrowText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(18),
    color: Colors.primary[950],
    textAlign: 'center',
    marginBottom: mvs(4),
  },
  titleText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(32),
    color: Colors.primary.main,
    textAlign: 'center',
    marginBottom: mvs(8),
    letterSpacing: 0.1,
  },
  descriptionText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(14),
    lineHeight: mvs(20),
    color: Colors.primary[900],
    textAlign: 'center',
    opacity: 0.88,
    paddingHorizontal: ms(12),
  },
  illustrationContainer: {
    width: '100%',
    flex: 1,
    marginTop: mvs(12),
    justifyContent: 'flex-end',
    alignItems: 'center',
    zIndex: 2,
    overflow: 'hidden',
  },
  illustrationImage: {
    width: '100%',
    height: '100%',
  },
});
