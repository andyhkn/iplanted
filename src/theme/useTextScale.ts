import { useWindowDimensions } from 'react-native';

/** Readable breakpoints for Dynamic Type layout changes. */
export const LARGE_TEXT_SCALE = 1.35;
export const ACCESSIBILITY_TEXT_SCALE = 1.6;
export const XXL_TEXT_SCALE = 2.0;

export interface TextScale {
  /** The iOS Dynamic Type multiplier. 1 at default text size. */
  fontScale: number;
  isLargeText: boolean;
  isAccessibilityText: boolean;
  isXXLText: boolean;
}

/**
 * Dynamic Type breakpoints. Every flag is false at default text size, so a
 * layout that checks them behaves exactly as before.
 */
export function useTextScale(): TextScale {
  const { fontScale } = useWindowDimensions();
  return {
    fontScale,
    isLargeText: fontScale >= LARGE_TEXT_SCALE,
    isAccessibilityText: fontScale >= ACCESSIBILITY_TEXT_SCALE,
    isXXLText: fontScale >= XXL_TEXT_SCALE,
  };
}
