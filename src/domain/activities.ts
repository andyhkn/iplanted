export const ACTIVITY_TYPES = [
  'flowering',
  'spray',
  'fruit_thinning',
  'feed',
  'harvest',
  'prune',
] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  flowering: 'Flowering',
  spray: 'Spray',
  fruit_thinning: 'Fruit thinning',
  feed: 'Feed',
  harvest: 'Harvest',
  prune: 'Prune',
};

/** Calendar months 1..12 for each activity, each list sorted and unique. */
export type PlantActivities = Record<ActivityType, number[]>;

export function createEmptyActivities(): PlantActivities {
  return {
    flowering: [],
    spray: [],
    fruit_thinning: [],
    feed: [],
    harvest: [],
    prune: [],
  };
}

function normalizeMonths(months: readonly number[] | undefined): number[] {
  if (!Array.isArray(months)) {
    return [];
  }
  const valid = months.filter(
    (month) => Number.isInteger(month) && month >= 1 && month <= 12,
  );
  return [...new Set(valid)].sort((left, right) => left - right);
}

/** Sort, deduplicate and keep only whole months from 1 to 12. */
export function normalizeActivities(
  input?: Partial<Record<ActivityType, readonly number[]>> | null,
): PlantActivities {
  const activities = createEmptyActivities();
  if (!input || typeof input !== 'object') {
    return activities;
  }
  for (const type of ACTIVITY_TYPES) {
    activities[type] = normalizeMonths(input[type]);
  }
  return activities;
}
