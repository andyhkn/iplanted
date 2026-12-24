import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getDisplayLabel, type PlantRecord } from '../domain/plant';
import { useReduceMotion } from '../hooks/useReduceMotion';

export interface PlantDetailModalProps {
  plant: PlantRecord | null;
  onClose: () => void;
  onEdit: (plantId: string) => void;
  onAdjustLocation: (plantId: string) => void;
  onDelete: (plant: PlantRecord) => void;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  );
}

export default function PlantDetailModal(props: PlantDetailModalProps) {
  const { plant, onClose, onEdit, onAdjustLocation, onDelete } = props;
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  return (
    <Modal
      visible={plant !== null}
      animationType={reduceMotion ? 'none' : 'slide'}
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
        {plant !== null ? (
          <>
            <Text style={styles.heading}>{getDisplayLabel(plant)}</Text>

            <ScrollView style={styles.scroller} contentContainerStyle={styles.scroll}>
              {plant.category ? (
                <Field label="Category" value={plant.category} />
              ) : null}
              {plant.species_common ? (
                <Field label="Common species" value={plant.species_common} />
              ) : null}
              {plant.variety ? (
                <Field label="Variety" value={plant.variety} />
              ) : null}
              {plant.planted_date ? (
                <Field label="Planted date" value={plant.planted_date} />
              ) : null}

              <Field
                label="Position"
                value={`${plant.latitude.toFixed(6)}, ${plant.longitude.toFixed(6)}`}
              />
              <Field
                label="Source"
                value={plant.location_source === 'gps' ? 'GPS' : 'Manual'}
              />
              {plant.accuracy_m !== null ? (
                <Field
                  label="GPS accuracy"
                  value={`about ${Math.round(plant.accuracy_m)} m`}
                />
              ) : null}

              {plant.rootstock ? (
                <Field label="Rootstock" value={plant.rootstock} />
              ) : null}
              {plant.pollination ? (
                <Field label="Pollination" value={plant.pollination} />
              ) : null}
              {plant.notes ? (
                <Field label="Notes" value={plant.notes} />
              ) : null}
            </ScrollView>

            <View style={[styles.actions, { paddingBottom: insets.bottom + 14 }]}>
              <Pressable
                accessibilityRole="button"
                onPress={() => onEdit(plant.id)}
                style={({ pressed }) => [
                  styles.button,
                  styles.primary,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.primaryText}>Edit</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => onAdjustLocation(plant.id)}
                style={({ pressed }) => [
                  styles.button,
                  styles.secondary,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.secondaryText}>Adjust Location</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => onDelete(plant)}
                style={({ pressed }) => [
                  styles.button,
                  styles.destructive,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.destructiveText}>Delete</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={onClose}
                style={({ pressed }) => [
                  styles.button,
                  styles.close,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.closeText}>Close</Text>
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
    marginBottom: 12,
  },
  scroller: {
    flex: 1,
  },
  scroll: {
    paddingBottom: 16,
  },
  field: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
  },
  fieldValue: {
    fontSize: 16,
    color: '#222',
  },
  actions: {
    gap: 9,
    paddingTop: 8,
  },
  button: {
    minHeight: 48,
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
    fontSize: 16,
    fontWeight: '600',
  },
  destructive: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#a11414',
  },
  destructiveText: {
    color: '#a11414',
    fontSize: 16,
    fontWeight: '600',
  },
  close: {
    backgroundColor: '#f2f2f2',
  },
  closeText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
});
