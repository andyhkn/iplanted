import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import { useTheme } from '../theme/ThemeProvider';
import { useTextScale } from '../theme/useTextScale';
import {
  MIN_TOUCH_TARGET,
  PRESSED_OPACITY,
  radii,
  spacing,
  typography,
} from '../theme/tokens';

export type ControlMode = 'idle' | 'placing' | 'adjusting';

export interface PlacementControlsProps {
  mode: ControlMode;
  hasCandidate: boolean;
  isLocating: boolean;
  candidateIsGps: boolean;
  candidateAccuracy: number | null;
  /** Optional strip shown above the buttons, inside the same panel. */
  banner?: ReactNode;
  onAdd: () => void;
  onExplore: () => void;
  onSettings: () => void;
  onUseMyLocation: () => void;
  onCancel: () => void;
  onContinue: () => void;
  onSaveLocation: () => void;
}

export default function PlacementControls(props: PlacementControlsProps) {
  const insets = useSafeAreaInsets();
  const { colors, overlay } = useTheme();
  const { isAccessibilityText } = useTextScale();
  const {
    mode,
    hasCandidate,
    isLocating,
    candidateIsGps,
    candidateAccuracy,
    banner,
    onAdd,
    onExplore,
    onSettings,
    onUseMyLocation,
    onCancel,
    onContinue,
    onSaveLocation,
  } = props;

  /** Only a GPS position has text worth showing above the buttons. */
  function candidateText(): string | null {
    if (!hasCandidate || !candidateIsGps) {
      return null;
    }
    if (candidateAccuracy === null) {
      return 'GPS position';
    }
    return `GPS position, about ${Math.round(candidateAccuracy)} m`;
  }

  /** Prompt text and the location button share a row until text gets large. */
  const rowStyle = isAccessibilityText ? styles.stackedRow : styles.row;
  const rowTextStyle = isAccessibilityText
    ? styles.stackedRowText
    : styles.rowText;

  function locationRow() {
    return (
      <View style={[styles.locationRow, rowStyle]}>
        <Text
          style={[styles.darkText, { color: overlay.onDark }, rowTextStyle]}
        >
          Or use your current position
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Use my location"
          accessibilityState={{ disabled: isLocating, busy: isLocating }}
          disabled={isLocating}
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
            <Text style={[styles.darkGreenText, { color: overlay.accent }]}>
              Use my location
            </Text>
          )}
        </Pressable>
      </View>
    );
  }

  function topRow(label: string) {
    return (
      <View style={[styles.darkTopRow, rowStyle]}>
        <Text style={[styles.darkText, { color: overlay.onDark }, rowTextStyle]}>
          {label}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onCancel}
          style={({ pressed }) => [
            styles.darkLink,
            isAccessibilityText && styles.stackedLink,
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.darkGreenText, { color: overlay.accent }]}>
            Cancel
          </Text>
        </Pressable>
      </View>
    );
  }

  function actionButton(
    label: string,
    icon: 'plus' | 'magnifyingglass' | 'ellipsis',
    onPress: () => void,
    accessibilityLabel: string,
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [
          styles.action,
          {
            backgroundColor: colors.primaryTint,
            borderColor: colors.primary,
          },
          isAccessibilityText && styles.actionStacked,
          pressed && styles.pressed,
        ]}
      >
        <SymbolView
          name={icon}
          size={24}
          tintColor={colors.primary}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
        <Text
          numberOfLines={isAccessibilityText ? undefined : 2}
          style={[
            styles.actionLabel,
            { color: colors.primary },
            isAccessibilityText && styles.actionLabelStacked,
          ]}
        >
          {label}
        </Text>
      </Pressable>
    );
  }

  return (
    <View
      style={[
        styles.panel,
        { backgroundColor: overlay.lightSurface },
        (mode === 'placing' || mode === 'adjusting') && [
          styles.darkPanel,
          {
            backgroundColor: overlay.darkSurface,
            borderTopColor: overlay.darkBorder,
          },
        ],
        { paddingBottom: insets.bottom + spacing[12] },
      ]}
    >
      {banner}
      {mode === 'adjusting' ? (
        <>
          {hasCandidate ? (
            <>
              {candidateText() !== null ? (
                <Text style={[styles.darkCandidate, { color: overlay.accent }]}>
                  {candidateText()}
                </Text>
              ) : null}
              {topRow('Update plant location')}
              <Pressable
                accessibilityRole="button"
                onPress={onSaveLocation}
                style={({ pressed }) => [
                  styles.darkContinue,
                  { backgroundColor: overlay.primaryFill },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.darkContinueText, { color: overlay.onDark }]}>
                  Save location
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              {locationRow()}
              <Pressable
                accessibilityRole="button"
                onPress={onCancel}
                style={({ pressed }) => [
                  styles.darkCancel,
                  { backgroundColor: overlay.darkButtonMuted },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[styles.darkCancelButtonText, { color: overlay.onDark }]}
                >
                  Cancel
                </Text>
              </Pressable>
            </>
          )}
        </>
      ) : mode === 'placing' ? (
        <>
          {hasCandidate ? (
            <>
              {candidateText() !== null ? (
                <Text style={[styles.darkCandidate, { color: overlay.accent }]}>
                  {candidateText()}
                </Text>
              ) : null}
              {topRow('Continue adding plant')}
              <Pressable
                accessibilityRole="button"
                onPress={onContinue}
                style={({ pressed }) => [
                  styles.darkContinue,
                  { backgroundColor: overlay.primaryFill },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.darkContinueText, { color: overlay.onDark }]}>
                  Continue
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              {locationRow()}
              <Pressable
                accessibilityRole="button"
                onPress={onCancel}
                style={({ pressed }) => [
                  styles.darkCancel,
                  { backgroundColor: overlay.darkButtonMuted },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[styles.darkCancelButtonText, { color: overlay.onDark }]}
                >
                  Cancel
                </Text>
              </Pressable>
            </>
          )}
        </>
      ) : (
        <View
          style={[styles.actionRow, isAccessibilityText && styles.actionColumn]}
        >
          {actionButton('Add', 'plus', onAdd, 'Add a plant')}
          {actionButton('Explore', 'magnifyingglass', onExplore, 'Explore plants')}
          {actionButton('More', 'ellipsis', onSettings, 'More')}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing[16],
    paddingTop: spacing[12],
    borderTopLeftRadius: radii[18],
    borderTopRightRadius: radii[18],
  },
  darkPanel: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  // Dark placing and adjusting overlay
  darkCandidate: {
    ...typography.bodySmallStrong,
    textAlign: 'center',
    marginBottom: spacing[10],
  },
  darkTopRow: {
    gap: spacing[12],
    marginBottom: spacing[12],
  },
  darkLink: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: MIN_TOUCH_TARGET,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: spacing[6],
  },
  stackedLink: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
    paddingHorizontal: 0,
  },
  darkContinue: {
    minHeight: 48,
    borderRadius: radii[12],
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[10],
  },
  darkContinueText: {
    ...typography.bodyLarge,
    fontWeight: '700',
    textAlign: 'center',
  },
  darkGreenText: {
    ...typography.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  darkText: {
    ...typography.body,
  },
  locationRow: {
    gap: spacing[12],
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
    marginBottom: spacing[4],
  },
  darkCancel: {
    minHeight: 48,
    marginTop: spacing[12],
    borderRadius: radii[12],
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkCancelButtonText: {
    ...typography.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing[8],
  },
  actionColumn: {
    flexDirection: 'column',
  },
  action: {
    flex: 1,
    minHeight: 58,
    borderRadius: radii[12],
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[4],
    borderWidth: 1,
    paddingHorizontal: spacing[8],
    paddingVertical: spacing[6],
  },
  actionStacked: {
    flexDirection: 'row',
    flex: 0,
    gap: spacing[10],
    minHeight: MIN_TOUCH_TARGET,
  },
  actionLabel: {
    ...typography.caption,
    textAlign: 'center',
  },
  actionLabelStacked: {
    flexShrink: 1,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
