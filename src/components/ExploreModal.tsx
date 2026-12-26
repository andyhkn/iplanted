import { useState } from 'react';
import {
  ActivityIndicator,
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
  isLocating: boolean;
  onApply: (filter: ExploreFilter) => void;
  onLocateMe: () => void;
  onClose: () => void;
}

function monthLabel(month: number): string {
  return MONTH_SHORT_LABELS[month - 1] ?? '';
}

export default function ExploreModal(props: ExploreModalProps) {
  const { filter, plants, isLocating, onApply, onLocateMe, onClose } = props;
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  const [draft, setDraft] = useState<ExploreFilter>(() =>
    cloneExploreFilter(filter),
  );
  const [speciesOpen, setSpeciesOpen] = useState(false);

  const speciesOptions = getExploreSpeciesOptions(draft.category, plants);
  const matchCount = filterPlants(plants, draft).length;
  const totalCount = plants.length;
  const activeMonthLabel = monthLabel(resolveFilterMonth(draft));
  const thisLabel = monthLabel(
    resolveFilterMonth({ ...draft, monthChoice: 'this' }),
  );
  const nextLabel = monthLabel(
    resolveFilterMonth({ ...draft, monthChoice: 'next' }),
  );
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

  function chooseMonth(choice: MonthChoice) {
    setDraft((current) => ({ ...current, monthChoice: choice }));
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
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={styles.headerButton}
          >
            <Text style={styles.headerButtonText}>Close</Text>
          </Pressable>
          <Text style={styles.heading}>Explore</Text>
          <View style={styles.headerButton} />
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.sectionTitle}>Find plants</Text>

          <Text style={styles.label}>Category</Text>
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
                All categories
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

          <Text style={styles.label}>Common name</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: speciesOpen }}
            onPress={() => setSpeciesOpen((open) => !open)}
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
              {draft.speciesCommon ?? 'All species'}
            </Text>
            <Text style={styles.changeText}>
              {speciesOpen ? 'Hide' : 'Change'}
            </Text>
          </Pressable>

          {speciesOpen ? (
            <View style={styles.pickerList}>
              <ScrollView style={styles.pickerScroll} nestedScrollEnabled>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: draft.speciesCommon === null }}
                  onPress={() => chooseSpecies(null)}
                  style={({ pressed }) => [
                    styles.pickerRow,
                    draft.speciesCommon === null && styles.pickerRowSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.pickerRowText}>All species</Text>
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
                        styles.pickerRow,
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
              </ScrollView>
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>Seasonal activities</Text>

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

          <Text style={styles.hint}>
            {draft.activities.length === 0
              ? 'No activities chosen. The month choice does not limit plants.'
              : `Showing plants with any chosen activity in ${activeMonthLabel}.`}
          </Text>

          <View style={styles.tiles}>
            {ACTIVITY_TYPES.map((type) => {
              const selected = draft.activities.includes(type);
              return (
                <Pressable
                  key={type}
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
              );
            })}
          </View>

          <Pressable
            accessibilityRole="button"
            disabled={isLocating}
            onPress={onLocateMe}
            style={({ pressed }) => [
              styles.locateButton,
              (pressed || isLocating) && styles.pressed,
            ]}
          >
            {isLocating ? (
              <ActivityIndicator color="#1b5e20" />
            ) : (
              <>
                <SymbolView
                  name="location.fill"
                  size={16}
                  tintColor="#1b5e20"
                />
                <Text style={styles.locateText}>Locate Me</Text>
              </>
            )}
          </Pressable>
          <Text style={styles.hint}>
            Locate Me closes Explore and moves the map to your position. Your
            chosen filters stay on.
          </Text>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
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
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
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
    paddingBottom: 20,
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
    marginTop: 14,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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
    color: '#6e6e6e',
  },
  changeText: {
    fontSize: 14,
    color: '#1b5e20',
    fontWeight: '600',
  },
  pickerList: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#c4c4c4',
    borderRadius: 10,
    overflow: 'hidden',
  },
  pickerScroll: {
    maxHeight: 260,
  },
  pickerRow: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#d6d6d6',
  },
  pickerRowSelected: {
    backgroundColor: '#e7f2e8',
  },
  pickerRowText: {
    fontSize: 16,
    color: '#111',
  },
  tick: {
    position: 'absolute',
    right: 12,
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
  tile: {
    width: '33.333%',
    minHeight: 68,
    padding: 4,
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
  locateButton: {
    minHeight: 44,
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  locateText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1b5e20',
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
