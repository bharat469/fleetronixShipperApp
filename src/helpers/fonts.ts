import { Platform } from 'react-native';

/**
 * Centralized Font Family & Typography Helper
 * Target Path: src/helpers/fonts.ts
 *
 * Font Family Reference: Apercu Pro
 */

export const FontFamily = {
  /** Base Font Family Name */
  primary: 'Apercu Pro',

  /** Specific Weight & Style Variants for React Native cross-platform support */
  regular: Platform.select({ ios: 'ApercuPro', android: 'ApercuPro', default: 'Apercu Pro' }),
  regularItalic: Platform.select({ ios: 'ApercuPro-Italic', android: 'ApercuPro-Italic', default: 'Apercu Pro' }),
  medium: Platform.select({ ios: 'ApercuPro-Medium', android: 'ApercuPro-Medium', default: 'Apercu Pro' }),
  mediumItalic: Platform.select({ ios: 'ApercuPro-MediumItalic', android: 'ApercuPro-MediumItalic', default: 'Apercu Pro' }),
  bold: Platform.select({ ios: 'ApercuPro-Bold', android: 'ApercuPro-Bold', default: 'Apercu Pro' }),
  boldItalic: Platform.select({ ios: 'ApercuPro-BoldItalic', android: 'ApercuPro-BoldItalic', default: 'Apercu Pro' }),
} as const;

export const Fonts = {
  family: FontFamily,
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    bold: '700' as const,
  },
  styles: {
    regular: {
      fontFamily: FontFamily.regular,
      fontWeight: '400' as const,
    },
    regularItalic: {
      fontFamily: FontFamily.regularItalic,
      fontWeight: '400' as const,
      fontStyle: 'italic' as const,
    },
    medium: {
      fontFamily: FontFamily.medium,
      fontWeight: '500' as const,
    },
    mediumItalic: {
      fontFamily: FontFamily.mediumItalic,
      fontWeight: '500' as const,
      fontStyle: 'italic' as const,
    },
    bold: {
      fontFamily: FontFamily.bold,
      fontWeight: '700' as const,
    },
    boldItalic: {
      fontFamily: FontFamily.boldItalic,
      fontWeight: '700' as const,
      fontStyle: 'italic' as const,
    },
  },
} as const;

export type FontFamilyType = typeof FontFamily;
export type FontsType = typeof Fonts;

export default Fonts;
