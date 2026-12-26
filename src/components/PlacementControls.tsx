import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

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
  onLocate: () => void;
  onSettings: () => void;
  onUseMyLocation: () => void;
  onCancel: () => void;
  onContinue: () => void;
  onSaveLocation: () => void;
}

export default function PlacementControls(props: PlacementControlsProps) {
  const insets = useSafeAreaInsets();
  const {
    mode,
    hasCandidate,
    isLocating,
    candidateIsGps,
    candidateAccuracy,
    banner,
    onAdd,
    onExplore,
    onLocate,
    onSettings,
    onUseMyLocation,
    onCancel,
    onContinue,
    onSaveLocation,
  } = props;

  function candidateText(): string | null {
    if (!hasCandidate) {
      return null;
    }
    if (!candidateIsGps) {
      return 'Manual position';
    }
    if (candidateAccuracy === null) {
      return 'GPS position';
    }
    return `GPS position, about ${Math.round(candidateAccuracy)} m`;
  }

  return (
    <View
      style={[
        styles.panel,
        mode === 'placing' && styles.darkPanel,
        { paddingBottom: insets.bottom + 12 },
      ]}
    >
      {banner}
      {mode === 'adjusting' ? (
        <>
          <Text style={styles.hint}>
            Zoom in to place near an existing plant
          </Text>
          <Text style={styles.instruction}>
            Tap the map to move this plant
          </Text>
          {candidateText() !== null ? (
            <Text style={styles.candidate}>{candidateText()}</Text>
          ) : null}
          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={({ pressed }) => [
                styles.button,
                styles.cancel,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!hasCandidate}
              accessibilityState={{ disabled: !hasCandidate }}
              onPress={onSaveLocation}
              style={({ pressed }) => [
                styles.button,
                styles.primary,
                (!hasCandidate || pressed) && styles.pressed,
                !hasCandidate && styles.disabled,
              ]}
            >
              <Text style={styles.primaryText}>Save Location</Text>
            </Pressable>
          </View>
        </>
      ) : mode === 'placing' ? (
        <>
          {hasCandidate ? (
            <>
              {candidateText() !== null ? (
                <Text style={styles.darkCandidate}>{candidateText()}</Text>
              ) : null}
              <Pressable
                accessibilityRole="button"
                onPress={onContinue}
                style={({ pressed }) => [
                  styles.darkContinue,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.darkContinueText}>Continue</Text>
              </Pressable>
              <View style={styles.darkSecondaryRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Use my location"
                  accessibilityState={{ disabled: isLocating, busy: isLocating }}
                  disabled={isLocating}
                  onPress={onUseMyLocation}
                  style={({ pressed }) => [
                    styles.darkSecondaryButton,
                    (pressed || isLocating) && styles.pressed,
                  ]}
                >
                  {isLocating ? (
                    <ActivityIndicator color="#5ce079" />
                  ) : (
                    <Text style={styles.darkGreenText}>Use my location</Text>
                  )}
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={onCancel}
                  style={({ pressed }) => [
                    styles.darkSecondaryButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.darkCancelText}>Cancel</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <View style={styles.darkLocationRow}>
                <Text style={styles.darkLocationText}>
                  Or use your current position
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Use my location"
                  accessibilityState={{ disabled: isLocating, busy: isLocating }}
                  disabled={isLocating}
                  onPress={onUseMyLocation}
                  style={({ pressed }) => [
                    styles.darkLocationButton,
                    (pressed || isLocating) && styles.pressed,
                  ]}
                >
                  {isLocating ? (
                    <ActivityIndicator color="#5ce079" />
                  ) : (
                    <Text style={styles.darkGreenText}>Use my location</Text>
                  )}
                </Pressable>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={onCancel}
                style={({ pressed }) => [
                  styles.darkCancel,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.darkCancelButtonText}>Cancel</Text>
              </Pressable>
            </>
          )}
        </>
      ) : (
        <>
          <View style={styles.actionRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add a plant"
              onPress={onAdd}
              style={({ pressed }) => [
                styles.action,
                pressed && styles.pressed,
              ]}
            >
              <SymbolView
                name="tree.fill"
                size={24}
                tintColor="#1b5e20"
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
              <Text
                style={styles.actionLabel}
                numberOfLines={1}
                maxFontSizeMultiplier={1.35}
              >
                Add
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Explore plants"
              onPress={onExplore}
              style={({ pressed }) => [
                styles.action,
                pressed && styles.pressed,
              ]}
            >
              <SymbolView
                name="magnifyingglass"
                size={24}
                tintColor="#1b5e20"
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
              <Text
                style={styles.actionLabel}
                numberOfLines={1}
                maxFontSizeMultiplier={1.35}
              >
                Explore
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Locate me on the map"
              accessibilityState={{ busy: isLocating, disabled: isLocating }}
              disabled={isLocating}
              onPress={onLocate}
              style={({ pressed }) => [
                styles.action,
                (pressed || isLocating) && styles.pressed,
              ]}
            >
              {isLocating ? (
                <ActivityIndicator color="#1b5e20" />
              ) : (
                <SymbolView
                  name="safari"
                  size={24}
                  tintColor="#1b5e20"
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              )}
              <Text
                style={styles.actionLabel}
                numberOfLines={1}
                maxFontSizeMultiplier={1.35}
              >
                Locate
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Settings"
              onPress={onSettings}
              style={({ pressed }) => [
                styles.action,
                pressed && styles.pressed,
              ]}
            >
              <SymbolView
                name="gearshape.fill"
                size={24}
                tintColor="#1b5e20"
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
              <Text
                style={styles.actionLabel}
                numberOfLines={1}
                maxFontSizeMultiplier={1.35}
              >
                Settings
              </Text>
            </Pressable>
          </View>
        </>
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
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  darkPanel: {
    backgroundColor: 'rgba(14, 18, 14, 0.88)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.18)',
  },
  hint: {
    fontSize: 13,
    color: '#4a4a4a',
    marginBottom: 4,
    textAlign: 'center',
  },
  instruction: {
    fontSize: 15,
    color: '#222',
    marginBottom: 6,
    textAlign: 'center',
  },
  candidate: {
    fontSize: 14,
    color: '#1b5e20',
    marginBottom: 6,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  primary: {
    backgroundColor: '#1b5e20',
  },
  primaryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cancel: {
    backgroundColor: '#f2f2f2',
    borderWidth: 1,
    borderColor: '#9a9a9a',
  },
  cancelText: {
    color: '#333',
    fontSize: 15,
    fontWeight: '600',
  },
  // Dark placing overlay
  darkCandidate: {
    fontSize: 15,
    color: '#5ce079',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 10,
  },
  darkContinue: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2e7d32',
  },
  darkContinueText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  darkSecondaryRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  darkSecondaryButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  darkGreenText: {
    color: '#5ce079',
    fontSize: 16,
    fontWeight: '600',
  },
  darkCancelText: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 16,
    fontWeight: '600',
  },
  darkLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  darkLocationText: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
  },
  darkLocationButton: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  darkCancel: {
    minHeight: 48,
    marginTop: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  darkCancelButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  action: {
    flex: 1,
    minHeight: 58,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#e7f2e8',
    borderWidth: 1,
    borderColor: '#1b5e20',
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1b5e20',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  disabled: {
    opacity: 0.45,
  },
});
