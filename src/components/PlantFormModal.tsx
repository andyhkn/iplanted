import { useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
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
import {
  formatLocalDate,
  parseLocalDate,
  todayLocalDate,
} from '../utils/dates';
import { useTheme } from '../theme/ThemeProvider';
import { useTextScale } from '../theme/useTextScale';
import {
  radii,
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
import ModalHeader from './ui/ModalHeader';
import ModalScreen from './ui/ModalScreen';
import SectionHeader from './ui/SectionHeader';
import SelectField from './ui/SelectField';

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

export default function PlantFormModal(props: PlantFormModalProps) {
  const { mode, candidate, plant, onClose, onSave } = props;
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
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

  const [picker, setPicker] = useState<
    'category' | 'species' | 'pollination' | 'pollinationOther' | null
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

  const dateButtons = (
    <View style={[styles.row, isAccessibilityText && styles.rowStacked]}>
      <Button
        label="Set Today"
        variant="secondary"
        size="sm"
        onPress={() => setPlantedDate(todayLocalDate())}
        style={styles.smallButton}
      />
      <Button
        label="Choose Date"
        variant="secondary"
        size="sm"
        onPress={() => {
          Keyboard.dismiss();
          setDateOpen(true);
        }}
        style={styles.smallButton}
      />
      {plantedDate !== null ? (
        <Button
          label="Clear"
          variant="neutral"
          size="sm"
          bordered
          onPress={() => setPlantedDate(null)}
          style={styles.smallButton}
        />
      ) : null}
    </View>
  );

  const datePanelButtons = (
    <View
      style={[
        styles.row,
        styles.datePanelButtons,
        isAccessibilityText && styles.rowStacked,
      ]}
    >
      <Button
        label="Set Today"
        variant="secondary"
        size="sm"
        onPress={() => setPlantedDate(todayLocalDate())}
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
      <View style={styles.panel}>
        <ModalHeader
          title="Planted date"
          onBack={() => setDateOpen(false)}
          style={styles.headerSpacer}
        />

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.dateScroll,
            isAccessibilityText && {
              paddingBottom: insets.bottom + spacing[20],
            },
          ]}
        >
          <DateTimePicker
            value={selectedDate}
            mode="date"
            display="inline"
            onChange={handleDateChange}
            style={styles.datePicker}
          />

          <Text style={[styles.selectedDate, { color: colors.textPrimary }]}>
            {plantedDate !== null ? plantedDate : 'Unknown'}
          </Text>

          {/* At accessibility sizes the buttons scroll with the panel so the
              date picker keeps usable height. */}
          {isAccessibilityText ? datePanelButtons : null}
        </ScrollView>

        {!isAccessibilityText ? (
          <View style={{ paddingBottom: insets.bottom + spacing[14] }}>
            {datePanelButtons}
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <ModalScreen onRequestClose={requestClose} topSpacing={spacing[8]}>
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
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
        ) : picker === 'pollinationOther' ? (
          <View style={styles.flex}>
            <SearchablePicker
              title="Pollination type"
              value="Other"
              options={[]}
              showSearch={false}
              allowCustom={false}
              showClear={false}
              startInCustom
              allowEmptyCustom
              customValue={pollinationTypeOther}
              customPlaceholder="For example: Needs a pear nearby"
              customHint="This description is saved with the Other pollination type. You can leave it blank."
              customConfirmLabel="Save description"
              onSelect={(value) => {
                setPollinationType('Other');
                setPollinationTypeOther(value ?? '');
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
              options={POLLINATION_TYPES}
              showSearch={false}
              allowCustom={false}
              showClear={pollinationType !== DEFAULT_POLLINATION_TYPE}
              onSelect={(value) => {
                if (value === null) {
                  setPollinationType(DEFAULT_POLLINATION_TYPE);
                  setPollinationTypeOther('');
                  setPicker(null);
                  return;
                }
                if (value === 'Other') {
                  setPollinationType('Other');
                  setPicker('pollinationOther');
                  return;
                }
                if (POLLINATION_TYPES.includes(value as PollinationType)) {
                  setPollinationType(value as PollinationType);
                  setPollinationTypeOther('');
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
          <View style={styles.flex}>{renderDatePanel()}</View>
        ) : (
          <>
            <ModalHeader
              title={mode === 'create' ? 'Add plant' : 'Edit plant'}
              style={styles.headerSpacer}
            />

            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.form}
            >
              <SectionHeader title="Name" style={styles.sectionTitle} />

              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Category
              </Text>
              <SelectField
                value={category}
                placeholder="Choose a category"
                accessibilityLabel="Category"
                onPress={() => {
                  Keyboard.dismiss();
                  setPicker('category');
                }}
              />

              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Common name
              </Text>
              <SelectField
                value={speciesCommon}
                placeholder="Choose a common name"
                accessibilityLabel="Common name"
                onPress={() => {
                  Keyboard.dismiss();
                  setPicker('species');
                }}
              />
              {speciesClearedNotice !== null ? (
                <Text style={[styles.notice, { color: colors.warningText }]}>
                  {speciesClearedNotice}
                </Text>
              ) : null}

              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Variety
              </Text>
              <TextInput
                value={variety}
                onChangeText={(text) => {
                  setVariety(text);
                  setError(null);
                }}
                placeholder="For example: Braeburn"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Variety"
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="done"
                clearButtonMode="while-editing"
                editable={!saving}
                style={[
                  styles.input,
                  { borderColor: colors.borderInput, color: colors.textPrimary },
                ]}
              />
              <Text style={[styles.hint, { color: colors.textMuted }]}>
                At least one of category, common name or variety is required.
              </Text>

              <SectionHeader
                title="Planted date"
                style={styles.sectionTitle}
              />
              <View
                style={[
                  styles.dateRow,
                  {
                    borderColor: colors.borderControl,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.dateValue,
                    { color: colors.textPrimary },
                    tabularNums,
                  ]}
                >
                  {plantedDate !== null ? plantedDate : 'Unknown'}
                </Text>
              </View>
              <View style={styles.dateButtonsWrap}>{dateButtons}</View>

              <SectionHeader
                title="Seasonal activities"
                style={styles.sectionTitle}
              />
              <Text style={[styles.hint, { color: colors.textMuted }]}>
                Track an activity by tapping to select the month it occurs.
              </Text>
              <View style={styles.activities}>
                <SeasonalActivitiesSelector
                  activities={activities}
                  onChange={setActivities}
                  disabled={saving}
                />
              </View>

              <SectionHeader
                title="Other details"
                style={styles.sectionTitle}
              />

              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Pollination type
              </Text>
              <SelectField
                value={pollinationType}
                placeholder="Unknown"
                showChange
                accessibilityLabel="Pollination type"
                onPress={() => {
                  Keyboard.dismiss();
                  setPicker('pollination');
                }}
              />

              {pollinationType === 'Other' ? (
                <>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>
                    Other pollination description
                  </Text>
                  <TextInput
                    value={pollinationTypeOther}
                    onChangeText={setPollinationTypeOther}
                    placeholder="For example: Needs a pear nearby"
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel="Other pollination description"
                    autoCapitalize="sentences"
                    autoCorrect={false}
                    returnKeyType="done"
                    clearButtonMode="while-editing"
                    editable={!saving}
                    style={[
                      styles.input,
                      {
                        borderColor: colors.borderInput,
                        color: colors.textPrimary,
                      },
                    ]}
                  />
                </>
              ) : null}

              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Pollination group
              </Text>
              <TextInput
                value={pollinationGroup}
                onChangeText={setPollinationGroup}
                placeholder="For example: 1, 2, A or B"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Pollination group"
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="done"
                clearButtonMode="while-editing"
                editable={!saving}
                style={[
                  styles.input,
                  { borderColor: colors.borderInput, color: colors.textPrimary },
                ]}
              />

              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Rootstock
              </Text>
              <TextInput
                value={rootstock}
                onChangeText={setRootstock}
                placeholder="For example: M9"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Rootstock"
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="done"
                clearButtonMode="while-editing"
                editable={!saving}
                style={[
                  styles.input,
                  { borderColor: colors.borderInput, color: colors.textPrimary },
                ]}
              />

              <Text style={[styles.label, { color: colors.textSecondary }]}>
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
                style={[
                  styles.input,
                  styles.multiline,
                  { borderColor: colors.borderInput, color: colors.textPrimary },
                ]}
              />
            </ScrollView>

            <View
              style={[
                styles.footer,
                { borderTopColor: colors.borderDivider },
                { paddingBottom: insets.bottom + spacing[14] },
              ]}
            >
              {error !== null ? (
                <Text style={[styles.error, { color: colors.destructive }]}>
                  {error}
                </Text>
              ) : null}
              <View
                style={[
                  styles.footerRow,
                  isAccessibilityText && styles.rowStacked,
                ]}
              >
                <Button
                  label="Cancel"
                  variant="neutral"
                  size="lg"
                  disabled={saving}
                  onPress={requestClose}
                  style={styles.saveButton}
                />
                <Button
                  label={mode === 'create' ? 'Save plant' : 'Save changes'}
                  variant="primary"
                  size="lg"
                  loading={saving}
                  disabled={!canSave}
                  onPress={() => void save()}
                  style={styles.saveButton}
                />
              </View>
            </View>
          </>
        )}
      </KeyboardAvoidingView>
    </ModalScreen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  panel: {
    flex: 1,
  },
  headerSpacer: {
    marginBottom: spacing[8],
  },
  form: {
    paddingHorizontal: spacing[20],
    paddingBottom: spacing[16],
  },
  label: {
    ...typography.bodySmallStrong,
    marginTop: spacing[14],
    marginBottom: spacing[6],
  },
  hint: {
    ...typography.footnote,
    marginTop: spacing[6],
  },
  notice: {
    ...typography.footnote,
    marginTop: spacing[6],
  },
  sectionTitle: {
    marginTop: spacing[24],
  },
  activities: {
    marginTop: spacing[10],
  },
  dateScroll: {
    paddingBottom: spacing[8],
  },
  dateButtonsWrap: {
    marginTop: spacing[8],
  },
  datePanelButtons: {
    marginTop: spacing[8],
    paddingHorizontal: spacing[20],
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radii[10],
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
    ...typography.bodyLarge,
  },
  multiline: {
    minHeight: 110,
    paddingTop: spacing[12],
    paddingBottom: spacing[12],
  },
  dateRow: {
    minHeight: 48,
    marginTop: spacing[12],
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radii[10],
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
  },
  dateValue: {
    ...typography.bodyLarge,
  },
  datePicker: {
    alignSelf: 'center',
  },
  selectedDate: {
    ...typography.body,
    textAlign: 'center',
    marginVertical: spacing[10],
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
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing[10],
    paddingHorizontal: spacing[20],
  },
  error: {
    ...typography.small,
    marginBottom: spacing[8],
    textAlign: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    gap: spacing[10],
  },
  saveButton: {
    flex: 1,
  },
});
