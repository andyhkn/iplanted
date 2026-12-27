import type {
  LocationSource,
  PlantInput,
  PlantLocationInput,
} from './plant';
import {
  normalizeActivities,
  type PlantActivities,
} from './activities';
import {
  isPollinationType,
  type PollinationType,
} from './pollination';
import { isValidLocalDate, todayLocalDate } from '../utils/dates';
import {
  findCategoryForSpecies,
  isSpeciesConsistentWithCategory,
  isValidCategory,
} from './taxonomy';

export class ValidationError extends Error {
  readonly field: string;

  constructor(field: string, message: string) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
  }
}

export interface NormalizedPlantInput {
  category: string | null;
  species_common: string | null;
  variety: string | null;
  planted_date: string | null;
  latitude: number;
  longitude: number;
  accuracy_m: number | null;
  location_source: LocationSource;
  rootstock: string | null;
  pollination_type: PollinationType | null;
  pollination_type_other: string | null;
  pollination_group: string | null;
  notes: string | null;
  activities: PlantActivities;
}

export interface NormalizedLocationInput {
  latitude: number;
  longitude: number;
  accuracy_m: number | null;
  location_source: LocationSource;
}

/** Trim text and turn an empty result into null. */
export function normalizeText(value: string | null | undefined): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizePlantId(id: string): string {
  const trimmed = typeof id === 'string' ? id.trim() : '';
  if (!trimmed) {
    throw new ValidationError('id', 'Plant id is required.');
  }
  return trimmed;
}

function validateCoordinate(
  value: number,
  field: 'latitude' | 'longitude',
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ValidationError(field, 'Enter a valid map position.');
  }
  if (field === 'latitude' && (value < -90 || value > 90)) {
    throw new ValidationError(field, 'Latitude must be between -90 and 90.');
  }
  if (field === 'longitude' && (value < -180 || value > 180)) {
    throw new ValidationError(field, 'Longitude must be between -180 and 180.');
  }
  return value;
}

function validateAccuracy(value: number | null | undefined): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new ValidationError(
      'accuracy_m',
      'GPS accuracy must be zero or more metres.',
    );
  }
  return value;
}

function validateLocationSource(value: LocationSource): LocationSource {
  if (value !== 'gps' && value !== 'manual') {
    throw new ValidationError(
      'location_source',
      'Location source must be GPS or manual.',
    );
  }
  return value;
}

function validatePlantedDate(
  value: string | null | undefined,
  now: Date = new Date(),
): string | null {
  const normalized = normalizeText(value);
  if (normalized === null) {
    return null;
  }
  if (!isValidLocalDate(normalized)) {
    throw new ValidationError(
      'planted_date',
      'Enter a real calendar date in the form YYYY-MM-DD.',
    );
  }
  // A plant cannot be planted in the future. Compare local YYYY-MM-DD text.
  if (normalized > todayLocalDate(now)) {
    throw new ValidationError(
      'planted_date',
      'Choose today or a date in the past.',
    );
  }
  return normalized;
}

function validatePollinationType(
  value: PollinationType | null | undefined,
): PollinationType | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (!isPollinationType(value)) {
    throw new ValidationError(
      'pollination_type',
      'Choose a pollination type from the list.',
    );
  }
  return value;
}

export function hasIdentificationField(
  category: string | null | undefined,
  speciesCommon: string | null | undefined,
  variety: string | null | undefined,
): boolean {
  return [category, speciesCommon, variety].some(
    (value) => typeof value === 'string' && value.trim().length > 0,
  );
}

export function validatePlantIdFields(
  category: string | null,
  speciesCommon: string | null,
  variety: string | null,
): void {
  if (!hasIdentificationField(category, speciesCommon, variety)) {
    throw new ValidationError(
      'category',
      'Enter at least one of category, common name, or variety.',
    );
  }
}

/**
 * Validate and normalise one plant. `now` is only for tests; it defaults to
 * the current local date, which is the latest allowed planted date.
 */
export function validatePlantInput(
  input: PlantInput,
  now: Date = new Date(),
): NormalizedPlantInput {
  const category = normalizeText(input.category);
  const speciesCommon = normalizeText(input.species_common);
  const variety = normalizeText(input.variety);

  validatePlantIdFields(category, speciesCommon, variety);

  if (category !== null && !isValidCategory(category)) {
    throw new ValidationError(
      'category',
      'Choose a category from the list.',
    );
  }

  if (!isSpeciesConsistentWithCategory(category, speciesCommon)) {
    const knownCategory = findCategoryForSpecies(speciesCommon ?? '');
    throw new ValidationError(
      'species_common',
      `${speciesCommon} belongs under ${knownCategory}, not ${category}.`,
    );
  }

  const latitude = validateCoordinate(input.latitude, 'latitude');
  const longitude = validateCoordinate(input.longitude, 'longitude');
  const accuracy = validateAccuracy(input.accuracy_m);
  const locationSource = validateLocationSource(input.location_source);

  if (locationSource === 'manual' && accuracy !== null) {
    throw new ValidationError(
      'accuracy_m',
      'A manual map position cannot have GPS accuracy.',
    );
  }

  const pollinationType = validatePollinationType(input.pollination_type);
  const pollinationTypeOther = normalizeText(input.pollination_type_other);
  if (pollinationType !== 'Other' && pollinationTypeOther !== null) {
    throw new ValidationError(
      'pollination_type_other',
      'Choose Other before you add a pollination description.',
    );
  }

  return {
    category,
    species_common: speciesCommon,
    variety,
    planted_date: validatePlantedDate(input.planted_date, now),
    latitude,
    longitude,
    accuracy_m: accuracy,
    location_source: locationSource,
    rootstock: normalizeText(input.rootstock),
    pollination_type: pollinationType,
    pollination_type_other: pollinationType === 'Other' ? pollinationTypeOther : null,
    pollination_group: normalizeText(input.pollination_group),
    notes: normalizeText(input.notes),
    activities: normalizeActivities(input.activities),
  };
}

export function validateLocationInput(
  input: PlantLocationInput,
): NormalizedLocationInput {
  const latitude = validateCoordinate(input.latitude, 'latitude');
  const longitude = validateCoordinate(input.longitude, 'longitude');
  const accuracy = validateAccuracy(input.accuracy_m);
  const source = validateLocationSource(input.location_source);

  if (source === 'manual' && accuracy !== null) {
    throw new ValidationError(
      'accuracy_m',
      'A manual map position cannot have GPS accuracy.',
    );
  }

  return {
    latitude,
    longitude,
    accuracy_m: accuracy,
    location_source: source,
  };
}
