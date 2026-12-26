import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '../../theme/ThemeProvider';
import { useTextScale } from '../../theme/useTextScale';
import {
  MIN_TOUCH_TARGET,
  PRESSED_OPACITY,
  spacing,
  typography,
} from '../../theme/tokens';

export interface ModalHeaderProps {
  title: string;
  /** Show a Back button when this is set. */
  onBack?: () => void;
  backLabel?: string;
  /** Optional right-hand slot. A spacer keeps the heading centred. */
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * One header for every full-screen modal. The heading is centred between two
 * 64pt slots at default text size. At accessibility text sizes the layout
 * stacks: Back stays on its own row and the heading wraps below it, so the
 * two never collide.
 */
export default function ModalHeader({
  title,
  onBack,
  backLabel = 'Back',
  right,
  style,
}: ModalHeaderProps) {
  const { colors } = useTheme();
  const { isAccessibilityText } = useTextScale();

  return (
    <View style={[styles.header, isAccessibilityText && styles.stacked, style]}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          onPress={onBack}
          style={[styles.headerButton, isAccessibilityText && styles.stackedButton]}
        >
          <Text style={[styles.headerButtonText, { color: colors.primary }]}>
            {backLabel}
          </Text>
        </Pressable>
      ) : (
        <View
          style={[styles.headerButton, isAccessibilityText && styles.stackedSpacer]}
        />
      )}
      <Text
        accessibilityRole="header"
        style={[
          styles.heading,
          { color: colors.textHeading },
          isAccessibilityText && styles.stackedHeading,
        ]}
      >
        {title}
      </Text>
      {right ?? (
        <View
          style={[styles.headerButton, isAccessibilityText && styles.stackedSpacer]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[20],
  },
  stacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  headerButton: {
    minWidth: 64,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
  },
  stackedButton: {
    alignSelf: 'flex-start',
  },
  stackedSpacer: {
    display: 'none',
  },
  headerButtonText: {
    ...typography.body,
    fontWeight: '600',
  },
  heading: {
    flex: 1,
    ...typography.heading,
    textAlign: 'center',
  },
  stackedHeading: {
    flex: 0,
    marginTop: spacing[4],
    textAlign: 'left',
  },
});
