import { useState } from 'react';
import {
  Platform,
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
import * as Haptics from 'expo-haptics';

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
  getInnerRadius,
  radii,
  spacing,
  tabularNums,
  typography,
} from '../theme/tokens';
import { ACTIVITY_SYMBOLS } from './activitySymbols';
import Button from './ui/Button';
import Card from './ui/Card';
import ListRow from './ui/ListRow';
import ModalHeader from './ui/ModalHeader';
import ModalScreen from './ui/ModalScreen';
import SectionHeader from './ui/SectionHeader';
import SelectField from './ui/SelectField';

export interface ExploreModalProps {
  /** Where Explore was opened from. It changes the wording only. */
  activeView?: 'map' | 'list';
  /** The filter that is applied to the map right now. */
  filter: ExploreFilter;
  plants: readonly PlantRecord[];
  onApply: (filter: ExploreFilter) => void;
  onClose: () => void;
}

function monthLabel(month: number): string {
  return MONTH_SHORT_LABELS[month - 1] ?? '';
}

/** A light tap on iOS only. Never throws. */
function tapHaptic() {
  if (Platform.OS !== 'ios') {
    return;
  }
  try {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Haptics are a nicety, not a requirement.
  }
}

export default function ExploreModal(props: ExploreModalProps) {
  const { activeView = 'map', filter, plants, onApply, onClose } = props;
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
    tapHaptic();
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
    tapHaptic();
    setDraft((current) => ({ ...current, speciesCommon }));
    setSpeciesOpen(false);
  }

  function chooseMonth(choice: 'this' | 'next') {
    tapHaptic();
    setDraft((current) => ({
      ...current,
      monthChoice:
        current.monthChoice === choice ? null : (choice as MonthChoice),
    }));
  }

  function clearMonth() {
    tapHaptic();
    setDraft((current) => ({ ...current, monthChoice: null }));
  }

  function toggleActivity(type: ActivityType) {
    tapHaptic();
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

  if (speciesOpen) {
    return (
      <ModalScreen onRequestClose={onClose}>
        <ModalHeader title="Common name" onBack={() => setSpeciesOpen(false)} />
        <ScrollView
          contentContainerStyle={[
            styles.speciesList,
            { paddingBottom: insets.bottom + spacing[32] },
          ]}
        >
          <Card>
            <ListRow
              selected={draft.speciesCommon === null}
              last={speciesOptions.length === 0}
              accessibilityState={{ selected: draft.speciesCommon === null }}
              onPress={() => chooseSpecies(null)}
            >
              <Text
                style={[styles.speciesRowText, { color: colors.textPrimary }]}
              >
                All
              </Text>
              {draft.speciesCommon === null ? (
                <SymbolView
                  name="checkmark"
                  size={17}
                  weight="semibold"
                  tintColor={colors.primary}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              ) : null}
            </ListRow>
            {speciesOptions.map((option, index) => {
              const selected =
                draft.speciesCommon !== null &&
                draft.speciesCommon.toLowerCase() === option.toLowerCase();
              const isLast = index === speciesOptions.length - 1;
              return (
                <ListRow
                  key={option}
                  last={isLast}
                  selected={selected}
                  accessibilityState={{ selected }}
                  onPress={() => chooseSpecies(option)}
                >
                  <Text
                    style={[styles.speciesRowText, { color: colors.textPrimary }]}
                  >
                    {option}
                  </Text>
                  {selected ? (
                    <SymbolView
                      name="checkmark"
                      size={17}
                      weight="semibold"
                      tintColor={colors.primary}
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                    />
                  ) : null}
                </ListRow>
              );
            })}
          </Card>
          {speciesOptions.length === 0 ? (
            <Text style={[styles.empty, { color: colors.textMuted }]}>
              No common names for this category yet.
            </Text>
          ) : null}
        </ScrollView>
      </ModalScreen>
    );
  }

  const segments = [
    { key: 'any' as const, label: 'Any', a11y: 'Any month' },
    {
      key: 'this' as const,
      label: thisLabel,
      a11y: `This month, ${thisLabel}`,
    },
    {
      key: 'next' as const,
      label: nextLabel,
      a11y: `Next month, ${nextLabel}`,
    },
  ];

  return (
    <ModalScreen onRequestClose={onClose}>
      <ModalHeader title="Explore" leftLabel="Close" onLeft={onClose} />

      <ScrollView
        style={styles.scroller}
        contentContainerStyle={[
          styles.body,
          { paddingBottom: insets.bottom + spacing[24] },
        ]}
      >
        <SectionHeader title="Find plants" />
        <Card>
          <View style={styles.chipWrap}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: draft.category === null }}
              onPress={() => chooseCategory(null)}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor:
                    draft.category === null
                      ? colors.primary
                      : colors.surfaceElevated,
                  borderColor:
                    draft.category === null
                      ? colors.primary
                      : colors.borderHairline,
                },
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color:
                      draft.category === null
                        ? colors.onPrimary
                        : colors.textPrimary,
                  },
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
                      backgroundColor: selected
                        ? colors.primary
                        : colors.surfaceElevated,
                      borderColor: selected
                        ? colors.primary
                        : colors.borderHairline,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color: selected
                          ? colors.onPrimary
                          : colors.textPrimary,
                      },
                    ]}
                  >
                    {category}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View
            style={[
              styles.divider,
              { backgroundColor: colors.borderHairline },
            ]}
          />

          <SelectField
            label="Common name"
            value={draft.speciesCommon}
            placeholder="All"
            accessibilityLabel="Filter by common name"
            onPress={() => setSpeciesOpen(true)}
            style={styles.selectRow}
          />
        </Card>

        <SectionHeader title="Seasonal activities" style={styles.sectionSpacer} />
        <Card>
          <View style={styles.cardPad}>
            <View
              style={[
                styles.track,
                { backgroundColor: colors.surfaceTrack },
                isAccessibilityText && styles.trackStacked,
              ]}
            >
              {segments.map((segment) => {
                const active =
                  segment.key === 'any'
                    ? draft.monthChoice === null
                    : draft.monthChoice === segment.key;
                return (
                  <Pressable
                    key={segment.key}
                    accessibilityRole="button"
                    accessibilityLabel={segment.a11y}
                    accessibilityState={{ selected: active }}
                    onPress={() =>
                      segment.key === 'any'
                        ? clearMonth()
                        : chooseMonth(segment.key)
                    }
                    style={({ pressed }) => [
                      styles.segment,
                      active && [
                        styles.segmentActive,
                        {
                          backgroundColor: colors.segActive,
                          shadowColor: overlay.shadow,
                        },
                      ],
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      numberOfLines={isAccessibilityText ? undefined : 1}
                      style={[
                        styles.segmentText,
                        {
                          color: active ? colors.textHeading : colors.textSecondary,
                        },
                      ]}
                    >
                      {segment.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {seasonalHint !== null ? (
              <Text style={[styles.hint, { color: colors.textMuted }]}>
                {seasonalHint}
              </Text>
            ) : null}
          </View>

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
                      {
                        backgroundColor: selected
                          ? colors.primaryTint
                          : colors.surfaceElevated,
                        borderColor: selected
                          ? colors.primary
                          : colors.borderHairline,
                        borderWidth: selected
                          ? 1
                          : StyleSheet.hairlineWidth,
                      },
                      pressed && styles.pressed,
                    ]}
                  >
                    <SymbolView
                      name={ACTIVITY_SYMBOLS[type]}
                      size={22}
                      tintColor={colors.primary}
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                    />
                    <Text
                      style={[styles.tileText, { color: colors.primary }]}
                    >
                      {ACTIVITY_LABELS[type]}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </Card>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            borderTopColor: colors.borderHairline,
            paddingBottom: insets.bottom + spacing[12],
          },
        ]}
      >
        <Text
          style={[styles.count, { color: colors.textSecondary }, tabularNums]}
        >
          {filtered
            ? `${matchCount} of ${totalCount} plants match`
            : activeView === 'list'
              ? `${totalCount} ${totalCount === 1 ? 'plant' : 'plants'}`
              : `${totalCount} plants on the map`}
        </Text>
        <View style={[styles.row, isAccessibilityText && styles.rowStacked]}>
          <Button
            label="Clear"
            variant="neutral"
            onPress={clearDraft}
            style={styles.footerButton}
          />
          <Button
            label={
              changed
                ? activeView === 'list'
                  ? 'Show plants'
                  : 'Show on map'
                : activeView === 'list'
                  ? 'Back to list'
                  : 'Back to map'
            }
            variant="primary"
            size="lg"
            onPress={() => onApply(cloneExploreFilter(draft))}
            style={styles.footerButton}
          />
        </View>
      </View>
    </ModalScreen>
  );
}

const styles = StyleSheet.create({
  scroller: {
    flex: 1,
  },
  body: {
    paddingHorizontal: spacing[16],
    paddingTop: spacing[8],
  },
  sectionSpacer: {
    marginTop: spacing[24],
  },
  speciesList: {
    paddingHorizontal: spacing[16],
    paddingTop: spacing[8],
  },
  speciesRowText: {
    flex: 1,
    flexShrink: 1,
    ...typography.body,
  },
  empty: {
    ...typography.footnote,
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[12],
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[8],
    padding: spacing[12],
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: spacing[16],
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    ...typography.subheadStrong,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: spacing[16],
  },
  selectRow: {
    marginHorizontal: spacing[16],
  },
  cardPad: {
    padding: spacing[12],
  },
  track: {
    flexDirection: 'row',
    borderRadius: radii.control,
    padding: spacing[4],
    gap: spacing[4],
  },
  trackStacked: {
    flexDirection: 'column',
  },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: getInnerRadius(radii.control, spacing[4]),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[8],
  },
  segmentActive: {
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segmentText: {
    ...typography.subheadStrong,
  },
  hint: {
    ...typography.footnote,
    marginTop: spacing[8],
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing[8],
    paddingBottom: spacing[8],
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
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[4],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[8],
  },
  tileText: {
    ...typography.footnoteStrong,
    textAlign: 'center',
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing[12],
    paddingHorizontal: spacing[16],
  },
  count: {
    ...typography.footnote,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: spacing[8],
  },
  row: {
    flexDirection: 'row',
    gap: spacing[8],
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
