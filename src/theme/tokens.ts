import type { TextStyle } from 'react-native';

/**
 * Design tokens.
 *
 * Every value here is the exact value the app uses today. Phase 3 will snap
 * the spacing scale to an 8pt grid; Phase 2 must not move a single pixel at
 * default text size.
 */

/** Spacing scale. Phase 3 will tighten these to an 8pt grid. */
export const spacing = {
  2: 2,
  3: 3,
  4: 4,
  6: 6,
  8: 8,
  9: 9,
  10: 10,
  12: 12,
  14: 14,
  16: 16,
  18: 18,
  20: 20,
  22: 22,
  24: 24,
  28: 28,
  30: 30,
  32: 32,
  48: 48,
  110: 110,
} as const;

/** Corner radii currently in use. Not changed in Phase 2. */
export const radii = {
  8: 8,
  10: 10,
  12: 12,
  16: 16,
  18: 18,
  22: 22,
  23: 23,
} as const;

/** Concentric radius helper: an inner box inside an outer radius. */
export function getInnerRadius(outer: number, padding: number): number {
  return Math.max(0, outer - padding);
}

/** Smallest allowed size for a tappable control. */
export const MIN_TOUCH_TARGET = 44;

/** Current font sizes. */
export const fontSizes = {
  12: 12,
  13: 13,
  14: 14,
  15: 15,
  16: 16,
  17: 17,
  19: 19,
  20: 20,
  28: 28,
  30: 30,
} as const;

/** Current font weights. */
export const fontWeights = {
  regular: '400',
  semibold: '600',
  bold: '700',
} as const;

/** Current line heights. */
export const lineHeights = {
  18: 18,
  19: 19,
  23: 23,
  36: 36,
} as const;

/** Typography presets built from the sizes, weights and line heights above. */
export const typography = {
  caption: { fontSize: 12, fontWeight: '600' },
  footnote: { fontSize: 13 },
  footnoteStrong: { fontSize: 13, fontWeight: '600' },
  footnoteMuted: { fontSize: 13, lineHeight: 18 },
  footnoteBody: { fontSize: 13, lineHeight: 19 },
  small: { fontSize: 14 },
  smallStrong: { fontSize: 14, fontWeight: '600' },
  bodySmall: { fontSize: 15 },
  bodySmallStrong: { fontSize: 15, fontWeight: '600' },
  body: { fontSize: 16 },
  bodyStrong: { fontSize: 16, fontWeight: '600' },
  bodyLarge: { fontSize: 17 },
  title: { fontSize: 19, fontWeight: '700' },
  heading: { fontSize: 20, fontWeight: '700' },
  display: { fontSize: 28, fontWeight: '700' },
  displayLarge: { fontSize: 30, fontWeight: '700', lineHeight: 36 },
} as const satisfies Record<string, TextStyle>;

/** Numeric and date displays: fixed-width digits keep columns aligned. */
export const tabularNums: TextStyle = { fontVariant: ['tabular-nums'] };

/** Shared pressed feedback for every tappable control. */
export const PRESSED_OPACITY = 0.6;

/** Semantic colours for light surfaces. */
export interface ThemeColors {
  primary: string;
  primaryTint: string;
  destructive: string;
  warningText: string;
  textHeading: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  background: string;
  surfaceSubtle: string;
  surfaceMuted: string;
  borderDivider: string;
  borderInput: string;
  borderControl: string;
  pinDefault: 'green';
  pinAdjusting: 'blue';
  pinCandidate: 'red';
}

/**
 * Colours for overlays that float on the satellite map. These stay dark in
 * both appearance modes so white text keeps its contrast over the imagery.
 */
export interface OverlayColors {
  lightSurface: string;
  lightBorder: string;
  darkSurface: string;
  darkScrim: string;
  darkToast: string;
  darkBorder: string;
  darkButtonMuted: string;
  onDark: string;
  onDarkMuted: string;
  /** Intentional: #2e7d32 reads better against a dark scrim than #1b5e20. */
  primaryFill: string;
  /** Consolidated from #5ce079 and #4ade80. */
  accent: string;
  shadow: string;
}

export const lightColors: ThemeColors = {
  primary: '#1b5e20',
  primaryTint: '#e7f2e8',
  destructive: '#a11414',
  warningText: '#8a5300',
  textHeading: '#1b2b1c',
  textPrimary: '#111111',
  textSecondary: '#333333',
  textMuted: '#595959',
  background: '#ffffff',
  surfaceSubtle: '#f7f7f7',
  surfaceMuted: '#f2f2f2',
  borderDivider: '#d6d6d6',
  borderInput: '#9a9a9a',
  borderControl: '#b5b5b5',
  pinDefault: 'green',
  pinAdjusting: 'blue',
  pinCandidate: 'red',
};

/**
 * Typed placeholder for Phase 3. Inactive while app.json sets
 * "userInterfaceStyle": "light".
 */
export const darkColors: ThemeColors = {
  primary: '#5ce079',
  primaryTint: '#16301c',
  destructive: '#ff8a80',
  warningText: '#f0b357',
  textHeading: '#f2f6f2',
  textPrimary: '#e8ece8',
  textSecondary: '#c3c9c4',
  textMuted: '#9aa39c',
  background: '#0f1210',
  surfaceSubtle: '#171b18',
  surfaceMuted: '#1f2420',
  borderDivider: '#2a302b',
  borderInput: '#4a544c',
  borderControl: '#3a433c',
  pinDefault: 'green',
  pinAdjusting: 'blue',
  pinCandidate: 'red',
};

export const overlayColors: OverlayColors = {
  lightSurface: 'rgba(255, 255, 255, 0.94)',
  lightBorder: 'rgba(0, 0, 0, 0.25)',
  darkSurface: 'rgba(14, 18, 14, 0.88)',
  darkScrim: 'rgba(14, 18, 14, 0.55)',
  darkToast: 'rgba(0, 0, 0, 0.78)',
  darkBorder: 'rgba(255, 255, 255, 0.18)',
  darkButtonMuted: 'rgba(255, 255, 255, 0.12)',
  onDark: '#ffffff',
  onDarkMuted: 'rgba(255, 255, 255, 0.85)',
  primaryFill: '#2e7d32',
  accent: '#5ce079',
  shadow: '#000000',
};
