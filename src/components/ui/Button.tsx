import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '../../theme/ThemeProvider';
import {
  MIN_TOUCH_TARGET,
  PRESSED_OPACITY,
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
  sm: 44,
  md: 48,
  lg: 50,
} as const;

const RADII = {
  sm: radii[10],
  md: radii[12],
  lg: radii[12],
} as const;

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  /** Neutral buttons can take an input-coloured hairline border. */
  bordered?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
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
  style,
  textStyle,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const { colors, overlay } = useTheme();
  const overlayVariant =
    variant === 'overlayPrimary' || variant === 'overlayMuted';

  const container = [
    styles.base,
    { minHeight: SIZES[size], borderRadius: RADII[size] },
    style,
  ];
  let background = colors.primary;
  let border: string | null = null;
  let text = overlay.onDark;

  if (variant === 'primary') {
    // Keep the default primary styling.
  } else if (variant === 'secondary') {
    background = colors.primaryTint;
    border = colors.primary;
    text = colors.primary;
  } else if (variant === 'neutral') {
    background = colors.surfaceMuted;
    border = bordered ? colors.borderInput : null;
    text = colors.textSecondary;
  } else if (variant === 'destructive') {
    background = colors.background;
    border = colors.destructive;
    text = colors.destructive;
  } else if (variant === 'overlayPrimary') {
    background = overlay.primaryFill;
    text = overlay.onDark;
  } else {
    background = overlay.darkButtonMuted;
    text = overlay.onDark;
  }

  container.push({
    backgroundColor: background,
    borderWidth: border === null ? 0 : 1,
    borderColor: border ?? undefined,
  });

  const spinnerColor =
    variant === 'primary' || overlayVariant
      ? overlay.onDark
      : variant === 'destructive'
        ? colors.destructive
        : colors.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        container,
        (pressed || disabled || loading) && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={spinnerColor} />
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
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[10],
  },
  text: {
    ...typography.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  textSmall: {
    ...typography.small,
    fontWeight: '600',
    textAlign: 'center',
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});

export { MIN_TOUCH_TARGET };
