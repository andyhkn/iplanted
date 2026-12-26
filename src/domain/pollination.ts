/** Controlled pollination options, in the exact display order. */
export const POLLINATION_TYPES = [
  'Self-fertile',
  'Partially self-fertile',
  'Requires cross-pollination',
  'Type A',
  'Type B',
  'Male',
  'Female',
  'Not applicable',
  'Unknown',
  'Other',
] as const;

export type PollinationType = (typeof POLLINATION_TYPES)[number];

export const DEFAULT_POLLINATION_TYPE: PollinationType = 'Unknown';

/** True when the value is one of the 10 approved pollination labels. */
export function isPollinationType(value: unknown): value is PollinationType {
  return (
    typeof value === 'string' &&
    (POLLINATION_TYPES as readonly string[]).includes(value)
  );
}

/**
 * True when a saved record has something worth showing for pollination.
 * A missing type and "Unknown" both count as unpopulated.
 */
export function isPollinationPopulated(
  type: PollinationType | null,
  other: string | null,
): boolean {
  if (type === null || type === 'Unknown') {
    return false;
  }
  return true;
}

/** "Other" shows its description after a dash when one is saved. */
export function formatPollinationType(
  type: PollinationType | null,
  other: string | null,
): string {
  if (type === null) {
    return 'Unknown';
  }
  if (type === 'Other') {
    const description = other?.trim() ?? '';
    return description.length > 0 ? `Other — ${description}` : 'Other';
  }
  return type;
}
