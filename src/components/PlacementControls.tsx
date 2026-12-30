import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';
import * as Haptics from 'expo-haptics';

import { useTheme } from '../theme/ThemeProvider';
import { useTextScale } from '../theme/useTextScale';
import {
  MIN_TOUCH_TARGET,
  PRESSED_OPACITY,
  getInnerRadius,
  radii,
  spacing,
  typography,
} from '../theme/tokens';

export type ControlMode = 'idle' | 'placing' | 'adjusting';

export interface PlacementControlsProps {
  mode: ControlMode;
  hasCandidate: boolean;
  isLocating: boolean;
  /** Shown above the buttons inside the idle dock, e.g. the filter pill. */
  banner?: ReactNode;
  /** Floats above the whole dock, e.g. the selected plant's name card. */
  aboveDock?: ReactNode;
  onAdd: () => void;
  onExplore: () => void;
  onSettings: () => void;
  onUseMyLocation: () => void;
  onCancel: () => void;
  onContinue: () => void;
  onSaveLocation: () => void;
}

/** A light tap on iOS only. Haptics must never break a press. */
function lightHaptic() {
  if (Platform.OS !== 'ios') {
    return;
  }
  try {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // No taptic engine, no problem.
  }
}

function mediumHaptic() {
  if (Platform.OS !== 'ios') {
    return;
  }
  try {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    // No taptic engine, no problem.
  }
}

/**
 * The floating map docks.
 *
 * Idle: a toned pill bar with Add / Explore / More.
 * Placing and adjusting: a permanently dark panel with the next step and a
 * plain text Cancel link, so nothing competes with the map.
 */
export default function PlacementControls(props: PlacementControlsProps) {
  const insets = useSafeAreaInsets();
  const { colors, overlay } = useTheme();
  const { isAccessibilityText } = useTextScale();
  const {
    mode,
    hasCandidate,
    isLocating,
    banner,
    aboveDock,
    onAdd,
    onExplore,
    onSettings,
    onUseMyLocation,
    onCancel,
    onContinue,
    onSaveLocation,
  } = props;

  const busyMode = mode === 'placing' || mode === 'adjusting';
  const rowStyle = isAccessibilityText ? styles.stackedRow : styles.row;
  const rowTextStyle = isAccessibilityText
    ? styles.stackedRowText
    : styles.rowText;

  function dockAction(
    label: string,
    icon: 'plus' | 'magnifyingglass' | 'ellipsis',
    onPress: () => void,
    accessibilityLabel: string,
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={() => {
          lightHaptic();
          onPress();
        }}
        style={({ pressed }) => [
          styles.dockAction,
          {
            backgroundColor: colors.surfaceElevated,
            borderRadius: getInnerRadius(radii.dock, spacing[12]),
          },
          isAccessibilityText && styles.dockActionStacked,
          pressed && styles.pressed,
        ]}
      >
        <SymbolView
          name={icon}
          size={22}
          tintColor={colors.primary}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
        <Text
          numberOfLines={isAccessibilityText ? undefined : 1}
          style={[styles.dockActionLabel, { color: colors.primary }]}
        >
          {label}
        </Text>
      </Pressable>
    );
  }

  function locationRow() {
    return (
      <View style={[styles.promptRow, rowStyle]}>
        <Text
          style={[
            styles.darkText,
            { color: overlay.text },
            rowTextStyle,
          ]}
        >
          Or use current spot
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Use my location"
          accessibilityState={{ disabled: isLocating, busy: isLocating }}
          disabled={isLocating}
          hitSlop={8}
          onPress={onUseMyLocation}
          style={({ pressed }) => [
            styles.darkLink,
            isAccessibilityText && styles.stackedLink,
            (pressed || isLocating) && styles.pressed,
          ]}
        >
          {isLocating ? (
            <ActivityIndicator color={overlay.accent} />
          ) : (
            <Text style={[styles.linkText, { color: overlay.accent }]}>
              Use my location
            </Text>
          )}
        </Pressable>
      </View>
    );
  }

  function candidateRow(label: string) {
    return (
      <View style={[styles.promptRow, rowStyle]}>
        <Text style={[styles.darkText, { color: overlay.text }, rowTextStyle]}>
          {label}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel placing"
          hitSlop={8}
          onPress={onCancel}
          style={({ pressed }) => [
            styles.darkLink,
            isAccessibilityText && styles.stackedLink,
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.linkText, { color: overlay.accent }]}>
            Cancel
          </Text>
        </Pressable>
      </View>
    );
  }

  function mutedCancel() {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cancel placing"
        onPress={onCancel}
        style={({ pressed }) => [
          styles.mutedButton,
          isAccessibilityText && styles.mutedButtonStacked,
          { backgroundColor: overlay.buttonMuted },
          pressed && styles.pressed,
        ]}
      >
        <Text style={[styles.mutedButtonText, { color: overlay.text }]}>
          Cancel
        </Text>
      </Pressable>
    );
  }

  function primaryAction(label: string, onPress: () => void) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          mediumHaptic();
          onPress();
        }}
        style={({ pressed }) => [
          styles.primaryButton,
          isAccessibilityText && styles.primaryButtonStacked,
          { backgroundColor: overlay.primaryFill },
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={[styles.primaryButtonText, { color: overlay.onPrimaryFill }]}
        >
          {label}
        </Text>
      </Pressable>
    );
  }

  return (
    <View
      style={[styles.dockStack, { bottom: insets.bottom + spacing[24] }]}
      pointerEvents="box-none"
    >
      {aboveDock}

      <View
        style={[
          styles.dock,
          {
            backgroundColor: busyMode ? overlay.surface : colors.idleDockBg,
            borderColor: busyMode ? overlay.border : colors.idleDockBorder,
            shadowColor: overlay.shadow,
          },
        ]}
        pointerEvents="box-none"
      >
      {!busyMode ? banner : null}

      {busyMode ? (
        mode === 'adjusting' ? (
          hasCandidate ? (
            <>
              {candidateRow('Update plant location')}
              {primaryAction('Save location', onSaveLocation)}
            </>
          ) : (
            <>
              {locationRow()}
              {mutedCancel()}
            </>
          )
        ) : hasCandidate ? (
          <>
            {candidateRow('Continue adding plant')}
            {primaryAction('Continue', onContinue)}
          </>
        ) : (
          <>
            {locationRow()}
            {mutedCancel()}
          </>
        )
      ) : (
        <View
          style={[styles.actionRow, isAccessibilityText && styles.actionColumn]}
        >
          {dockAction('Add', 'plus', onAdd, 'Add a plant')}
          {dockAction('Explore', 'magnifyingglass', onExplore, 'Explore plants')}
          {dockAction('More', 'ellipsis', onSettings, 'More')}
        </View>
      )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockStack: {
    position: 'absolute',
    left: spacing[12],
    right: spacing[12],
    gap: spacing[8],
  },
  dock: {
    borderRadius: radii.dock,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing[12],
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing[8],
  },
  actionColumn: {
    flexDirection: 'column',
  },
  dockAction: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[4],
    paddingHorizontal: spacing[8],
    paddingVertical: spacing[8],
  },
  dockActionStacked: {
    flex: 0,
    flexDirection: 'row',
    gap: spacing[12],
    minHeight: MIN_TOUCH_TARGET,
  },
  dockActionLabel: {
    ...typography.caption,
    textAlign: 'center',
  },
  promptRow: {
    gap: spacing[12],
    marginBottom: spacing[12],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stackedRow: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  rowText: {
    flex: 1,
  },
  stackedRowText: {
    flexShrink: 1,
  },
  darkText: {
    ...typography.body,
  },
  darkLink: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: MIN_TOUCH_TARGET,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  stackedLink: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
    paddingHorizontal: 0,
  },
  linkText: {
    ...typography.bodyStrong,
    textAlign: 'center',
  },
  mutedButton: {
    minHeight: 48,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[16],
  },
  mutedButtonStacked: {
    marginTop: spacing[4],
  },
  mutedButtonText: {
    ...typography.bodyStrong,
    textAlign: 'center',
  },
  primaryButton: {
    minHeight: 50,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[8],
  },
  primaryButtonStacked: {
    marginTop: spacing[4],
  },
  primaryButtonText: {
    ...typography.headline,
    textAlign: 'center',
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
