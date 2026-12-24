import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type ControlMode = 'idle' | 'placing' | 'adjusting';

export interface PlacementControlsProps {
  mode: ControlMode;
  hasCandidate: boolean;
  isLocating: boolean;
  candidateIsGps: boolean;
  candidateAccuracy: number | null;
  activeFilterLabel: string | null;
  isExporting: boolean;
  onOpenFilter: () => void;
  onExportCsv: () => void;
  onDropPin: () => void;
  onLocateMe: () => void;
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
    activeFilterLabel,
    isExporting,
    onOpenFilter,
    onExportCsv,
    onDropPin,
    onLocateMe,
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
      {mode !== 'idle' ? (
        <>
          <Text style={styles.instruction}>
            {mode === 'placing'
              ? 'Tap the map to choose the plant position, or use my location.'
              : 'Tap the map to move this plant, or use my location.'}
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
          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              onPress={onDropPin}
              style={({ pressed }) => [
                styles.button,
                styles.primary,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryText}>Drop Pin Here</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={isLocating}
              onPress={onLocateMe}
              style={({ pressed }) => [
                styles.button,
                styles.secondary,
                (pressed || isLocating) && styles.pressed,
              ]}
            >
              {isLocating ? (
                <ActivityIndicator color="#1b5e20" />
              ) : (
                <Text style={styles.secondaryText}>Locate Me</Text>
              )}
            </Pressable>
          </View>

          <View style={[styles.row, styles.secondRow]}>
            <Pressable
              accessibilityRole="button"
              onPress={onOpenFilter}
              style={({ pressed }) => [
                styles.button,
                styles.secondary,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryText}>
                {activeFilterLabel !== null
                  ? `Filter ${activeFilterLabel}`
                  : 'Filter'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={isExporting}
              onPress={onExportCsv}
              style={({ pressed }) => [
                styles.button,
                styles.secondary,
                (pressed || isExporting) && styles.pressed,
              ]}
            >
              {isExporting ? (
                <ActivityIndicator color="#1b5e20" />
              ) : (
                <Text style={styles.secondaryText}>Export CSV</Text>
              )}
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
  secondRow: {
    marginTop: 10,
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
  pressed: {
    opacity: 0.6,
  },
  disabled: {
    opacity: 0.45,
  },
});
