import taxonomy from '../data/orchardTaxonomy.json';

interface TaxonomyCategory {
  name: string;
  species: string[];
}

const CATEGORY_ENTRIES: readonly TaxonomyCategory[] = taxonomy.categories;

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function byName(left: string, right: string): number {
  return left.localeCompare(right);
}

export const ORCHARD_CATEGORIES: readonly string[] = CATEGORY_ENTRIES.map(
  (category) => category.name,
);

export const COMMON_SPECIES: readonly string[] = [
  ...new Map(
    CATEGORY_ENTRIES.flatMap((category) =>
      category.species.map((species) => [normalize(species), species] as const),
    ),
  ).values(),
].sort(byName);

/** Bundled species for one category, in alphabetical order. */
export function getSpeciesForCategory(category: string): string[] {
  const key = normalize(category);
  const entry = CATEGORY_ENTRIES.find(
    (candidate) => normalize(candidate.name) === key,
  );
  return entry ? [...entry.species].sort(byName) : [];
}

/** The bundled category for a species, matched without case or spaces. */
export function findCategoryForSpecies(
  speciesCommon: string,
): string | null {
  const key = normalize(speciesCommon);
  if (!key) {
    return null;
  }
  const entry = CATEGORY_ENTRIES.find((category) =>
    category.species.some((species) => normalize(species) === key),
  );
  return entry ? entry.name : null;
}

/** Return the bundled spelling for a species value, if known. */
export function getPreferredSpeciesLabel(value: string): string | null {
  const key = normalize(value);
  if (!key) {
    return null;
  }
  const matches = CATEGORY_ENTRIES.flatMap((category) =>
    category.species.filter((species) => normalize(species) === key),
  );
  return matches[0] ?? null;
}

/** The bundled spelling of a category value, or null when it is not bundled. */
export function getCanonicalCategory(value: string): string | null {
  const key = normalize(value);
  if (!key) {
    return null;
  }
  const entry = CATEGORY_ENTRIES.find(
    (category) => normalize(category.name) === key,
  );
  return entry ? entry.name : null;
}

export function isValidCategory(value: string): boolean {
  return getCanonicalCategory(value) !== null;
}

/** Kept for older call sites. */
export function isKnownCategory(value: string): boolean {
  return isValidCategory(value);
}

/**
 * A known bundled species must sit under its own category. Custom unlisted
 * species are allowed under any chosen category.
 */
export function isSpeciesConsistentWithCategory(
  category: string | null | undefined,
  speciesCommon: string | null | undefined,
): boolean {
  const species = speciesCommon?.trim() ?? '';
  if (!species) {
    return true;
  }
  const knownCategory = findCategoryForSpecies(species);
  if (knownCategory === null) {
    return true;
  }
  const chosen = category?.trim() ?? '';
  if (!chosen) {
    return true;
  }
  return normalize(chosen) === normalize(knownCategory);
}
