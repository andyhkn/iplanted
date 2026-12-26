import type { ReactNode } from 'react';
import { StyleSheet,
  Text,
  type StyleProp,
  type TextStyle,
} from 'react-native';

import { useTheme } from '../../theme/ThemeProvider';
import { spacing, typography } from '../../theme/tokens';

export interface SectionHeaderProps {
  title: string;
  style?: StyleProp<TextStyle>;
}

/**
 * The calm iOS inset-grouped section label: small, uppercase, spaced out and
 * indented a little past the card edge.
 */
export default function SectionHeader({ title, style }: SectionHeaderProps) {
  const { colors } = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={[styles.label, { color: colors.textSecondary }, style]}
    >
      {title.toUpperCase()}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: {
    ...typography.caption,
    fontWeight: '600',
    letterSpacing: 0.4,
    marginLeft: spacing[4],
    marginBottom: spacing[8],
  },
});
