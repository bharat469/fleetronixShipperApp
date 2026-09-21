import { FontFamily, Fonts } from './fonts';

export const Colors = {
  /**
   * Primary Brand Palette
   * Main Brand Red: #CA1C24
   */
  primary: {
    50: '#FEF6F6',
    100: '#FCE8E8',
    200: '#F9D2D2',
    300: '#F6BCBC',
    400: '#F3A5A5',
    500: '#F08F94',
    600: '#EA7B7E',
    700: '#E74B53',
    800: '#CA1C24',
    900: '#9A181C',
    950: '#5A0C10',
    960: '#43090C',
    970: '#2D0608',
    980: '#160304',
    main: '#CA1C24',
    brand: '#CA1C24',
  },

  /**
   * Secondary Palette
   * Includes pastel accents, mint, orange, purple, dark-tone-60, and grey
   */
  secondary: {
    pastelOrange100: '#FF9B16',
    pastelOrange16: '#FDF4EB',
    pastelOrangeLight: '#FEEDE3',
    pastelMint120: '#DBF3DC',
    pastelMint100: '#E5FAE6',
    pastelPurple120: '#BABBE0',
    pastelPurple100: '#DADAFB',
    darkTone60: '#888999',
    grey: '#5F6365',
  },

  /**
   * Blacks & Dark Tones Palette
   * Includes dark-tone-100 base black and grey/slate scale swatches
   */
  black: {
    darkTone100: '#0B0D11',
    50: '#EEF0F2',
    100: '#CED2D7',
    200: '#ADB4BC',
    300: '#8C96A1',
    400: '#6C7883',
    500: '#505861',
    600: '#32383E',
    700: '#141518',
    extra: '#A2A1AB',
    pure: '#0B0D11',
  },

  /**
   * Grey & Neutral Accents
   */
  grey: {
    darkTone60: '#888999',
    main: '#5F6365',
    light: '#EEF0F2',
    medium: '#ADB4BC',
    dark: '#32383E',
  },

  /**
   * Typography & Font Family Reference (Apercu Pro)
   */
  fontFamily: FontFamily,
  fonts: Fonts,

  /**
   * Semantic Aliases (direct mappings to palette hex values)
   */
  background: {
    primary: '#FEF6F6',
    secondary: '#EEF0F2',
    card: '#EEF0F2',
    brand: '#CA1C24',
    dark: '#0B0D11',
  },

  text: {
    primary: '#0B0D11',
    secondary: '#5F6365',
    muted: '#888999',
    brand: '#CA1C24',
    inverse: '#FEF6F6',
  },

  border: {
    primary: '#CED2D7',
    secondary: '#ADB4BC',
    brand: '#CA1C24',
    dark: '#505861',
  },

  /**
   * White & Transparent Overlays
   */
  white: '#FFFFFF',

  overlay: {
    white35: 'rgba(255, 255, 255, 0.35)',
    white45: 'rgba(255, 255, 255, 0.45)',
    white65: 'rgba(255, 255, 255, 0.65)',
    white80: 'rgba(255, 255, 255, 0.8)',
    wave: 'rgba(234, 123, 126, 0.35)',
    dotBorder: 'rgba(234, 123, 126, 0.3)',
  },

  /**
   * Status Colors
   */
  status: {
    success: '#DBF3DC',
    successLight: '#E5FAE6',
    warning: '#FF9B16',
    warningLight: '#FDF4EB',
    info: '#BABBE0',
    infoLight: '#DADAFB',
    error: '#CA1C24',
    errorLight: '#FCE8E8',
  },
} as const;

export { FontFamily, Fonts };
export type ColorTheme = typeof Colors;
export type PrimaryColorKey = keyof typeof Colors.primary;
export type SecondaryColorKey = keyof typeof Colors.secondary;
export type BlackColorKey = keyof typeof Colors.black;

export default Colors;

