import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import {
  ACTIVITY_LABELS,
  ACTIVITY_TYPES,
  MONTH_SHORT_LABELS,
  type ActivityType,
} from '../domain/activities';
import {
  cloneExploreFilter,
  createExploreFilter,
  exploreFiltersEqual,
  filterPlants,
  isExploreFilterActive,
  getExploreSpeciesOptions,
  resolveFilterMonth,
  type ExploreFilter,
  type MonthChoice,
} from '../domain/exploreFilter';
import type { PlantRecord } from '../domain/plant';
import { ORCHARD_CATEGORIES } from '../domain/taxonomy';
import { useTheme } from '../theme/ThemeProvider';
import { useTextScale } from '../theme/useTextScale';
import {
  PRESSED_OPACITY,
  radii,
  spacing,
  typography,
} from '../theme/tokens';
import { ACTIVITY_SYMBOLS } from './activitySymbols';
import Button from './ui/Button';
import ListRow from './ui/ListRow';
import ModalHeader from './ui/ModalHeader';
import ModalScreen from './ui/ModalScreen';
import SectionHeader from './ui/SectionHeader';
import SelectField from './ui/SelectField';

export interface ExploreModalProps {
  /** The filter that is applied to the map right now. */
  filter: ExploreFilter;
  plants: readonly PlantRecord[];
  onApply: (filter: ExploreFilter) => void;
  onClose: () => void;
}

function monthLabel(month: number): string {
  return MONTH_SHORT_LABELS[month - 1] ?? '';
}

export default function ExploreModal(props: ExploreModalProps) {
  const { filter, plants, onApply, onClose } = props;
  const insets = useSafeAreaInsets();
  const { colors, overlay } = useTheme();
  const { isLargeText, isAccessibilityText, isXXLText } = useTextScale();

  const [draft, setDraft] = useState<ExploreFilter>(() =>
    cloneExploreFilter(filter),
  );
  const [speciesOpen, setSpeciesOpen] = useState(false);

  const speciesOptions = getExploreSpeciesOptions(draft.category, plants);
  const matchCount = filterPlants(plants, draft).length;
  const totalCount = plants.length;
  const thisLabel = monthLabel(
    resolveFilterMonth({ ...draft, monthChoice: 'this' }),
  );
  const nextLabel = monthLabel(
    resolveFilterMonth({ ...draft, monthChoice: 'next' }),
  );
  const activeMonthLabel =
    draft.monthChoice === 'next' ? nextLabel : thisLabel;
  const seasonalHint =
    draft.monthChoice === null
      ? draft.activities.length === 0
        ? null
        : 'Showing plants with any chosen activity, in any month.'
      : draft.activities.length === 0
        ? `Showing plants with any activity in ${activeMonthLabel}.`
        : `Showing plants with any chosen activity in ${activeMonthLabel}.`;
  const changed = !exploreFiltersEqual(draft, filter);
  const filtered = isExploreFilterActive(draft);

  const cellWidth: StyleProp<ViewStyle> = isXXLText
    ? styles.cellFull
    : isLargeText
      ? styles.cellHalf
      : styles.cellThird;

  function chooseCategory(category: string | null) {
    setDraft((current) => {
      const next: ExploreFilter = { ...current, category };
      const options = getExploreSpeciesOptions(category, plants);
      const stillValid =
        current.speciesCommon !== null &&
        options.some(
          (option) =>
            option.toLowerCase() === current.speciesCommon?.toLowerCase(),
        );
      if (!stillValid) {
        next.speciesCommon = null;
      }
      return next;
    });
    setSpeciesOpen(false);
  }

  function chooseSpecies(speciesCommon: string | null) {
    setDraft((current) => ({ ...current, speciesCommon }));
    setSpeciesOpen(false);
  }

  function chooseMonth(choice: 'this' | 'next') {
    setDraft((current) => ({
      ...current,
      monthChoice:
        current.monthChoice === choice ? null : (choice as MonthChoice),
    }));
  }

  function toggleActivity(type: ActivityType) {
    setDraft((current) => {
      const has = current.activities.includes(type);
      return {
        ...current,
        activities: has
          ? current.activities.filter((value) => value !== type)
          : ACTIVITY_TYPES.filter(
              (value) => value === type || current.activities.includes(value),
            ),
      };
    });
  }

  function clearDraft() {
    setDraft(createExploreFilter());
    setSpeciesOpen(false);
  }

  return (
    <ModalScreen onRequestClose={onClose} topSpacing={spacing[8]}>
      <ModalHeader title="Explore" style={styles.headerSpacer} />

      {speciesOpen ? (
        <View style={styles.flex}>
          <ModalHeader
            title="Common name"
            onBack={() => setSpeciesOpen(false)}
            style={styles.headerSpacer}
          />

          <ScrollView
            contentContainerStyle={[
              styles.speciesList,
              { paddingBottom: insets.bottom + spacing[30] },
            ]}
          >
            <ListRow
              selected={draft.speciesCommon === null}
              accessibilityState={{ selected: draft.speciesCommon === null }}
              onPress={() => chooseSpecies(null)}
              style={styles.speciesRow}
            >
              <Text style={[styles.pickerRowText, { color: colors.textPrimary }]}>
                All
              </Text>
              {draft.speciesCommon === null ? (
                <Text style={[styles.tick, { color: colors.primary }]}>
                  Selected
                </Text>
              ) : null}
            </ListRow>
            {speciesOptions.map((option) => {
              const selected =
                draft.speciesCommon !== null &&
                draft.speciesCommon.toLowerCase() === option.toLowerCase();
              return (
                <ListRow
                  key={option}
                  selected={selected}
                  accessibilityState={{ selected }}
                  onPress={() => chooseSpecies(option)}
                  style={styles.speciesRow}
                >
                  <Text
                    style={[styles.pickerRowText, { color: colors.textPrimary }]}
                  >
                    {option}
                  </Text>
                  {selected ? (
                    <Text style={[styles.tick, { color: colors.primary }]}>
                      Selected
                    </Text>
                  ) : null}
                </ListRow>
              );
            })}
            {speciesOptions.length === 0 ? (
              <Text style={[styles.empty, { color: colors.textMuted }]}>
                No common names for this category yet.
              </Text>
            ) : null}
          </ScrollView>
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.body}>
            <SectionHeader title="Find plants" style={styles.sectionTitle} />

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              By category
            </Text>

            <View style={styles.chipRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: draft.category === null }}
                onPress={() => chooseCategory(null)}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    borderColor: colors.borderControl,
                    backgroundColor: colors.surfaceSubtle,
                  },
                  draft.category === null && {
                    backgroundColor: colors.primary,
                    borderColor: colors.primary,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: colors.textPrimary },
                    draft.category === null && { color: overlay.onDark },
                  ]}
                >
                  All
                </Text>
              </Pressable>
              {ORCHARD_CATEGORIES.map((category) => {
                const selected =
                  draft.category !== null &&
                  draft.category.toLowerCase() === category.toLowerCase();
                return (
                  <Pressable
                    key={category}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => chooseCategory(category)}
                    style={({ pressed }) => [
                      styles.chip,
                      {
                        borderColor: colors.borderControl,
                        backgroundColor: colors.surfaceSubtle,
                      },
                      selected && {
                        backgroundColor: colors.primary,
                        borderColor: colors.primary,
                      },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: colors.textPrimary },
                        selected && { color: overlay.onDark },
                      ]}
                    >
                      {category}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              By name
            </Text>

            <SelectField
              value={draft.speciesCommon}
              placeholder="All"
              accessibilityLabel="Filter by common name"
              onPress={() => setSpeciesOpen(true)}
              style={styles.selectField}
            />

            <SectionHeader
              title="Seasonal activities"
              style={styles.sectionTitle}
            />

            <View
              style={[
                styles.segmented,
                isAccessibilityText && styles.segmentedStacked,
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: draft.monthChoice === 'this' }}
                onPress={() => chooseMonth('this')}
                style={({ pressed }) => [
                  styles.segment,
                  {
                    borderColor: colors.borderControl,
                    backgroundColor: colors.surfaceSubtle,
                  },
                  draft.monthChoice === 'this' && {
                    backgroundColor: colors.primary,
                    borderColor: colors.primary,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: colors.textPrimary },
                    draft.monthChoice === 'this' && { color: overlay.onDark },
                  ]}
                >
                  {`This month (${thisLabel})`}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: draft.monthChoice === 'next' }}
                onPress={() => chooseMonth('next')}
                style={({ pressed }) => [
                  styles.segment,
                  {
                    borderColor: colors.borderControl,
                    backgroundColor: colors.surfaceSubtle,
                  },
                  draft.monthChoice === 'next' && {
                    backgroundColor: colors.primary,
                    borderColor: colors.primary,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: colors.textPrimary },
                    draft.monthChoice === 'next' && { color: overlay.onDark },
                  ]}
                >
                  {`Next month (${nextLabel})`}
                </Text>
              </Pressable>
            </View>

            {seasonalHint !== null ? (
              <Text style={[styles.hint, { color: colors.textMuted }]}>
                {seasonalHint}
              </Text>
            ) : null}

            <View style={styles.tiles}>
              {ACTIVITY_TYPES.map((type) => {
                const selected = draft.activities.includes(type);
                return (
                  <View key={type} style={[styles.cell, cellWidth]}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={ACTIVITY_LABELS[type]}
                      onPress={() => toggleActivity(type)}
                      style={({ pressed }) => [
                        styles.tile,
                        selected && { backgroundColor: colors.primary },
                        pressed && styles.pressed,
                      ]}
                    >
                      <SymbolView
                        name={ACTIVITY_SYMBOLS[type]}
                        size={22}
                        tintColor={selected ? overlay.onDark : colors.primary}
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                      />
                      <Text
                        style={[
                          styles.tileText,
                          { color: colors.primary },
                          selected && { color: overlay.onDark },
                        ]}
                      >
                        {ACTIVITY_LABELS[type]}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </ScrollView>

          <View
            style={[
              styles.footer,
              { borderTopColor: colors.borderDivider },
              { paddingBottom: insets.bottom + spacing[14] },
            ]}
          >
            <Text style={[styles.count, { color: colors.primary }]}>
              {filtered
                ? `${matchCount} of ${totalCount} plants match`
                : `${totalCount} plants on the map`}
            </Text>
            <View
              style={[styles.row, isAccessibilityText && styles.rowStacked]}
            >
              <Button
                label="Clear filters"
                variant="secondary"
                onPress={clearDraft}
                style={styles.footerButton}
              />
              <Button
                label={changed ? 'Find plants on map' : 'Back to map'}
                variant="primary"
                onPress={() => onApply(cloneExploreFilter(draft))}
                style={styles.footerButton}
              />
            </View>
          </View>
        </>
      )}
    </ModalScreen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  headerSpacer: {
    marginBottom: spacing[4],
  },
  body: {
    paddingHorizontal: spacing[20],
    paddingBottom: spacing[20],
  },
  speciesList: {
    paddingTop: spacing[4],
  },
  speciesRow: {
    paddingHorizontal: spacing[20],
  },
  empty: {
    ...typography.small,
    paddingHorizontal: spacing[20],
    paddingVertical: spacing[12],
  },
  sectionTitle: {
    marginTop: spacing[18],
  },
  label: {
    ...typography.bodySmallStrong,
    marginTop: spacing[16],
    marginBottom: spacing[2],
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[8],
    marginTop: spacing[8],
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: spacing[12],
    borderRadius: radii[22],
    borderWidth: 1,
    justifyContent: 'center',
  },
  chipText: {
    ...typography.bodySmall,
    fontWeight: '600',
  },
  selectField: {
    marginTop: spacing[8],
  },
  pickerRowText: {
    flex: 1,
    flexShrink: 1,
    ...typography.body,
  },
  tick: {
    flexShrink: 0,
    marginLeft: spacing[10],
    ...typography.footnoteStrong,
  },
  segmented: {
    flexDirection: 'row',
    gap: spacing[8],
    marginTop: spacing[10],
  },
  segmentedStacked: {
    flexDirection: 'column',
  },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii[10],
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[6],
  },
  segmentText: {
    ...typography.small,
    fontWeight: '600',
    textAlign: 'center',
  },
  hint: {
    ...typography.footnoteBody,
    marginTop: spacing[8],
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing[10],
    marginHorizontal: -spacing[4],
  },
  cell: {
    padding: spacing[4],
  },
  cellThird: {
    width: '33.333%',
  },
  cellHalf: {
    width: '50%',
  },
  cellFull: {
    width: '100%',
  },
  tile: {
    minHeight: 68,
    borderRadius: radii[12],
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[4],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[6],
  },
  tileText: {
    ...typography.footnoteStrong,
    textAlign: 'center',
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing[10],
    paddingHorizontal: spacing[20],
  },
  count: {
    ...typography.small,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: spacing[8],
  },
  row: {
    flexDirection: 'row',
    gap: spacing[10],
  },
  rowStacked: {
    flexDirection: 'column',
  },
  footerButton: {
    flex: 1,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
