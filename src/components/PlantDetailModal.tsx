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

import { getDetailTitle, type PlantRecord } from '../domain/plant';
import {
  ACTIVITY_LABELS,
  ACTIVITY_TYPES,
  formatMonthSummary,
} from '../domain/activities';
import {
  formatPollinationType,
  isPollinationPopulated,
} from '../domain/pollination';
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
    <View style={styles.field} accessible accessibilityLabel={`${label}: ${value}`}>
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
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </Text>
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

  const showPollination =
    plant !== null &&
    isPollinationPopulated(plant.pollination_type, plant.pollination_type_other);
  const showGroup = Boolean(plant?.pollination_group?.trim());
  const showRootstock = Boolean(plant?.rootstock?.trim());
  const showNotes = Boolean(plant?.notes?.trim());
  const showOtherDetails =
    showPollination || showGroup || showRootstock || showNotes;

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
            <Text accessibilityRole="header" style={styles.heading}>
              {getDetailTitle(plant)}
            </Text>

            <ScrollView
              style={styles.scroller}
              contentContainerStyle={styles.scroll}
            >
              <Text style={styles.fieldLabel}>Planted date:</Text>
              <Text style={styles.plantedDate}>
                {plant.planted_date ?? 'Unknown'}
              </Text>

              {savedActivities.length > 0 ? (
                <Section title="Seasonal activities">
                  {savedActivities.map((type) => {
                    const months = formatMonthSummary(plant.activities[type]);
                    return (
                      <View
                        key={type}
                        style={styles.activityRow}
                        accessible
                        accessibilityLabel={`${ACTIVITY_LABELS[type]}: ${months}`}
                      >
                        <SymbolView
                          name={ACTIVITY_SYMBOLS[type]}
                          size={18}
                          tintColor="#1b5e20"
                          style={styles.activityIcon}
                          accessibilityElementsHidden
                          importantForAccessibility="no"
                        />
                        <View style={styles.activityColumn}>
                          <Text style={styles.activityLabel}>
                            {ACTIVITY_LABELS[type]}
                          </Text>
                          <Text style={styles.activityMonths}>{months}</Text>
                        </View>
                      </View>
                    );
                  })}
                </Section>
              ) : null}

              {showOtherDetails ? (
                <Section title="Other details">
                  {showPollination ? (
                    <Field
                      label="Pollination type"
                      value={formatPollinationType(
                        plant.pollination_type,
                        plant.pollination_type_other,
                      )}
                    />
                  ) : null}
                  {showGroup ? (
                    <Field
                      label="Pollination group"
                      value={plant.pollination_group ?? ''}
                    />
                  ) : null}
                  {showRootstock ? (
                    <Field label="Rootstock" value={plant.rootstock ?? ''} />
                  ) : null}
                  {showNotes ? (
                    <Field label="Notes" value={plant.notes ?? ''} />
                  ) : null}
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
  },
  heading: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
    color: '#1b2b1c',
    paddingHorizontal: 22,
    marginBottom: 10,
  },
  scroller: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 22,
    paddingBottom: 16,
  },
  section: {
    marginTop: 18,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#595959',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  field: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 13,
    color: '#595959',
    marginBottom: 2,
  },
  fieldValue: {
    fontSize: 17,
    color: '#222',
    lineHeight: 23,
  },
  plantedDate: {
    fontSize: 17,
    color: '#222',
    marginBottom: 4,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 36,
    paddingVertical: 6,
  },
  activityIcon: {
    width: 28,
    marginTop: 1,
  },
  activityColumn: {
    flex: 1,
  },
  activityLabel: {
    fontSize: 16,
    color: '#222',
  },
  activityMonths: {
    marginTop: 2,
    fontSize: 15,
    color: '#1b5e20',
    fontWeight: '600',
  },
  actions: {
    gap: 9,
    paddingTop: 8,
    paddingHorizontal: 22,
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
