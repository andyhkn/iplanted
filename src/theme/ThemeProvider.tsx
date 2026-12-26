import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';

import {
  darkColors,
  lightColors,
  overlayColors,
  spacing,
  typography,
  type OverlayColors,
  type ThemeColors,
} from './tokens';

export type ColorScheme = 'light' | 'dark';

export interface Theme {
  colorScheme: ColorScheme;
  isDark: boolean;
  colors: ThemeColors;
  overlay: OverlayColors;
  spacing: typeof spacing;
  typography: typeof typography;
  /** Status bar style for a white (or dark) modal screen. */
  statusBarStyle: 'dark' | 'light';
}

export function statusBarStyleForModal(
  scheme: ColorScheme,
): 'dark' | 'light' {
  return scheme === 'dark' ? 'light' : 'dark';
}

function buildTheme(scheme: ColorScheme): Theme {
  return {
    colorScheme: scheme,
    isDark: scheme === 'dark',
    colors: scheme === 'dark' ? darkColors : lightColors,
    overlay: overlayColors,
    spacing,
    typography,
    statusBarStyle: statusBarStyleForModal(scheme),
  };
}

const ThemeContext = createContext<Theme>(buildTheme('light'));

export interface ThemeProviderProps {
  children: ReactNode;
  /** Phase 3 preview screen can force a scheme. */
  colorSchemeOverride?: ColorScheme;
}

export function ThemeProvider({
  children,
  colorSchemeOverride,
}: ThemeProviderProps) {
  const system = useColorScheme();
  const scheme: ColorScheme =
    colorSchemeOverride ?? (system === 'dark' ? 'dark' : 'light');
  const theme = useMemo(() => buildTheme(scheme), [scheme]);

  return (
    <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/** Build a StyleSheet from the theme, once per theme change. */
export function useThemedStyles<T>(
  factory: (theme: Theme) => T,
): T {
  const theme = useTheme();
  return useMemo(() => factory(theme), [factory, theme]);
}
