import { useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  Platform,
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
import { SymbolView } from 'expo-symbols';
import * as Haptics from 'expo-haptics';

import type { PlantCandidate, PlantRecord } from '../domain/plant';
import {
  DEFAULT_POLLINATION_TYPE,
  POLLINATION_TYPES,
  type PollinationType,
} from '../domain/pollination';
import { hasIdentificationField } from '../domain/validation';
import {
  formatDisplayDate,
  formatLocalDate,
  parseLocalDate,
  todayLocalDate,
} from '../utils/dates';
import { useTheme } from '../theme/ThemeProvider';
import { useTextScale } from '../theme/useTextScale';
import {
  spacing,
  tabularNums,
  typography,
} from '../theme/tokens';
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
import Button from './ui/Button';
import Card from './ui/Card';
import ListRow from './ui/ListRow';
import ModalHeader from './ui/ModalHeader';
import ModalScreen from './ui/ModalScreen';
import SectionHeader from './ui/SectionHeader';
import SelectField from './ui/SelectField';

/** "Other" stays in the data model but is no longer offered in the form. */
const POLLINATION_OPTIONS: readonly PollinationType[] = POLLINATION_TYPES.filter(
  (option) => option !== 'Other',
);

/** A legacy "Other" value falls back to the default type. */
function normalizePollinationType(
  value: PollinationType | null | undefined,
): PollinationType {
  if (value === null || value === undefined || value === 'Other') {
    return DEFAULT_POLLINATION_TYPE;
  }
  return value;
}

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

/** Medium tap feedback for a completed save. iOS only, and never throws. */
function fireSaveHaptic() {
  if (Platform.OS !== 'ios') {
    return;
  }
  try {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    // Haptics are a nicety; a missing taptic engine must not break a save.
  }
}

export default function PlantFormModal(props: PlantFormModalProps) {
  const { mode, candidate, plant, onClose, onSave } = props;
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { colors } = theme;
  const { isAccessibilityText } = useTextScale();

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
    normalizePollinationType(plant?.pollination_type),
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
    pollination_type: normalizePollinationType(plant?.pollination_type),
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
    pollinationGroup.trim() !== initial.pollination_group.trim() ||
    notes !== initial.notes ||
    !activitiesEqual(activities, initial.activities);

  const hasPosition = candidate !== null || plant !== null;
  const today = new Date();
  const todayDate = todayLocalDate(today);
  const dateIsInFuture = plantedDate !== null && plantedDate > todayDate;
  const canSave =
    hasPosition &&
    !saving &&
    !dateIsInFuture &&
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
    if (dateIsInFuture) {
      setError('Choose today or a date in the past.');
      return;
    }
    fireSaveHaptic();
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
        // "Other" is no longer chosen in the form, so the text stays empty.
        pollination_type_other: '',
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
      // A plant cannot be planted in the future. The picker caps at today,
      // but clamp here as well so no other path can set a later date.
      setPlantedDate(
        formatLocalDate(date.getTime() > today.getTime() ? today : date),
      );
    }
  }

  function openDatePanel() {
    Keyboard.dismiss();
    setDateOpen(true);
  }

  const datePanelButtons = (
    <View style={[styles.row, isAccessibilityText && styles.rowStacked]}>
      <Button
        label="Set today"
        variant="secondary"
        size="sm"
        onPress={() => {
          setPlantedDate(todayLocalDate());
          setDateOpen(false);
        }}
        style={styles.smallButton}
      />
      <Button
        label="Clear"
        variant="neutral"
        size="sm"
        bordered
        onPress={() => {
          setPlantedDate(null);
          setDateOpen(false);
        }}
        style={styles.smallButton}
      />
      <Button
        label="Done"
        variant="primary"
        size="sm"
        onPress={() => setDateOpen(false)}
        style={styles.smallButton}
      />
    </View>
  );

  function renderDatePanel() {
    return (
      <View style={styles.flex}>
        <ModalHeader title="Planted date" onBack={() => setDateOpen(false)} />

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.dateScroll,
            isAccessibilityText && {
              paddingBottom: insets.bottom + spacing[24],
            },
          ]}
        >
          <DateTimePicker
            value={selectedDate}
            mode="date"
            display="inline"
            maximumDate={today}
            accentColor={colors.primary}
            themeVariant={theme.colorScheme}
            onChange={handleDateChange}
            style={styles.datePicker}
          />

          {/* At accessibility sizes the buttons scroll with the panel so the
              date picker keeps usable height. */}
          {isAccessibilityText ? (
            <View style={styles.datePanelButtonsInline}>
              {datePanelButtons}
            </View>
          ) : null}
        </ScrollView>

        {!isAccessibilityText ? (
          <View
            style={[
              styles.dateFooter,
              { paddingBottom: insets.bottom + spacing[12] },
            ]}
          >
            {datePanelButtons}
          </View>
        ) : null}
      </View>
    );
  }

  function renderInlineInput(options: {
    label: string;
    value: string;
    onChangeText: (text: string) => void;
    placeholder: string;
    accessibilityLabel: string;
    autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
    last?: boolean;
  }) {
    return (
      // The same 48pt row as the SelectField rows above, so every single-line
      // field in the form has one height.
      <ListRow last={options.last} style={styles.selectRow}>
        <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
          {options.label}
        </Text>
        <TextInput
          value={options.value}
          onChangeText={options.onChangeText}
          placeholder={options.placeholder}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={options.accessibilityLabel}
          autoCapitalize={options.autoCapitalize ?? 'words'}
          autoCorrect={false}
          returnKeyType="done"
          clearButtonMode="while-editing"
          editable={!saving}
          textAlign="right"
          style={[styles.inlineInput, { color: colors.textPrimary }]}
        />
      </ListRow>
    );
  }

  return (
    <ModalScreen onRequestClose={requestClose} topSpacing={spacing[8]}>
      <>
        {picker === 'category' ? (
          <View style={styles.flex}>
            <SearchablePicker
              title="Category"
              value={category}
              options={ORCHARD_CATEGORIES}
              showSearch={false}
              allowCustom={false}
              showClear={true}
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
          </View>
        ) : picker === 'pollination' ? (
          <View style={styles.flex}>
            <SearchablePicker
              title="Pollination type"
              value={pollinationType}
              options={POLLINATION_OPTIONS}
              showSearch={false}
              allowCustom={false}
              showClear={pollinationType !== DEFAULT_POLLINATION_TYPE}
              onSelect={(value) => {
                if (value === null) {
                  setPollinationType(DEFAULT_POLLINATION_TYPE);
                  setPicker(null);
                  return;
                }
                if (POLLINATION_OPTIONS.includes(value as PollinationType)) {
                  setPollinationType(value as PollinationType);
                }
                setPicker(null);
              }}
              onClose={() => setPicker(null)}
            />
          </View>
        ) : picker === 'species' ? (
          <View style={styles.flex}>
            <SearchablePicker
              title="Common name"
              value={speciesCommon}
              showSearch={true}
              allowCustom={true}
              showClear={true}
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
          </View>
        ) : dateOpen ? (
          renderDatePanel()
        ) : (
          <>
            <ModalHeader
              title={mode === 'create' ? 'Add plant' : 'Edit plant'}
              leftLabel="Cancel"
              onLeft={requestClose}
              rightLabel="Save"
              onRight={() => void save()}
              rightDisabled={!canSave}
              rightLoading={saving}
            />

            <ScrollView
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              // The keyboard shrinks the scroll view, so the focused field and
              // the text under it stay visible while the form still scrolls.
              automaticallyAdjustKeyboardInsets
              contentContainerStyle={[
                styles.form,
                { paddingBottom: insets.bottom + spacing[32] },
              ]}
            >
              {error !== null ? (
                <Text style={[styles.error, { color: colors.destructive }]}>
                  {error}
                </Text>
              ) : null}

              <SectionHeader title="Name" style={styles.sectionTitle} />
              <Card>
                <ListRow style={styles.selectRow}>
                  <SelectField
                    label="Category"
                    value={category}
                    placeholder="Choose"
                    accessibilityLabel="Category"
                    onPress={() => {
                      Keyboard.dismiss();
                      setPicker('category');
                    }}
                    style={styles.flex}
                  />
                </ListRow>
                <ListRow style={styles.selectRow}>
                  <SelectField
                    label="Common name"
                    value={speciesCommon}
                    placeholder="Choose"
                    accessibilityLabel="Common name"
                    onPress={() => {
                      Keyboard.dismiss();
                      setPicker('species');
                    }}
                    style={styles.flex}
                  />
                </ListRow>
                <ListRow last style={styles.selectRow}>
                  <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                    Variety
                  </Text>
                  <TextInput
                    value={variety}
                    onChangeText={(text) => {
                      setVariety(text);
                      setError(null);
                    }}
                    placeholder="For example: Red Delicious"
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel="Variety"
                    autoCapitalize="words"
                    autoCorrect={false}
                    returnKeyType="done"
                    clearButtonMode="while-editing"
                    editable={!saving}
                    textAlign="right"
                    style={[styles.inlineInput, { color: colors.textPrimary }]}
                  />
                </ListRow>
              </Card>
              {speciesClearedNotice !== null ? (
                <Text style={[styles.note, { color: colors.warning }]}>
                  {speciesClearedNotice}
                </Text>
              ) : null}
              <Text style={[styles.note, { color: colors.textMuted }]}>
                At least one of category, common name or variety is required.
              </Text>

              <SectionHeader
                title="Planted date"
                style={styles.sectionTitle}
              />
              <Card>
                <ListRow
                  last
                  accessibilityLabel={`Planted on ${
                    plantedDate !== null
                      ? formatDisplayDate(plantedDate)
                      : 'Unknown'
                  }`}
                  onPress={openDatePanel}
                >
                  <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                    Planted on
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[
                      styles.rowValue,
                      {
                        color:
                          plantedDate !== null
                            ? colors.textSecondary
                            : colors.textMuted,
                      },
                      tabularNums,
                    ]}
                  >
                    {plantedDate !== null
                      ? formatDisplayDate(plantedDate)
                      : 'Unknown'}
                  </Text>
                  <SymbolView
                    name="chevron.right"
                    size={14}
                    weight="semibold"
                    tintColor={colors.textMuted}
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                  />
                </ListRow>
              </Card>

              <SectionHeader
                title="Seasonal activities"
                style={styles.sectionTitle}
              />
              <Card>
                <SeasonalActivitiesSelector
                  activities={activities}
                  onChange={setActivities}
                  disabled={saving}
                />
              </Card>
              <Text style={[styles.note, { color: colors.textMuted }]}>
                Track an activity by tapping to select the month it occurs.
              </Text>

              <SectionHeader
                title="Other details"
                style={styles.sectionTitle}
              />
              <Card>
                <ListRow style={styles.selectRow}>
                  <SelectField
                    label="Pollination type"
                    value={pollinationType}
                    placeholder="Unknown"
                    accessibilityLabel="Pollination type"
                    onPress={() => {
                      Keyboard.dismiss();
                      setPicker('pollination');
                    }}
                    style={styles.flex}
                  />
                </ListRow>

                {renderInlineInput({
                  label: 'Pollination group',
                  value: pollinationGroup,
                  onChangeText: setPollinationGroup,
                  placeholder: 'For example: 1, 2, A or B',
                  accessibilityLabel: 'Pollination group',
                  autoCapitalize: 'characters',
                })}

                {renderInlineInput({
                  label: 'Rootstock',
                  value: rootstock,
                  onChangeText: setRootstock,
                  placeholder: 'For example: M9',
                  accessibilityLabel: 'Rootstock',
                })}

                <View style={styles.notesRow}>
                  <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                    Notes
                  </Text>
                  <TextInput
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Anything you want to remember"
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel="Notes"
                    multiline
                    textAlignVertical="top"
                    editable={!saving}
                    style={[styles.notesInput, { color: colors.textPrimary }]}
                  />
                </View>
              </Card>
            </ScrollView>
          </>
        )}
      </>
    </ModalScreen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  form: {
    paddingHorizontal: spacing[16],
  },
  sectionTitle: {
    marginTop: spacing[24],
  },
  selectRow: {
    paddingVertical: 0,
  },
  rowLabel: {
    ...typography.body,
    flexShrink: 0,
    marginRight: spacing[12],
  },
  rowValue: {
    flex: 1,
    ...typography.body,
    textAlign: 'right',
    marginRight: spacing[8],
  },
  inlineInput: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 0,
    ...typography.body,
  },
  note: {
    ...typography.footnote,
    marginTop: spacing[8],
    marginLeft: spacing[4],
    marginRight: spacing[4],
  },
  error: {
    ...typography.subhead,
    marginTop: spacing[16],
    marginBottom: spacing[8],
    textAlign: 'center',
  },
  notesRow: {
    paddingHorizontal: spacing[16],
    paddingTop: spacing[12],
    paddingBottom: spacing[12],
  },
  notesInput: {
    minHeight: 112,
    marginTop: spacing[8],
    paddingTop: spacing[12],
    paddingBottom: spacing[12],
    ...typography.body,
  },
  dateScroll: {
    paddingBottom: spacing[8],
  },
  datePicker: {
    alignSelf: 'center',
  },
  datePanelButtonsInline: {
    marginTop: spacing[16],
    paddingHorizontal: spacing[16],
  },
  dateFooter: {
    paddingTop: spacing[8],
    paddingHorizontal: spacing[16],
  },
  row: {
    flexDirection: 'row',
    gap: spacing[8],
  },
  rowStacked: {
    flexDirection: 'column',
  },
  smallButton: {
    flex: 1,
  },
});
