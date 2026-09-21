import { Dimensions, PixelRatio, useWindowDimensions } from 'react-native';

/**
 * Base design resolution (Standard iPhone X / 11 Pro / 12 Mini layout base)
 */
const BASE_WIDTH = 375;
const BASE_HEIGHT = 812;

// Initial screen dimensions
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const { width: DEVICE_WIDTH, height: DEVICE_HEIGHT } = Dimensions.get('screen');

/**
 * Width Percentage (wp)
 * Calculates responsive width from given percentage of window width.
 * Example: wp(50) returns 50% of the window width.
 */
export const wp = (percentage: number): number => {
  const { width } = Dimensions.get('window');
  return PixelRatio.roundToNearestPixel((width * percentage) / 100);
};

/**
 * Height Percentage (hp)
 * Calculates responsive height from given percentage of window height.
 * Example: hp(20) returns 20% of the window height.
 */
export const hp = (percentage: number): number => {
  const { height } = Dimensions.get('window');
  return PixelRatio.roundToNearestPixel((height * percentage) / 100);
};

/**
 * Scale Width (scale / w)
 * Scales size proportionally based on screen width relative to 375px base design width.
 */
export const scale = (size: number): number => {
  const { width } = Dimensions.get('window');
  return PixelRatio.roundToNearestPixel((width / BASE_WIDTH) * size);
};

/**
 * Scale Height (verticalScale / h)
 * Scales size proportionally based on screen height relative to 812px base design height.
 */
export const verticalScale = (size: number): number => {
  const { height } = Dimensions.get('window');
  return PixelRatio.roundToNearestPixel((height / BASE_HEIGHT) * size);
};

/**
 * Moderate Scale (ms)
 * Scales width size with a moderation factor (default 0.5) to prevent oversized elements on large devices.
 */
export const moderateScale = (size: number, factor: number = 0.5): number => {
  return PixelRatio.roundToNearestPixel(size + (scale(size) - size) * factor);
};

/**
 * Moderate Vertical Scale (mvs)
 * Scales height size with a moderation factor (default 0.5).
 */
export const moderateVerticalScale = (size: number, factor: number = 0.5): number => {
  return PixelRatio.roundToNearestPixel(size + (verticalScale(size) - size) * factor);
};

/**
 * Responsive Font Size (rf)
 * Scales font size based on screen width and pixel density.
 */
export const rf = (fontSize: number, standardScreenHeight: number = BASE_HEIGHT): number => {
  const { height, width } = Dimensions.get('window');
  const standardLength = width > height ? width : height;
  const offset = width > height ? 0 : height * 0.05;
  const deviceHeight = standardLength - offset;

  const heightPercent = (fontSize * deviceHeight) / standardScreenHeight;
  return PixelRatio.roundToNearestPixel(heightPercent);
};

// Aliases for short syntax
export const w = scale;
export const h = verticalScale;
export const ms = moderateScale;
export const mvs = moderateVerticalScale;

/**
 * Pre-calculated responsive spacing values (for margins & paddings)
 */
export const Spacing = {
  none: 0,
  xxs: moderateScale(2),
  xs: moderateScale(4),
  sm: moderateScale(8),
  md: moderateScale(12),
  lg: moderateScale(16),
  xl: moderateScale(24),
  xxl: moderateScale(32),
  xxxl: moderateScale(48),
} as const;

/**
 * Pre-calculated responsive border radius values
 */
export const Radius = {
  none: 0,
  xs: moderateScale(4),
  sm: moderateScale(8),
  md: moderateScale(12),
  lg: moderateScale(16),
  xl: moderateScale(24),
  full: 9999,
} as const;

/**
 * Static Device Specs & Thresholds
 */
export const DeviceInfo = {
  windowWidth: SCREEN_WIDTH,
  windowHeight: SCREEN_HEIGHT,
  screenWidth: DEVICE_WIDTH,
  screenHeight: DEVICE_HEIGHT,
  isSmallDevice: SCREEN_WIDTH < 360,
  isMediumDevice: SCREEN_WIDTH >= 360 && SCREEN_WIDTH < 414,
  isLargeDevice: SCREEN_WIDTH >= 414 && SCREEN_WIDTH < 768,
  isTablet: SCREEN_WIDTH >= 768,
};

/**
 * Hook for dynamic responsive measurements (re-evaluates on orientation changes / window resize)
 */
export const useResponsiveDimensions = () => {
  const { width, height } = useWindowDimensions();

  const isPortrait = height >= width;
  const isLandscape = width > height;

  const dynamicWp = (percentage: number) => PixelRatio.roundToNearestPixel((width * percentage) / 100);
  const dynamicHp = (percentage: number) => PixelRatio.roundToNearestPixel((height * percentage) / 100);

  const dynamicScale = (size: number) => PixelRatio.roundToNearestPixel((width / BASE_WIDTH) * size);
  const dynamicVerticalScale = (size: number) => PixelRatio.roundToNearestPixel((height / BASE_HEIGHT) * size);
  const dynamicModerateScale = (size: number, factor = 0.5) =>
    PixelRatio.roundToNearestPixel(size + (dynamicScale(size) - size) * factor);

  return {
    width,
    height,
    isPortrait,
    isLandscape,
    isSmallDevice: width < 360,
    isMediumDevice: width >= 360 && width < 414,
    isLargeDevice: width >= 414 && width < 768,
    isTablet: width >= 768,
    wp: dynamicWp,
    hp: dynamicHp,
    scale: dynamicScale,
    verticalScale: dynamicVerticalScale,
    moderateScale: dynamicModerateScale,
    ms: dynamicModerateScale,
  };
};

export const DimensionsHelper = {
  wp,
  hp,
  scale,
  verticalScale,
  moderateScale,
  moderateVerticalScale,
  rf,
  w,
  h,
  ms,
  mvs,
  Spacing,
  Radius,
  DeviceInfo,
};

export default DimensionsHelper;
