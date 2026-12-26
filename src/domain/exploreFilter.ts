import {
  ACTIVITY_TYPES,
  type ActivityType,
  type PlantActivities,
} from './activities';
import type { PlantRecord } from './plant';
import { groupSpeciesCommon } from './speciesFilter';
import { COMMON_SPECIES, getSpeciesForCategory } from './taxonomy';

export type MonthChoice = 'this' | 'next' | null;

/**
 * The Explore filter. Category AND common name AND activities must all match.
 * Inside activities the months are OR-ed.
 */
export interface ExploreFilter {
  category: string | null;
  speciesCommon: string | null;
  /** null means the month toggle is off. */
  monthChoice: MonthChoice;
  activities: ActivityType[];
}

function trimOrNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

function sameText(
  left: string | null | undefined,
  right: string | null | undefined,
): boolean {
  return (left?.trim() ?? '').toLowerCase() === (right?.trim() ?? '').toLowerCase();
}

/** Keep only known activity types, in the fixed order, without repeats. */
function normalizeActivityTypes(
  values: readonly string[] | null | undefined,
): ActivityType[] {
  if (!Array.isArray(values)) {
    return [];
  }
  return ACTIVITY_TYPES.filter((type) => values.includes(type));
}

/** Build a filter, filling in the defaults for anything missing. */
export function createExploreFilter(
  overrides: Partial<ExploreFilter> = {},
): ExploreFilter {
  return {
    category: trimOrNull(overrides.category),
    speciesCommon: trimOrNull(overrides.speciesCommon),
    monthChoice:
      overrides.monthChoice === 'this' || overrides.monthChoice === 'next'
        ? overrides.monthChoice
        : null,
    activities: normalizeActivityTypes(overrides.activities),
  };
}

/** A copy that can be changed without touching the source filter. */
export function cloneExploreFilter(filter: ExploreFilter): ExploreFilter {
  return createExploreFilter(filter);
}

export function exploreFiltersEqual(
  left: ExploreFilter,
  right: ExploreFilter,
): boolean {
  return (
    sameText(left.category, right.category) &&
    sameText(left.speciesCommon, right.speciesCommon) &&
    left.monthChoice === right.monthChoice &&
    left.activities.length === right.activities.length &&
    left.activities.every((type, index) => type === right.activities[index])
  );
}

/** True when the filter narrows the map at all. */
export function isExploreFilterActive(filter: ExploreFilter): boolean {
  return (
    trimOrNull(filter.category) !== null ||
    trimOrNull(filter.speciesCommon) !== null ||
    filter.monthChoice !== null ||
    filter.activities.length > 0
  );
}

/** Device local calendar month, 1..12. */
export function getThisMonth(now: Date = new Date()): number {
  return now.getMonth() + 1;
}

/** Next calendar month, 1..12. December (12) becomes January (1). */
export function getNextMonth(now: Date = new Date()): number {
  return (getThisMonth(now) % 12) + 1;
}

/** The month the seasonal filter looks at when a month is chosen. */
export function resolveFilterMonth(
  filter: ExploreFilter,
  now: Date = new Date(),
): number {
  return filter.monthChoice === 'next' ? getNextMonth(now) : getThisMonth(now);
}

/** True when one plant passes every part of the filter. */
export function plantMatchesExploreFilter(
  plant: PlantRecord,
  filter: ExploreFilter,
  now: Date = new Date(),
): boolean {
  const category = trimOrNull(filter.category);
  if (category !== null && !sameText(plant.category, category)) {
    return false;
  }

  const speciesCommon = trimOrNull(filter.speciesCommon);
  if (speciesCommon !== null && !sameText(plant.species_common, speciesCommon)) {
    return false;
  }

  if (filter.monthChoice === null && filter.activities.length === 0) {
    return true;
  }

  const activityTypes =
    filter.activities.length > 0 ? filter.activities : ACTIVITY_TYPES;
  const activities: PlantActivities = plant.activities;

  if (filter.monthChoice === null) {
    return activityTypes.some((type) => (activities[type]?.length ?? 0) > 0);
  }

  const month = resolveFilterMonth(filter, now);
  return activityTypes.some((type) => activities[type]?.includes(month));
}

/** Keep only the plants that pass the filter. */
export function filterPlants(
  plants: readonly PlantRecord[],
  filter: ExploreFilter,
  now: Date = new Date(),
): PlantRecord[] {
  if (!isExploreFilterActive(filter)) {
    return [...plants];
  }
  return plants.filter((plant) => plantMatchesExploreFilter(plant, filter, now));
}

/**
 * Common names to offer for one category: the bundled species for that
 * category plus the species already saved on the map (custom ones included).
 */
export function getExploreSpeciesOptions(
  category: string | null,
  plants: readonly PlantRecord[],
): string[] {
  const chosen = trimOrNull(category);
  const bundled = chosen === null ? COMMON_SPECIES : getSpeciesForCategory(chosen);
  const saved = plants
    .filter(
      (plant) => chosen === null || sameText(plant.category, chosen),
    )
    .map((plant) => plant.species_common);
  return groupSpeciesCommon([...bundled, ...saved]);
}
