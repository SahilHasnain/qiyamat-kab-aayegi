import '@/global.css';

import { Platform } from 'react-native';

import { brand } from '@/lib/brand';

/**
 * Palette and typography tokens for the selected brand.
 */
export const Colors = {
  light: brand.palette.light,
  dark: brand.palette.dark,
} as const;

export const Palette = {
  accent: brand.palette.accent,
  accentStrong: brand.palette.accentStrong,
  accentSoft: brand.palette.accentSoft,
  inkGreen: brand.palette.inkGreen,
  paper: brand.palette.paper,
  line: brand.palette.line,
  danger: brand.palette.danger,
  white: brand.palette.white,
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'Georgia',
    urdu: 'NotoNastaliqUrdu_400Regular',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'Georgia',
    urdu: 'NotoNastaliqUrdu_400Regular',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "Arial, Helvetica, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    urdu: "'Noto Nastaliq Urdu', serif",
    rounded: "Arial, Helvetica, sans-serif",
    mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

export const MaxContentWidth = 920;
export const ReadingWidth = 790;
export const Spacing = { half: 4, one: 8, two: 16, three: 24, four: 32, five: 40, six: 48 } as const;
