import { useState } from 'react';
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
import { useReduceMotion } from '../hooks/useReduceMotion';
import { ACTIVITY_SYMBOLS } from './activitySymbols';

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
  const reduceMotion = useReduceMotion();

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
    <Modal
      visible
      animationType={reduceMotion ? 'none' : 'slide'}
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
        <View style={[styles.header, styles.padded]}>
          <View style={styles.headerButton} />
          <Text accessibilityRole="header" style={styles.heading}>
            Explore
          </Text>
          <View style={styles.headerButton} />
        </View>

        {speciesOpen ? (
          <View style={styles.flex}>
            <View style={[styles.header, styles.padded]}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setSpeciesOpen(false)}
                style={styles.headerButton}
              >
                <Text style={styles.headerButtonText}>Back</Text>
              </Pressable>
              <Text accessibilityRole="header" style={styles.heading}>
                Common name
              </Text>
              <View style={styles.headerButton} />
            </View>

            <ScrollView
              contentContainerStyle={[
                styles.speciesList,
                { paddingBottom: insets.bottom + 30 },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: draft.speciesCommon === null }}
                onPress={() => chooseSpecies(null)}
                style={({ pressed }) => [
                  styles.speciesRow,
                  draft.speciesCommon === null && styles.pickerRowSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.pickerRowText}>All</Text>
                {draft.speciesCommon === null ? (
                  <Text style={styles.tick}>Selected</Text>
                ) : null}
              </Pressable>
              {speciesOptions.map((option) => {
                const selected =
                  draft.speciesCommon !== null &&
                  draft.speciesCommon.toLowerCase() === option.toLowerCase();
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => chooseSpecies(option)}
                    style={({ pressed }) => [
                      styles.speciesRow,
                      selected && styles.pickerRowSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.pickerRowText}>{option}</Text>
                    {selected ? (
                      <Text style={styles.tick}>Selected</Text>
                    ) : null}
                  </Pressable>
                );
              })}
              {speciesOptions.length === 0 ? (
                <Text style={styles.empty}>
                  No common names for this category yet.
                </Text>
              ) : null}
            </ScrollView>
          </View>
        ) : (
          <>
        <ScrollView contentContainerStyle={styles.body}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            Find plants
          </Text>

          <Text style={styles.label}>By category</Text>

          <View style={styles.chipRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: draft.category === null }}
              onPress={() => chooseCategory(null)}
              style={({ pressed }) => [
                styles.chip,
                draft.category === null && styles.chipSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  draft.category === null && styles.chipTextSelected,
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
                    selected && styles.chipSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    {category}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>By name</Text>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: false }}
            onPress={() => setSpeciesOpen(true)}
            style={({ pressed }) => [
              styles.selectButton,
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={
                draft.speciesCommon !== null ? styles.valueText : styles.placeholder
              }
            >
              {draft.speciesCommon ?? 'All'}
            </Text>
            {draft.speciesCommon !== null ? (
              <Text style={styles.changeText}>Change</Text>
            ) : null}
          </Pressable>

          <Text accessibilityRole="header" style={styles.sectionTitle}>
            Seasonal activities
          </Text>

          <View style={styles.segmented}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: draft.monthChoice === 'this' }}
              onPress={() => chooseMonth('this')}
              style={({ pressed }) => [
                styles.segment,
                draft.monthChoice === 'this' && styles.segmentSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.segmentText,
                  draft.monthChoice === 'this' && styles.segmentTextSelected,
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
                draft.monthChoice === 'next' && styles.segmentSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.segmentText,
                  draft.monthChoice === 'next' && styles.segmentTextSelected,
                ]}
              >
                {`Next month (${nextLabel})`}
              </Text>
            </Pressable>
          </View>

          {seasonalHint !== null ? (
            <Text style={styles.hint}>{seasonalHint}</Text>
          ) : null}

          <View style={styles.tiles}>
            {ACTIVITY_TYPES.map((type) => {
              const selected = draft.activities.includes(type);
              return (
                <View key={type} style={styles.cell}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={ACTIVITY_LABELS[type]}
                    onPress={() => toggleActivity(type)}
                    style={({ pressed }) => [
                      styles.tile,
                      selected && styles.tileSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <SymbolView
                      name={ACTIVITY_SYMBOLS[type]}
                      size={22}
                      tintColor={selected ? '#ffffff' : '#1b5e20'}
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                    />
                    <Text
                      style={[
                        styles.tileText,
                        selected && styles.tileTextSelected,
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
        </>
        )}

        {!speciesOpen ? (
          <View
            style={[
              styles.footer,
              styles.padded,
              { paddingBottom: insets.bottom + 14 },
            ]}
          >
          <Text style={styles.count}>
            {filtered
              ? `${matchCount} of ${totalCount} plants match`
              : `${totalCount} plants on the map`}
          </Text>
          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              onPress={clearDraft}
              style={({ pressed }) => [
                styles.button,
                styles.secondary,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryText}>Clear filters</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => onApply(cloneExploreFilter(draft))}
              style={({ pressed }) => [
                styles.button,
                styles.primary,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryText}>
                {changed ? 'Find plants on map' : 'Back to map'}
              </Text>
            </Pressable>
          </View>
          </View>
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
  flex: {
    flex: 1,
  },
  padded: {
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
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
  body: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  speciesList: {
    paddingTop: 4,
  },
  speciesRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#d6d6d6',
  },
  empty: {
    fontSize: 14,
    color: '#555',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1b2b1c',
    marginTop: 18,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#222',
    marginTop: 16,
    marginBottom: 2,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#b5b5b5',
    backgroundColor: '#f7f7f7',
    justifyContent: 'center',
  },
  chipSelected: {
    backgroundColor: '#1b5e20',
    borderColor: '#1b5e20',
  },
  chipText: {
    fontSize: 15,
    color: '#222',
    fontWeight: '600',
  },
  chipTextSelected: {
    color: '#fff',
  },
  selectButton: {
    minHeight: 48,
    marginTop: 8,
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
    color: '#595959',
  },
  changeText: {
    fontSize: 14,
    color: '#1b5e20',
    fontWeight: '600',
  },
  pickerRowSelected: {
    backgroundColor: '#e7f2e8',
  },
  pickerRowText: {
    flex: 1,
    flexShrink: 1,
    fontSize: 16,
    color: '#111',
  },
  tick: {
    flexShrink: 0,
    marginLeft: 10,
    fontSize: 13,
    color: '#1b5e20',
    fontWeight: '600',
  },
  segmented: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#b5b5b5',
    backgroundColor: '#f7f7f7',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segmentSelected: {
    backgroundColor: '#1b5e20',
    borderColor: '#1b5e20',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#222',
    textAlign: 'center',
  },
  segmentTextSelected: {
    color: '#fff',
  },
  hint: {
    fontSize: 13,
    color: '#555',
    marginTop: 8,
    lineHeight: 19,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
    marginHorizontal: -4,
  },
  cell: {
    width: '33.333%',
    padding: 4,
  },
  tile: {
    minHeight: 68,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tileSelected: {
    backgroundColor: '#1b5e20',
    borderRadius: 12,
  },
  tileText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1b5e20',
    textAlign: 'center',
  },
  tileTextSelected: {
    color: '#fff',
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#d6d6d6',
    paddingTop: 10,
  },
  count: {
    fontSize: 14,
    color: '#1b5e20',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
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
    paddingHorizontal: 8,
  },
  primary: {
    backgroundColor: '#1b5e20',
  },
  primaryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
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
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
