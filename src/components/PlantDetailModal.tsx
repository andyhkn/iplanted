import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getDisplayLabel, type PlantRecord } from '../domain/plant';

export interface PlantDetailModalProps {
  plant: PlantRecord | null;
  onClose: () => void;
  onAdjustLocation: (plantId: string) => void;
}

export default function PlantDetailModal(props: PlantDetailModalProps) {
  const { plant, onClose, onAdjustLocation } = props;
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={plant !== null}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
        {plant !== null ? (
          <>
            <Text style={styles.heading}>{getDisplayLabel(plant)}</Text>

            <Text style={styles.field}>
              Position: {plant.latitude.toFixed(6)}, {plant.longitude.toFixed(6)}
            </Text>
            <Text style={styles.field}>
              Source: {plant.location_source === 'gps' ? 'GPS' : 'Manual'}
            </Text>
            {plant.accuracy_m !== null ? (
              <Text style={styles.field}>
                GPS accuracy: about {Math.round(plant.accuracy_m)} m
              </Text>
            ) : null}
            <Text style={styles.note}>
              Full details, edit and delete arrive in Phase 3.
            </Text>

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => onAdjustLocation(plant.id)}
                style={({ pressed }) => [
                  styles.button,
                  styles.primary,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.primaryText}>Adjust Location</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={onClose}
                style={({ pressed }) => [
                  styles.button,
                  styles.secondary,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.secondaryText}>Close</Text>
              </Pressable>
            </View>
          </>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 22,
  },
  heading: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1b5e20',
    marginBottom: 18,
  },
  field: {
    fontSize: 16,
    color: '#222',
    marginBottom: 8,
  },
  note: {
    fontSize: 13,
    color: '#666',
    marginTop: 10,
  },
  actions: {
    marginTop: 'auto',
    gap: 10,
    paddingBottom: 24,
  },
  button: {
    minHeight: 50,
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
    backgroundColor: '#f2f2f2',
    borderWidth: 1,
    borderColor: '#9a9a9a',
  },
  secondaryText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
});
