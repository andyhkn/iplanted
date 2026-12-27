import type { TextStyle } from 'react-native';

/**
 * Sunlit Field Guide design tokens (Phase 3).
 *
 * Spacing uses a strict 8pt grid with a 4pt micro step.
 * Map placement overlays stay dark in both appearance modes so controls stay
 * crisp over busy satellite imagery; idle map chrome follows the active theme.
 */

export const spacing = {
  0: 0,
  4: 4,
  8: 8,
  12: 12,
  16: 16,
  24: 24,
  32: 32,
  48: 48,
} as const;

export const radii = {
  control: 10,
  input: 10,
  card: 16,
  dock: 24,
  pill: 999,
} as const;

/** Concentric radius helper for nested shapes inside a padded container. */
export function getInnerRadius(outer: number, padding: number): number {
  return Math.max(0, outer - padding);
}

/** Minimum accessible interactive target size (Apple HIG). */
export const MIN_TOUCH_TARGET = 44;

export const typography = {
  caption: { fontSize: 12, fontWeight: '600', lineHeight: 16 },
  footnote: { fontSize: 13, fontWeight: '400', lineHeight: 18 },
  footnoteStrong: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  subhead: { fontSize: 15, fontWeight: '400', lineHeight: 20 },
  subheadStrong: { fontSize: 15, fontWeight: '600', lineHeight: 20 },
  body: { fontSize: 17, fontWeight: '400', lineHeight: 22 },
  bodyStrong: { fontSize: 17, fontWeight: '600', lineHeight: 22 },
  headline: { fontSize: 17, fontWeight: '700', lineHeight: 22 },
  title2: { fontSize: 22, fontWeight: '700', lineHeight: 28, letterSpacing: -0.3 },
  largeTitle: { fontSize: 32, fontWeight: '700', lineHeight: 38, letterSpacing: -0.5 },
} as const satisfies Record<string, TextStyle>;

/** Fixed-width digits for dates, counts and GPS accuracy readouts. */
export const tabularNums: TextStyle = { fontVariant: ['tabular-nums'] };

export const PRESSED_OPACITY = 0.72;
export const PRESSED_SCALE = 0.99;

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceTrack: string;
  segActive: string;
  borderHairline: string;
  borderStrong: string;
  textHeading: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  /** High-contrast foreground rendered on top of `primary` fills. */
  onPrimary: string;
  primaryTint: string;
  earth: string;
  earthTint: string;
  destructive: string;
  warning: string;
  disabledBg: string;
  disabledText: string;
  /** Theme-aware frosted idle map dock & locate button. */
  idleDockBg: string;
  idleDockBorder: string;
  pinDefault: 'green';
  pinAdjusting: 'blue';
  pinCandidate: 'red';
}

/** Permanently dark translucent tokens for satellite-map placement overlays. */
export interface OverlayColors {
  surface: string;
  pill: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  primaryFill: string;
  onPrimaryFill: string;
  buttonMuted: string;
  shadow: string;
  /** Soft green halo behind a map pill icon, fixed in both modes. */
  accentTint: string;
}

export const lightColors: ThemeColors = {
  background: '#F6F4EE',
  surface: '#FFFFFF',
  surfaceElevated: '#EFECE3',
  surfaceTrack: '#E7E2D6',
  segActive: '#FFFFFF',
  borderHairline: '#DDD7C9',
  borderStrong: '#C5BDAB',
  textHeading: '#1C231D',
  textPrimary: '#1C231D',
  textSecondary: '#4A5248',
  textMuted: '#5F665D',
  primary: '#1E5631',
  onPrimary: '#FFFFFF',
  primaryTint: '#E4EFE6',
  earth: '#9A4D1C',
  earthTint: 'rgba(154, 77, 28, 0.14)',
  destructive: '#A62626',
  warning: '#8A5600',
  disabledBg: '#E7E2D6',
  disabledText: '#7C8279',
  idleDockBg: 'rgba(246, 244, 238, 0.90)',
  idleDockBorder: 'rgba(28, 35, 29, 0.12)',
  pinDefault: 'green',
  pinAdjusting: 'blue',
  pinCandidate: 'red',
};

export const darkColors: ThemeColors = {
  background: '#111511',
  surface: '#1A201B',
  surfaceElevated: '#242C25',
  surfaceTrack: '#242C25',
  segActive: '#333E34',
  borderHairline: 'rgba(244, 240, 230, 0.12)',
  borderStrong: 'rgba(244, 240, 230, 0.22)',
  textHeading: '#F2EFE7',
  textPrimary: '#F2EFE7',
  textSecondary: '#BCC2B8',
  textMuted: '#949C91',
  primary: '#6BCB82',
  onPrimary: '#111511',
  primaryTint: 'rgba(107, 203, 130, 0.16)',
  earth: '#E09662',
  earthTint: 'rgba(224, 150, 98, 0.16)',
  destructive: '#F07167',
  warning: '#E6B85C',
  disabledBg: '#242C25',
  disabledText: '#6F776D',
  idleDockBg: 'rgba(22, 27, 23, 0.90)',
  idleDockBorder: 'rgba(244, 240, 230, 0.14)',
  pinDefault: 'green',
  pinAdjusting: 'blue',
  pinCandidate: 'red',
};

/** Fixed botanical hues for the teardrop map pin sprites (assets/pins/). */
export const mapPinColors = {
  fruit: '#B24B24',
  nut: '#6E4B2A',
  berries: '#7A2E5C',
  other: '#1E5631',
  adjusting: '#1D5FCC',
  candidate: '#C9352B',
} as const;

export const overlayColors: OverlayColors = {
  surface: 'rgba(17, 21, 17, 0.88)',
  pill: 'rgba(17, 21, 17, 0.82)',
  border: 'rgba(244, 240, 230, 0.16)',
  text: '#F2EFE7',
  textMuted: 'rgba(242, 239, 231, 0.78)',
  accent: '#6BCB82',
  primaryFill: '#2A6F41',
  onPrimaryFill: '#FFFFFF',
  buttonMuted: 'rgba(244, 240, 230, 0.13)',
  shadow: '#000000',
  accentTint: 'rgba(107, 203, 130, 0.16)',
};
