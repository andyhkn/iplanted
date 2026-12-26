import { useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { useTheme } from '../../theme/ThemeProvider';
import {
  MIN_TOUCH_TARGET,
  PRESSED_OPACITY,
  PRESSED_SCALE,
  radii,
  spacing,
  typography,
} from '../../theme/tokens';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'neutral'
  | 'destructive'
  | 'overlayPrimary'
  | 'overlayMuted';

export type ButtonSize = 'sm' | 'md' | 'lg';

const SIZES = {
  sm: MIN_TOUCH_TARGET,
  md: 48,
  lg: 50,
} as const;

const RADII = {
  sm: radii.control,
  md: radii.control,
  lg: radii.control,
} as const;

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  /** Neutral buttons can take a hairline border. */
  bordered?: boolean;
  /** Optional press haptic. Default 'none'. */
  haptic?: 'light' | 'medium' | 'none';
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

/** Fire a press haptic on iOS only. Never throws. */
function fireHaptic(kind: 'light' | 'medium') {
  if (Platform.OS !== 'ios') {
    return;
  }
  try {
    void Haptics.impactAsync(
      kind === 'light'
        ? Haptics.ImpactFeedbackStyle.Light
        : Haptics.ImpactFeedbackStyle.Medium,
    );
  } catch {
    // Haptics are a nicety; a missing taptic engine must not break a press.
  }
}

/**
 * One button for the whole app. Colours come from the theme, the pressed
 * feedback is shared, and the busy and disabled states are announced.
 */
export default function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  bordered = false,
  haptic = 'none',
  style,
  textStyle,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const { colors, overlay } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const overlayVariant =
    variant === 'overlayPrimary' || variant === 'overlayMuted';
  const inactive = disabled || loading;

  let background: string = colors.primary;
  let border: string | null = null;
  let text: string = colors.onPrimary;
  let spinner: string = colors.onPrimary;

  if (variant === 'secondary') {
    background = colors.primaryTint;
    border = colors.primary;
    text = colors.primary;
    spinner = colors.primary;
  } else if (variant === 'neutral') {
    background = colors.surfaceElevated;
    border = bordered ? colors.borderHairline : null;
    text = colors.textPrimary;
    spinner = colors.textPrimary;
  } else if (variant === 'destructive') {
    background = colors.surface;
    border = colors.destructive;
    text = colors.destructive;
    spinner = colors.destructive;
  } else if (variant === 'overlayPrimary') {
    background = overlay.primaryFill;
    border = null;
    text = overlay.onPrimaryFill;
    spinner = overlay.onPrimaryFill;
  } else if (variant === 'overlayMuted') {
    background = overlay.buttonMuted;
    border = null;
    text = overlay.text;
    spinner = overlay.text;
  }

  if (disabled) {
    background = overlayVariant ? overlay.buttonMuted : colors.disabledBg;
    border = null;
    text = overlayVariant ? overlay.textMuted : colors.disabledText;
    spinner = text;
  }

  function handlePressIn() {
    Animated.timing(scale, {
      toValue: PRESSED_SCALE,
      duration: 90,
      useNativeDriver: true,
    }).start();
  }

  function handlePressOut() {
    Animated.timing(scale, {
      toValue: 1,
      duration: 120,
      useNativeDriver: true,
    }).start();
  }

  function handlePress() {
    if (inactive) {
      return;
    }
    if (haptic !== 'none') {
      fireHaptic(haptic);
    }
    onPress();
  }

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: inactive, busy: loading }}
        disabled={inactive}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={({ pressed }) => [
          styles.base,
          {
            minHeight: SIZES[size],
            borderRadius: RADII[size],
            backgroundColor: background,
            borderWidth: border === null ? 0 : StyleSheet.hairlineWidth,
            borderColor: border ?? 'transparent',
          },
          pressed && !inactive && styles.pressed,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={spinner} />
        ) : (
          <Text
            style={[
              size === 'sm' ? styles.textSmall : styles.text,
              { color: text },
              textStyle,
            ]}
          >
            {label}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[8],
  },
  text: {
    ...typography.headline,
    textAlign: 'center',
  },
  textSmall: {
    ...typography.subheadStrong,
    textAlign: 'center',
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});

export { MIN_TOUCH_TARGET };
