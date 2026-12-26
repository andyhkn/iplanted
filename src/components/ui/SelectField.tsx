import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SymbolView } from 'expo-symbols';

import { useTheme } from '../../theme/ThemeProvider';
import {
  MIN_TOUCH_TARGET,
  PRESSED_OPACITY,
  spacing,
  typography,
} from '../../theme/tokens';

export interface SelectFieldProps {
  value: string | null;
  placeholder: string;
  onPress: () => void;
  /** Small caps label shown on the left, used inside a Card row. */
  label?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * A selection row: optional label on the left, the current value (or the
 * placeholder) on the right, and a chevron that opens the picker. Works both
 * inside a Card row and on its own.
 */
export default function SelectField({
  value,
  placeholder,
  onPress,
  label,
  accessibilityLabel,
  style,
}: SelectFieldProps) {
  const { colors } = useTheme();
  const hasValue = value !== null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label ?? placeholder}
      accessibilityState={{ expanded: false }}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [styles.row, style, pressed && styles.pressed]}
    >
      {label !== undefined ? (
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          {label}
        </Text>
      ) : null}
      <View style={styles.valueColumn}>
        <Text
          numberOfLines={2}
          style={{
            color: hasValue ? colors.textSecondary : colors.textMuted,
            ...typography.body,
            textAlign: label !== undefined ? 'right' : 'left',
          }}
        >
          {hasValue ? value : placeholder}
        </Text>
      </View>
      <SymbolView
        name="chevron.right"
        size={14}
        weight="semibold"
        tintColor={colors.textMuted}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[12],
    paddingVertical: spacing[8],
  },
  label: {
    ...typography.body,
    flexShrink: 0,
  },
  valueColumn: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET / 2,
    justifyContent: 'center',
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
