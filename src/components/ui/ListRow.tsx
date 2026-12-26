import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type AccessibilityState,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '../../theme/ThemeProvider';
import { MIN_TOUCH_TARGET, PRESSED_OPACITY, spacing } from '../../theme/tokens';

export interface ListRowProps {
  children: ReactNode;
  onPress?: () => void;
  selected?: boolean;
  last?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityState?: AccessibilityState;
  style?: StyleProp<ViewStyle>;
}

/**
 * A hairline-divided row with a 48pt minimum height. Used for picker rows,
 * species rows, export/import rows and seasonal activity rows.
 */
export default function ListRow({
  children,
  onPress,
  selected = false,
  last = false,
  disabled = false,
  accessibilityLabel,
  accessibilityState,
  style,
}: ListRowProps) {
  const { colors } = useTheme();
  const rowStyle = [
    styles.row,
    {
      borderBottomColor: colors.borderHairline,
      borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
    },
    selected && { backgroundColor: colors.primaryTint },
    style,
  ];

  if (onPress === undefined) {
    return <View style={rowStyle}>{children}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ ...accessibilityState, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        rowStyle,
        (pressed || disabled) && styles.pressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[12],
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
