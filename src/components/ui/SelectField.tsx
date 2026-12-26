import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '../../theme/ThemeProvider';
import {
  PRESSED_OPACITY,
  radii,
  spacing,
  typography,
} from '../../theme/tokens';

export interface SelectFieldProps {
  value: string | null;
  placeholder: string;
  onPress: () => void;
  accessibilityLabel?: string;
  /** Show the "Change" action when a value is set. Default true. */
  showChange?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Dropdown trigger: a bordered row that shows the current value and offers
 * "Change" once a value exists. Shared by Explore and the plant form.
 */
export default function SelectField({
  value,
  placeholder,
  onPress,
  accessibilityLabel,
  showChange = true,
  style,
}: SelectFieldProps) {
  const { colors } = useTheme();
  const hasValue = value !== null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ expanded: false }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { borderColor: colors.borderInput },
        style,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.textColumn}>
        <Text
          style={{
            color: hasValue ? colors.textPrimary : colors.textMuted,
            ...typography.bodyLarge,
          }}
        >
          {hasValue ? value : placeholder}
        </Text>
      </View>
      {hasValue && showChange ? (
        <Text style={[styles.change, { color: colors.primary }]}>Change</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radii[10],
    paddingHorizontal: spacing[12],
    flexDirection: 'row',
    alignItems: 'center',
  },
  textColumn: {
    flex: 1,
    paddingVertical: spacing[8],
  },
  change: {
    ...typography.small,
    fontWeight: '600',
    flexShrink: 0,
    marginLeft: spacing[10],
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
