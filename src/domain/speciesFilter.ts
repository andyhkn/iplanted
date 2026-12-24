import { getPreferredSpeciesLabel } from './taxonomy';

/** True when a plant's species belongs to the active filter group. */
export function speciesMatchesFilter(
  speciesCommon: string | null | undefined,
  filter: string,
): boolean {
  const species = speciesCommon?.trim().toLowerCase() ?? '';
  const target = filter.trim().toLowerCase();
  return species.length > 0 && species === target;
}

/**
 * Group species values case-insensitively, keep one label for each group,
 * and return the labels in alphabetical order.
 */
export function groupSpeciesCommon(
  values: readonly (string | null | undefined)[],
): string[] {
  const groups = new Map<string, string>();

  for (const value of values) {
    const trimmed = value?.trim();
    if (!trimmed) {
      continue;
    }

    const key = trimmed.toLowerCase();
    const preferred = getPreferredSpeciesLabel(trimmed);
    const existing = groups.get(key);

    if (existing === undefined) {
      groups.set(key, preferred ?? trimmed);
    } else if (preferred && existing !== preferred) {
      groups.set(key, preferred);
    }
  }

  return [...groups.values()].sort((a, b) => {
    const left = a.toLowerCase();
    const right = b.toLowerCase();
    return left < right ? -1 : left > right ? 1 : 0;
  });
}
