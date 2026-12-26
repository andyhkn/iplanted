import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import { getDisplayLabel, type PlantRecord } from '../domain/plant';
import {
  formatPollinationType,
  isPollinationPopulated,
} from '../domain/pollination';
import {
  ACTIVITY_LABELS,
  ACTIVITY_TYPES,
  formatMonthSummary,
} from '../domain/activities';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { ACTIVITY_SYMBOLS } from './activitySymbols';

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

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

export default function PlantDetailModal(props: PlantDetailModalProps) {
  const { plant, onClose, onEdit, onAdjustLocation, onDelete } = props;
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  const savedActivities =
    plant === null
      ? []
      : ACTIVITY_TYPES.filter((type) => plant.activities[type].length > 0);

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

            <ScrollView
              style={styles.scroller}
              contentContainerStyle={styles.scroll}
            >
              {plant.category ? (
                <Section title="Identification">
                  <Field label="Category" value={plant.category} />
                  {plant.species_common ? (
                    <Field
                      label="Common species"
                      value={plant.species_common}
                    />
                  ) : null}
                  {plant.variety ? (
                    <Field label="Variety" value={plant.variety} />
                  ) : null}
                </Section>
              ) : plant.species_common || plant.variety ? (
                <Section title="Identification">
                  {plant.species_common ? (
                    <Field
                      label="Common species"
                      value={plant.species_common}
                    />
                  ) : null}
                  {plant.variety ? (
                    <Field label="Variety" value={plant.variety} />
                  ) : null}
                </Section>
              ) : null}

              <Section title="Plant details">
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
                {isPollinationPopulated(
                  plant.pollination_type,
                  plant.pollination_type_other,
                ) ? (
                  <Field
                    label="Pollination type"
                    value={formatPollinationType(
                      plant.pollination_type,
                      plant.pollination_type_other,
                    )}
                  />
                ) : null}
              </Section>

              {savedActivities.length > 0 ? (
                <Section title="Seasonal activities">
                  {savedActivities.map((type) => (
                    <View key={type} style={styles.activityRow}>
                      <SymbolView
                        name={ACTIVITY_SYMBOLS[type]}
                        size={18}
                        tintColor="#1b5e20"
                        style={styles.activityIcon}
                      />
                      <Text style={styles.activityLabel}>
                        {ACTIVITY_LABELS[type]}
                      </Text>
                      <Text style={styles.activityMonths}>
                        {formatMonthSummary(plant.activities[type])}
                      </Text>
                    </View>
                  ))}
                </Section>
              ) : null}

              {plant.notes ? (
                <Section title="Notes">
                  <Text style={styles.notes}>{plant.notes}</Text>
                </Section>
              ) : null}
            </ScrollView>

            <View
              style={[styles.actions, { paddingBottom: insets.bottom + 14 }]}
            >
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
    fontSize: 28,
    fontWeight: '700',
    color: '#1b2b1c',
    marginBottom: 8,
  },
  scroller: {
    flex: 1,
  },
  scroll: {
    paddingBottom: 16,
  },
  section: {
    marginTop: 18,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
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
    fontSize: 17,
    color: '#222',
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 36,
    paddingVertical: 4,
  },
  activityIcon: {
    width: 28,
  },
  activityLabel: {
    flex: 1,
    fontSize: 16,
    color: '#222',
    paddingRight: 8,
  },
  activityMonths: {
    fontSize: 15,
    color: '#1b5e20',
    fontWeight: '600',
    textAlign: 'right',
    flexShrink: 0,
  },
  notes: {
    fontSize: 16,
    color: '#222',
    lineHeight: 22,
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
