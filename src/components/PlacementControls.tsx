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
    <View style={[styles.panel, { paddingBottom: insets.bottom + 12 }]}>
      {banner}
      {mode !== 'idle' ? (
        <>
          <Text style={styles.hint}>
            Zoom in to place near an existing plant
          </Text>
          <Text style={styles.instruction}>
            {mode === 'placing'
              ? 'Tap the map to place plant'
              : 'Tap the map to move this plant'}
          </Text>
          {candidateText() !== null ? (
            <Text style={styles.candidate}>{candidateText()}</Text>
          ) : null}

          {mode === 'placing' ? (
            <>
              <View style={styles.row}>
                <Pressable
                  accessibilityRole="button"
                  disabled={isLocating}
                  onPress={onUseMyLocation}
                  style={({ pressed }) => [
                    styles.button,
                    styles.secondary,
                    (pressed || isLocating) && styles.pressed,
                  ]}
                >
                  {isLocating ? (
                    <ActivityIndicator color="#1b5e20" />
                  ) : (
                    <Text style={styles.secondaryText}>Use My Location</Text>
                  )}
                </Pressable>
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
              </View>

              <Pressable
                accessibilityRole="button"
                disabled={!hasCandidate}
                onPress={onContinue}
                style={({ pressed }) => [
                  styles.wideButton,
                  styles.primary,
                  (!hasCandidate || pressed) && styles.pressed,
                  !hasCandidate && styles.disabled,
                ]}
              >
                <Text style={styles.primaryText}>Continue</Text>
              </Pressable>
            </>
          ) : (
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
              <SymbolView name="tree.fill" size={24} tintColor="#1b5e20" />
              <Text style={styles.actionLabel}>Add</Text>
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
              />
              <Text style={styles.actionLabel}>Explore</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Locate me on the map"
              accessibilityState={{ busy: isLocating }}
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
                  name="location.north"
                  size={24}
                  tintColor="#1b5e20"
                />
              )}
              <Text style={styles.actionLabel}>Locate</Text>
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
              <SymbolView name="gearshape.fill" size={24} tintColor="#1b5e20" />
              <Text style={styles.actionLabel}>Settings</Text>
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
  wideButton: {
    minHeight: 48,
    marginTop: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: '#1b5e20',
  },
  primaryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondary: {
    backgroundColor: '#e7f2e8',
    borderWidth: 1,
    borderColor: '#1b5e20',
  },
  secondaryText: {
    color: '#1b5e20',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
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
