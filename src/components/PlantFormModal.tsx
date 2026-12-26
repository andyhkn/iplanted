import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';

import type { PlantCandidate, PlantRecord } from '../domain/plant';
import {
  DEFAULT_POLLINATION_TYPE,
  POLLINATION_TYPES,
  type PollinationType,
} from '../domain/pollination';
import { hasIdentificationField } from '../domain/validation';
import { formatLocalDate, parseLocalDate, todayLocalDate } from '../utils/dates';
import { useReduceMotion } from '../hooks/useReduceMotion';
import {
  COMMON_SPECIES,
  ORCHARD_CATEGORIES,
  findCategoryForSpecies,
  getSpeciesForCategory,
  isSpeciesConsistentWithCategory,
} from '../domain/taxonomy';
import {
  activitiesEqual,
  normalizeActivities,
  type PlantActivities,
} from '../domain/activities';
import SearchablePicker from './SearchablePicker';
import SeasonalActivitiesSelector from './SeasonalActivitiesSelector';

export interface PlantFormValues {
  category: string | null;
  species_common: string | null;
  variety: string;
  planted_date: string | null;
  rootstock: string;
  pollination_type: PollinationType;
  pollination_type_other: string;
  pollination_group: string;
  notes: string;
  activities: PlantActivities;
}

export interface PlantFormModalProps {
  mode: 'create' | 'edit';
  candidate: PlantCandidate | null;
  plant: PlantRecord | null;
  onClose: () => void;
  onSave: (values: PlantFormValues) => Promise<void>;
}

function positionText(
  candidate: PlantCandidate | null,
  plant: PlantRecord | null,
): string {
  const latitude = candidate?.latitude ?? plant?.latitude;
  const longitude = candidate?.longitude ?? plant?.longitude;
  const source = candidate?.location_source ?? plant?.location_source;
  const accuracy = candidate?.accuracy_m ?? plant?.accuracy_m ?? null;

  if (latitude === undefined || longitude === undefined) {
    return 'No map position';
  }

  const sourceText =
    source === 'gps'
      ? `GPS${accuracy !== null ? `, about ${Math.round(accuracy)} m` : ''}`
      : 'Manual';
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)} - ${sourceText}`;
}

export default function PlantFormModal(props: PlantFormModalProps) {
  const { mode, candidate, plant, onClose, onSave } = props;
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  const [category, setCategory] = useState<string | null>(
    plant?.category ?? null,
  );
  const [speciesCommon, setSpeciesCommon] = useState<string | null>(
    plant?.species_common ?? null,
  );
  const [variety, setVariety] = useState(plant?.variety ?? '');
  const [plantedDate, setPlantedDate] = useState<string | null>(
    plant?.planted_date ?? null,
  );
  const [rootstock, setRootstock] = useState(plant?.rootstock ?? '');
  const [pollinationType, setPollinationType] = useState<PollinationType>(
    plant?.pollination_type ?? DEFAULT_POLLINATION_TYPE,
  );
  const [pollinationTypeOther, setPollinationTypeOther] = useState(
    plant?.pollination_type_other ?? '',
  );
  const [pollinationGroup, setPollinationGroup] = useState(
    plant?.pollination_group ?? '',
  );
  const [notes, setNotes] = useState(plant?.notes ?? '');
  const [activities, setActivities] = useState<PlantActivities>(() =>
    normalizeActivities(plant?.activities),
  );
  const [speciesClearedNotice, setSpeciesClearedNotice] = useState<
    string | null
  >(null);

  const [detailsOpen, setDetailsOpen] = useState(
    Boolean(
      plant?.rootstock ||
        plant?.pollination_group ||
        plant?.pollination_type_other ||
        plant?.notes,
    ),
  );
  const [picker, setPicker] = useState<
    'category' | 'species' | 'pollination' | null
  >(null);
  const [dateOpen, setDateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initial = useRef({
    category: plant?.category ?? null,
    species_common: plant?.species_common ?? null,
    variety: plant?.variety ?? '',
    planted_date: plant?.planted_date ?? null,
    rootstock: plant?.rootstock ?? '',
    pollination_type: plant?.pollination_type ?? DEFAULT_POLLINATION_TYPE,
    pollination_type_other: plant?.pollination_type_other ?? '',
    pollination_group: plant?.pollination_group ?? '',
    notes: plant?.notes ?? '',
    activities: normalizeActivities(plant?.activities),
  }).current;

  const dirty =
    category !== initial.category ||
    speciesCommon !== initial.species_common ||
    variety !== initial.variety ||
    plantedDate !== initial.planted_date ||
    rootstock !== initial.rootstock ||
    pollinationType !== initial.pollination_type ||
    pollinationTypeOther.trim() !== initial.pollination_type_other.trim() ||
    pollinationGroup.trim() !== initial.pollination_group.trim() ||
    notes !== initial.notes ||
    !activitiesEqual(activities, initial.activities);

  const hasPosition = candidate !== null || plant !== null;
  const canSave =
    hasPosition &&
    !saving &&
    hasIdentificationField(category, speciesCommon, variety);

  const selectedDate =
    plantedDate !== null
      ? (parseLocalDate(plantedDate) ?? new Date())
      : new Date();

  function requestClose() {
    if (saving) {
      return;
    }
    if (!dirty) {
      onClose();
      return;
    }
    Alert.alert(
      'Discard changes?',
      'Your changes to this plant will be lost.',
      [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: onClose },
      ],
    );
  }

  async function save() {
    if (!canSave) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        category,
        species_common: speciesCommon,
        variety: variety.trim(),
        planted_date: plantedDate,
        rootstock,
        pollination_type: pollinationType,
        pollination_type_other:
          pollinationType === 'Other' ? pollinationTypeOther : '',
        pollination_group: pollinationGroup,
        notes,
        activities,
      });
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Could not save this plant. Your values are still here.',
      );
      setSaving(false);
    }
  }

  function handleDateChange(_event: DateTimePickerEvent, date?: Date) {
    if (date) {
      setPlantedDate(formatLocalDate(date));
    }
  }

  function renderDatePanel() {
    return (
      <View style={styles.panel}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setDateOpen(false)}
            style={styles.headerButton}
          >
            <Text style={styles.headerButtonText}>Back</Text>
          </Pressable>
          <Text style={styles.heading}>Planted date</Text>
          <View style={styles.headerButton} />
        </View>

        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="inline"
          onChange={handleDateChange}
          style={styles.datePicker}
        />

        <Text style={styles.selectedDate}>
          {plantedDate !== null ? plantedDate : 'Unknown'}
        </Text>

        <View style={[styles.row, { marginBottom: insets.bottom + 14 }]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setPlantedDate(todayLocalDate())}
            style={({ pressed }) => [
              styles.smallButton,
              styles.secondary,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.secondaryText}>Set Today</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setPlantedDate(null);
              setDateOpen(false);
            }}
            style={({ pressed }) => [
              styles.smallButton,
              styles.cancel,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.cancelText}>Clear</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setDateOpen(false)}
            style={({ pressed }) => [
              styles.smallButton,
              styles.primary,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.primaryText}>Done</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <Modal
      visible
      animationType={reduceMotion ? 'none' : 'slide'}
      presentationStyle="fullScreen"
      onRequestClose={requestClose}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
          {picker === 'category' ? (
            <SearchablePicker
              title="Category"
              value={category}
              options={ORCHARD_CATEGORIES}
              onSelect={(value) => {
                setCategory(value);
                if (!isSpeciesConsistentWithCategory(value, speciesCommon)) {
                  setSpeciesCommon(null);
                  setSpeciesClearedNotice(
                    speciesCommon !== null
                      ? `Cleared ${
                          speciesCommon.trim()
                        } because it belongs under ${findCategoryForSpecies(
                          speciesCommon,
                        ) ?? 'another category'}.`
                      : null,
                  );
                } else {
                  setSpeciesClearedNotice(null);
                }
                setPicker(null);
              }}
              onClose={() => setPicker(null)}
            />
          ) : picker === 'pollination' ? (
            <SearchablePicker
              title="Pollination type"
              value={pollinationType}
              options={POLLINATION_TYPES}
              onSelect={(value) => {
                if (value === null) {
                  setPollinationType(DEFAULT_POLLINATION_TYPE);
                } else if (POLLINATION_TYPES.includes(value as PollinationType)) {
                  setPollinationType(value as PollinationType);
                }
                setPicker(null);
              }}
              onClose={() => setPicker(null)}
            />
          ) : picker === 'species' ? (
            <SearchablePicker
              title="Common species"
              value={speciesCommon}
              options={
                category !== null
                  ? getSpeciesForCategory(category)
                  : COMMON_SPECIES
              }
              onSelect={(value) => {
                setSpeciesCommon(value);
                setSpeciesClearedNotice(null);
                if (value !== null && category === null) {
                  const matchingCategory = findCategoryForSpecies(value);
                  if (matchingCategory !== null) {
                    setCategory(matchingCategory);
                  }
                }
                setPicker(null);
              }}
              onClose={() => setPicker(null)}
            />
          ) : dateOpen ? (
            renderDatePanel()
          ) : (
            <>
              <View style={styles.header}>
                <Pressable
                  accessibilityRole="button"
                  onPress={requestClose}
                  style={styles.headerButton}
                >
                  <Text style={styles.headerButtonText}>Back</Text>
                </Pressable>
                <Text style={styles.heading}>
                  {mode === 'create' ? 'Add plant' : 'Edit plant'}
                </Text>
                <View style={styles.headerButton} />
              </View>

              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.form}
              >
                <Text style={styles.positionLabel}>Map position</Text>
                <Text style={styles.position}>{positionText(candidate, plant)}</Text>

                <Text style={styles.label}>Category</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    Keyboard.dismiss();
                    setPicker('category');
                  }}
                  style={({ pressed }) => [
                    styles.selectButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={
                      category !== null ? styles.valueText : styles.placeholder
                    }
                  >
                    {category ?? 'Choose a category'}
                  </Text>
                  <Text style={styles.changeText}>Change</Text>
                </Pressable>

                <Text style={styles.label}>Common species</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    Keyboard.dismiss();
                    setPicker('species');
                  }}
                  style={({ pressed }) => [
                    styles.selectButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={
                      speciesCommon !== null
                        ? styles.valueText
                        : styles.placeholder
                    }
                  >
                    {speciesCommon ?? 'Choose a common species'}
                  </Text>
                  <Text style={styles.changeText}>Change</Text>
                </Pressable>
                {speciesClearedNotice !== null ? (
                  <Text style={styles.notice}>{speciesClearedNotice}</Text>
                ) : null}

                <Text style={styles.label}>Variety</Text>
                <TextInput
                  value={variety}
                  onChangeText={(text) => {
                    setVariety(text);
                    setError(null);
                  }}
                  placeholder="For example: Braeburn"
                  accessibilityLabel="Variety"
                  autoCapitalize="words"
                  autoCorrect={false}
                  editable={!saving}
                  style={styles.input}
                />
                <Text style={styles.hint}>
                  At least one of category, common species or variety is
                  required.
                </Text>

                <Text style={styles.label}>Planted date</Text>
                <View style={styles.dateRow}>
                  <Text style={styles.dateValue}>
                    {plantedDate !== null ? plantedDate : 'Unknown'}
                  </Text>
                </View>
                <View style={styles.row}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setPlantedDate(todayLocalDate())}
                    style={({ pressed }) => [
                      styles.smallButton,
                      styles.secondary,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.secondaryText}>Set Today</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      Keyboard.dismiss();
                      setDateOpen(true);
                    }}
                    style={({ pressed }) => [
                      styles.smallButton,
                      styles.secondary,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.secondaryText}>Choose Date</Text>
                  </Pressable>
                  {plantedDate !== null ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setPlantedDate(null)}
                      style={({ pressed }) => [
                        styles.smallButton,
                        styles.cancel,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.cancelText}>Clear</Text>
                    </Pressable>
                  ) : null}
                </View>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => setDetailsOpen((open) => !open)}
                  style={({ pressed }) => [
                    styles.detailsToggle,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.detailsTitle}>Optional details</Text>
                  <Text style={styles.detailsAction}>
                    {detailsOpen ? 'Hide' : 'Show'}
                  </Text>
                </Pressable>

                {detailsOpen ? (
                  <>
                    <Text style={styles.label}>Rootstock</Text>
                    <TextInput
                      value={rootstock}
                      onChangeText={setRootstock}
                      placeholder="For example: M9"
                      accessibilityLabel="Rootstock"
                      autoCapitalize="words"
                      autoCorrect={false}
                      editable={!saving}
                      style={styles.input}
                    />

                    <Text style={styles.label}>Pollination type</Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        Keyboard.dismiss();
                        setPicker('pollination');
                      }}
                      style={({ pressed }) => [
                        styles.selectButton,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.valueText}>{pollinationType}</Text>
                      <Text style={styles.changeText}>Change</Text>
                    </Pressable>

                    {pollinationType === 'Other' ? (
                      <>
                        <Text style={styles.label}>
                          Other pollination description
                        </Text>
                        <TextInput
                          value={pollinationTypeOther}
                          onChangeText={setPollinationTypeOther}
                          placeholder="For example: Needs a pear nearby"
                          accessibilityLabel="Other pollination description"
                          autoCapitalize="sentences"
                          autoCorrect={false}
                          editable={!saving}
                          style={styles.input}
                        />
                      </>
                    ) : null}

                    <Text style={styles.label}>Pollination group</Text>
                    <TextInput
                      value={pollinationGroup}
                      onChangeText={setPollinationGroup}
                      placeholder="For example: 1, 2, A or B"
                      accessibilityLabel="Pollination group"
                      autoCapitalize="characters"
                      autoCorrect={false}
                      editable={!saving}
                      style={styles.input}
                    />

                    <Text style={styles.label}>Notes</Text>
                    <TextInput
                      value={notes}
                      onChangeText={setNotes}
                      placeholder="Anything you want to remember"
                      accessibilityLabel="Notes"
                      multiline
                      textAlignVertical="top"
                      editable={!saving}
                      style={[styles.input, styles.multiline]}
                    />
                  </>
                ) : null}

                <Text style={styles.sectionTitle}>Seasonal activities</Text>
                <Text style={styles.hint}>
                  Tap an activity to choose its months. Months with no selection
                  show None.
                </Text>
                <View style={styles.activities}>
                  <SeasonalActivitiesSelector
                    activities={activities}
                    onChange={setActivities}
                    disabled={saving}
                  />
                </View>
              </ScrollView>

              <View
                style={[
                  styles.footer,
                  { paddingBottom: insets.bottom + 14 },
                ]}
              >
                {error !== null ? <Text style={styles.error}>{error}</Text> : null}
                <Pressable
                  accessibilityRole="button"
                  disabled={!canSave}
                  onPress={() => void save()}
                  style={({ pressed }) => [
                    styles.saveButton,
                    styles.primary,
                    (!canSave || pressed) && styles.pressed,
                  ]}
                >
                  {saving ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.primaryText}>
                      {mode === 'create' ? 'Save Plant' : 'Save Changes'}
                    </Text>
                  )}
                </Pressable>
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 20,
  },
  panel: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerButton: {
    minWidth: 64,
    minHeight: 44,
    justifyContent: 'center',
  },
  headerButtonText: {
    fontSize: 16,
    color: '#1b5e20',
    fontWeight: '600',
  },
  heading: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: '#1b2b1c',
    textAlign: 'center',
  },
  form: {
    paddingBottom: 16,
  },
  positionLabel: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
  },
  position: {
    fontSize: 15,
    color: '#222',
    marginBottom: 10,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#222',
    marginTop: 16,
    marginBottom: 6,
  },
  hint: {
    fontSize: 13,
    color: '#666',
    marginTop: 6,
  },
  notice: {
    fontSize: 13,
    color: '#8a5300',
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1b2b1c',
    marginTop: 26,
  },
  activities: {
    marginTop: 10,
  },
  selectButton: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#9a9a9a',
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  valueText: {
    flex: 1,
    fontSize: 17,
    color: '#111',
  },
  placeholder: {
    flex: 1,
    fontSize: 17,
    color: '#8a8a8a',
  },
  changeText: {
    fontSize: 14,
    color: '#1b5e20',
    fontWeight: '600',
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#9a9a9a',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 17,
    color: '#111',
  },
  multiline: {
    minHeight: 110,
    paddingTop: 12,
  },
  dateRow: {
    minHeight: 48,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#c4c4c4',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#f7f7f7',
  },
  dateValue: {
    fontSize: 17,
    color: '#111',
  },
  datePicker: {
    alignSelf: 'center',
  },
  selectedDate: {
    fontSize: 16,
    textAlign: 'center',
    color: '#222',
    marginVertical: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  smallButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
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
    fontSize: 14,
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
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  detailsToggle: {
    minHeight: 48,
    marginTop: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#d6d6d6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#222',
  },
  detailsAction: {
    fontSize: 15,
    color: '#1b5e20',
    fontWeight: '600',
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#d6d6d6',
    paddingTop: 10,
    paddingBottom: 14,
  },
  error: {
    fontSize: 14,
    color: '#a11414',
    marginBottom: 8,
    textAlign: 'center',
  },
  saveButton: {
    minHeight: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
