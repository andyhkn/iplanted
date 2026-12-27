import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Appearance, useColorScheme } from 'react-native';

import {
  loadAppearancePreference,
  saveAppearancePreference,
  type AppearancePreference,
} from '../features/appearancePreference';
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

export type { AppearancePreference };

export interface Theme {
  colorScheme: ColorScheme;
  isDark: boolean;
  colors: ThemeColors;
  overlay: OverlayColors;
  spacing: typeof spacing;
  typography: typeof typography;
  /** The saved appearance choice: follow the phone, or force light / dark. */
  preference: AppearancePreference;
  /** Save a new appearance choice and apply it at once. */
  setPreference: (next: AppearancePreference) => void;
  /** Status bar style for a white (or dark) modal screen. */
  statusBarStyle: 'dark' | 'light';
}

export function statusBarStyleForModal(
  scheme: ColorScheme,
): 'dark' | 'light' {
  return scheme === 'dark' ? 'light' : 'dark';
}

function buildTheme(
  scheme: ColorScheme,
  preference: AppearancePreference,
  setPreference: (next: AppearancePreference) => void,
): Theme {
  return {
    colorScheme: scheme,
    isDark: scheme === 'dark',
    colors: scheme === 'dark' ? darkColors : lightColors,
    overlay: overlayColors,
    spacing,
    typography,
    preference,
    setPreference,
    statusBarStyle: statusBarStyleForModal(scheme),
  };
}

function noopSetPreference() {
  // The default context value is never shown before the provider mounts.
}

const ThemeContext = createContext<Theme>(
  buildTheme('light', 'system', noopSetPreference),
);

export interface ThemeProviderProps {
  children: ReactNode;
  /** The design preview screen can force a scheme without saving it. */
  colorSchemeOverride?: ColorScheme;
}

export function ThemeProvider({
  children,
  colorSchemeOverride,
}: ThemeProviderProps) {
  const system = useColorScheme();
  const [preference, setPreferenceState] =
    useState<AppearancePreference>('system');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void loadAppearancePreference().then((saved) => {
      if (!active) {
        return;
      }
      setPreferenceState(saved);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const setPreference = useCallback((next: AppearancePreference) => {
    setPreferenceState(next);
    void saveAppearancePreference(next);
  }, []);

  const systemScheme: ColorScheme = system === 'dark' ? 'dark' : 'light';
  const scheme: ColorScheme =
    colorSchemeOverride ??
    (preference === 'system' ? systemScheme : preference);

  // Keep native UI (alerts, keyboards) in step with the saved choice. Skipped
  // while a preview forces its own scheme, so the preview never saves a mode.
  useEffect(() => {
    if (colorSchemeOverride !== undefined || !loaded) {
      return;
    }
    try {
      Appearance.setColorScheme(
        preference === 'system' ? 'auto' : preference,
      );
    } catch {
      // Older builds without the override still follow our own tokens.
    }
  }, [preference, colorSchemeOverride, loaded]);

  const theme = useMemo(
    () => buildTheme(scheme, preference, setPreference),
    [scheme, preference, setPreference],
  );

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
