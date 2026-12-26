import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SymbolView } from 'expo-symbols';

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
  /** Left "Back" action. Shown with a leading chevron. */
  onBack?: () => void;
  backLabel?: string;
  /** Explicit left label and action, for Cancel / Close. */
  leftLabel?: string;
  onLeft?: () => void;
  /** Plain text right action, such as Save or Edit. */
  rightLabel?: string;
  onRight?: () => void;
  rightDisabled?: boolean;
  rightLoading?: boolean;
  /** Custom right node instead of rightLabel. */
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * The top navigation bar for every full-screen modal. The heading is centred
 * between two equal slots at default text size. At accessibility text sizes
 * the layout stacks so the actions never collide with the heading.
 */
export default function ModalHeader({
  title,
  onBack,
  backLabel = 'Back',
  leftLabel,
  onLeft,
  rightLabel,
  onRight,
  rightDisabled = false,
  rightLoading = false,
  right,
  style,
}: ModalHeaderProps) {
  const { colors } = useTheme();
  const { isAccessibilityText } = useTextScale();

  const leftAction = onLeft ?? onBack;
  const leftText = leftLabel ?? (onBack !== undefined ? backLabel : null);
  const showLeftChevron = leftLabel === undefined && onBack !== undefined;

  const left = leftAction ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={leftText ?? 'Back'}
      accessibilityState={{ disabled: false }}
      hitSlop={8}
      onPress={leftAction}
      style={({ pressed }) => [
        styles.side,
        isAccessibilityText && styles.stackedSide,
        pressed && styles.pressed,
      ]}
    >
      {showLeftChevron ? (
        <SymbolView
          name="chevron.left"
          size={17}
          weight="semibold"
          tintColor={colors.primary}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      ) : null}
      <Text
        style={[styles.actionText, { color: colors.primary }]}
        numberOfLines={isAccessibilityText ? undefined : 1}
      >
        {leftText}
      </Text>
    </Pressable>
  ) : (
    <View style={[styles.side, isAccessibilityText && styles.stackedSpacer]} />
  );

  let rightNode: ReactNode = null;
  if (right !== undefined) {
    rightNode = right;
  } else if (rightLabel !== undefined && onRight !== undefined) {
    rightNode = (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={rightLabel}
        accessibilityState={{ disabled: rightDisabled || rightLoading }}
        disabled={rightDisabled || rightLoading}
        hitSlop={8}
        onPress={onRight}
        style={({ pressed }) => [
          styles.side,
          styles.rightSide,
          isAccessibilityText && styles.stackedSide,
          pressed && !rightDisabled && styles.pressed,
        ]}
      >
        {rightLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <Text
            style={[
              styles.actionText,
              {
                color: rightDisabled ? colors.disabledText : colors.primary,
              },
            ]}
            numberOfLines={isAccessibilityText ? undefined : 1}
          >
            {rightLabel}
          </Text>
        )}
      </Pressable>
    );
  } else {
    rightNode = (
      <View style={[styles.side, isAccessibilityText && styles.stackedSpacer]} />
    );
  }

  return (
    <View style={[styles.header, isAccessibilityText && styles.stacked, style]}>
      {left}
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
      {rightNode}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing[16],
    gap: spacing[8],
  },
  stacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  side: {
    minWidth: 64,
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
  },
  rightSide: {
    justifyContent: 'flex-end',
  },
  stackedSide: {
    alignSelf: 'flex-start',
    justifyContent: 'flex-start',
  },
  stackedSpacer: {
    display: 'none',
  },
  actionText: {
    ...typography.body,
    fontWeight: '600',
  },
  heading: {
    flex: 1,
    ...typography.headline,
    textAlign: 'center',
  },
  stackedHeading: {
    flex: 0,
    marginTop: spacing[4],
    marginBottom: spacing[4],
    textAlign: 'left',
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
