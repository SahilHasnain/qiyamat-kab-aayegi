import '@/global.css';

import { Platform } from 'react-native';

/**
 * Quiet, linen-and-ink palette inspired by the Darul Kutub (islamic-knowledge) reading app.
 */
export const Colors = {
  light: {
    text: '#28251E',
    background: '#FBF8F1',
    backgroundElement: '#FFFDF8',
    backgroundSelected: '#F2ECDF',
    backgroundMuted: '#F2ECDF',
    textSecondary: '#5F5A50',
    textTertiary: '#777266',
    border: '#E6DFD1',
    heroText: '#FBF8F1',
    heroMuted: '#D8D0C1',
  },
  dark: {
    text: '#F3EEE4',
    background: '#1C1A16',
    backgroundElement: '#25231E',
    backgroundSelected: '#302D26',
    backgroundMuted: '#2A2722',
    textSecondary: '#D0C9BA',
    textTertiary: '#A8A195',
    border: '#3A3731',
    heroText: '#FBF8F1',
    heroMuted: '#D8D0C1',
  },
} as const;

export const Palette = {
  accent: '#A87532',
  accentStrong: '#805522',
  accentSoft: '#E8D6B5',
  inkGreen: '#495748',
  paper: '#EEE5D5',
  line: '#E6DFD1',
  danger: '#A24A3F',
  white: '#FFFFFF',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'Georgia',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'Georgia',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "Arial, Helvetica, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "Arial, Helvetica, sans-serif",
    mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

export const MaxContentWidth = 920;
export const ReadingWidth = 790;
export const Spacing = { half: 4, one: 8, two: 16, three: 24, four: 32, five: 40, six: 48 } as const;
