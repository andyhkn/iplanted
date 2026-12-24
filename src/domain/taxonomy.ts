import taxonomy from '../data/orchardTaxonomy.json';

export const ORCHARD_CATEGORIES: readonly string[] = taxonomy.categories;
export const COMMON_SPECIES: readonly string[] = taxonomy.commonSpecies;

/** Return the bundled title-case spelling for a species value, if known. */
export function getPreferredSpeciesLabel(value: string): string | null {
  const key = value.trim().toLowerCase();
  if (!key) {
    return null;
  }
  return (
    COMMON_SPECIES.find((species) => species.toLowerCase() === key) ?? null
  );
}

export function isKnownCategory(value: string): boolean {
  return ORCHARD_CATEGORIES.includes(value.trim());
}
