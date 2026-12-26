import {
  StyleSheet,
  Text,
  type StyleProp,
  type TextStyle,
} from 'react-native';

import { useTheme } from '../../theme/ThemeProvider';
import { typography } from '../../theme/tokens';

export interface SectionHeaderProps {
  title: string;
  /** Large is the 20pt form/Explore heading, small is the 16pt detail heading. */
  size?: 'large' | 'small';
  style?: StyleProp<TextStyle>;
}

/** One section heading style for Explore, the plant form and plant detail. */
export default function SectionHeader({
  title,
  size = 'large',
  style,
}: SectionHeaderProps) {
  const { colors } = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={[
        size === 'large' ? typography.heading : styles.small,
        { color: colors.textHeading },
        style,
      ]}
    >
      {title}
    </Text>
  );
}

const styles = StyleSheet.create({
  small: {
    ...typography.body,
    fontWeight: '700',
  },
});
