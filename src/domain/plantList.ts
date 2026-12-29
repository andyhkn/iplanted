import {
  ACTIVITY_TYPES,
  MONTH_LONG_LABELS,
  type ActivityType,
} from './activities';
import {
  isExploreFilterActive,
  resolveFilterMonth,
  type ExploreFilter,
} from './exploreFilter';
import type { PlantIdentification, PlantRecord } from './plant';
import { formatDisplayDate } from '../utils/dates';

/**
 * Pure helpers for the List view. They differ from the map and detail labels
 * on purpose: the list leads with the common name (or category, or variety),
 * and adds a short seasonal hint in brackets.
 */

export type ListSortMode = 'alpha' | 'recent' | 'planted';

type BaseTitleSource = 'species_common' | 'category' | 'variety' | 'none';

function baseTitleInfo(plant: PlantIdentification): {
  title: string;
  source: BaseTitleSource;
} {
  const species = plant.species_common?.trim() ?? '';
  if (species.length > 0) {
    return { title: species, source: 'species_common' };
  }
  const category = plant.category?.trim() ?? '';
  if (category.length > 0) {
    return { title: category, source: 'category' };
  }
  const variety = plant.variety?.trim() ?? '';
  if (variety.length > 0) {
    return { title: variety, source: 'variety' };
  }
  return { title: 'Unnamed plant', source: 'none' };
}

/** Line 1 of a list row, before any seasonal bracket. */
export function getListBaseTitle(plant: PlantIdentification): string {
  return baseTitleInfo(plant).title;
}

const LIST_ACTIVITY_LABELS: Record<ActivityType, string> = {
  flowering: 'flowering',
  spray: 'spray',
  fruit_thinning: 'fruit thinning',
  feed: 'feed',
  harvest: 'harvest',
  prune: 'prune',
};

/**
 * The activities to show in brackets on a list row. Only a general-month
 * filter or a filter with two or more activities explains the row; a single
 * activity or a single category needs no hint.
 */
export function getMatchingActivitiesForPlant(
  plant: PlantRecord,
  filter: ExploreFilter,
  now: Date = new Date(),
): ActivityType[] {
  const generalMonth =
    filter.monthChoice !== null && filter.activities.length === 0;
  const multiActivity = filter.activities.length > 1;
  if (!generalMonth && !multiActivity) {
    return [];
  }
  const allowed: readonly ActivityType[] =
    filter.activities.length > 0 ? filter.activities : ACTIVITY_TYPES;
  const month =
    filter.monthChoice !== null ? resolveFilterMonth(filter, now) : null;
  return ACTIVITY_TYPES.filter((type) => {
    if (!allowed.includes(type)) {
      return false;
    }
    const months = plant.activities[type] ?? [];
    return month !== null ? months.includes(month) : months.length > 0;
  });
}

/**
 * Line 1 of a list row with the seasonal hint in brackets, for example
 * "Avocado (flowering)" or "Apple (flowering, more...)".
 */
export function getListTitle(
  plant: PlantRecord,
  filter: ExploreFilter,
  now: Date = new Date(),
): string {
  const base = getListBaseTitle(plant);
  const matches = getMatchingActivitiesForPlant(plant, filter, now);
  if (matches.length === 0) {
    return base;
  }
  const first = LIST_ACTIVITY_LABELS[matches[0]];
  if (matches.length === 1) {
    return `${base} (${first})`;
  }
  return `${base} (${first}, more...)`;
}

/**
 * Line 2 of a list row: the variety, then the planted date, joined by a
 * middle dot. The variety is left out when it was already used as Line 1.
 */
export function getListSubtitle(plant: PlantRecord): string | null {
  const info = baseTitleInfo(plant);
  const parts: string[] = [];
  const variety = plant.variety?.trim() ?? '';
  if (
    variety.length > 0 &&
    info.source !== 'variety' &&
    variety.toLowerCase() !== info.title.toLowerCase()
  ) {
    parts.push(variety);
  }
  if (plant.planted_date !== null) {
    parts.push(`Planted ${formatDisplayDate(plant.planted_date)}`);
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

const SINGLE_ACTIVITY_PHRASE: Record<ActivityType, string> = {
  flowering: 'are flowering',
  spray: 'need spraying',
  feed: 'need feeding',
  prune: 'need pruning',
  fruit_thinning: 'need thinning',
  harvest: 'need harvesting',
};

/**
 * The summary line at the top of the List view. It always counts plants,
 * never activities. When a category or common name filter is combined with a
 * seasonal filter, only the category part is shown; the filter pill already
 * carries the seasonal part.
 */
export function getListMatchMessage(
  matchCount: number,
  totalCount: number,
  filter: ExploreFilter,
  now: Date = new Date(),
): string {
  const unit = totalCount === 1 ? 'plant' : 'plants';
  if (!isExploreFilterActive(filter)) {
    return `${totalCount} ${unit}`;
  }

  const prefix = `${matchCount} of ${totalCount} ${unit}`;
  const target =
    (filter.speciesCommon ?? filter.category)?.trim().toLowerCase() ?? null;

  if (target !== null) {
    return `${prefix} match ${target}`;
  }

  const month =
    filter.monthChoice !== null ? resolveFilterMonth(filter, now) : null;
  const monthName = month !== null ? MONTH_LONG_LABELS[month - 1] : null;

  if (filter.activities.length === 1) {
    const phrase = SINGLE_ACTIVITY_PHRASE[filter.activities[0]];
    if (monthName === null) {
      return `${prefix} ${phrase}`;
    }
    return `${prefix} ${phrase} in ${monthName}`;
  }

  if (monthName === null) {
    return `${prefix} match activities`;
  }
  return `${prefix} match activities in ${monthName}`;
}

function localeCompareIgnoreCase(left: string, right: string): number {
  return left.toLowerCase().localeCompare(right.toLowerCase());
}

function compareAlpha(left: PlantRecord, right: PlantRecord): number {
  const titleCmp = localeCompareIgnoreCase(
    getListBaseTitle(left),
    getListBaseTitle(right),
  );
  if (titleCmp !== 0) {
    return titleCmp;
  }
  const varietyCmp = localeCompareIgnoreCase(
    left.variety?.trim() ?? '',
    right.variety?.trim() ?? '',
  );
  if (varietyCmp !== 0) {
    return varietyCmp;
  }
  if (left.created_at !== right.created_at) {
    return left.created_at < right.created_at ? 1 : -1;
  }
  if (left.id === right.id) {
    return 0;
  }
  return left.id < right.id ? -1 : 1;
}

function plantedDate(plant: PlantRecord): string | null {
  const value = plant.planted_date?.trim() ?? '';
  return value.length > 0 ? value : null;
}

/** A new array in display order, for example A-Z, latest planted first. */
export function sortPlantsForList(
  plants: readonly PlantRecord[],
  sortMode: ListSortMode = 'alpha',
): PlantRecord[] {
  const copy = [...plants];
  if (sortMode === 'alpha') {
    return copy.sort(compareAlpha);
  }
  if (sortMode === 'recent') {
    return copy.sort((left, right) => {
      if (left.created_at !== right.created_at) {
        return left.created_at < right.created_at ? 1 : -1;
      }
      return compareAlpha(left, right);
    });
  }
  return copy.sort((left, right) => {
    const leftDate = plantedDate(left);
    const rightDate = plantedDate(right);
    if (leftDate === null && rightDate === null) {
      return compareAlpha(left, right);
    }
    if (leftDate === null) {
      return 1;
    }
    if (rightDate === null) {
      return -1;
    }
    if (leftDate !== rightDate) {
      return leftDate < rightDate ? 1 : -1;
    }
    return compareAlpha(left, right);
  });
}
