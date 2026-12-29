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

/** Short month labels in calendar order; index 0 is January (month 1). */
export const MONTH_SHORT_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/** Long month labels in calendar order; index 0 is January (month 1). */
export const MONTH_LONG_LABELS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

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

/** Plain summary of saved months, for example "Sep, Oct, Nov" or "None". */
export function formatMonthSummary(months: readonly number[]): string {
  const valid = normalizeMonths(months);
  if (valid.length === 0) {
    return 'None';
  }
  return valid
    .map((month) => MONTH_SHORT_LABELS[month - 1])
    .join(', ');
}

/** True when the two activity sets hold the same months. */
export function activitiesEqual(
  left: PlantActivities,
  right: PlantActivities,
): boolean {
  return ACTIVITY_TYPES.every((type) => {
    const a = left[type];
    const b = right[type];
    return a.length === b.length && a.every((month, index) => month === b[index]);
  });
}

/** Copy an activity set so edits never change the source object. */
export function cloneActivities(activities: PlantActivities): PlantActivities {
  return normalizeActivities(activities);
}
