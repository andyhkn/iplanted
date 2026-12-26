import type { ActivityType, PlantActivities } from './activities';

export type LocationSource = 'gps' | 'manual';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** A chosen map position that has not been saved as a plant yet. */
export interface PlantCandidate extends Coordinates {
  location_source: LocationSource;
  accuracy_m: number | null;
}

export interface PlantRecord {
  id: string;
  category: string | null;
  species_common: string | null;
  variety: string | null;
  planted_date: string | null; // YYYY-MM-DD local calendar date, or null (Unknown)
  latitude: number;
  longitude: number;
  accuracy_m: number | null;
  location_source: LocationSource;
  rootstock: string | null;
  pollination: string | null;
  notes: string | null;
  created_at: string; // UTC ISO timestamp
  updated_at: string; // UTC ISO timestamp
  activities: PlantActivities;
}

/** Values accepted when a plant is created or edited. */
export interface PlantInput {
  category?: string | null;
  species_common?: string | null;
  variety?: string | null;
  planted_date?: string | null;
  latitude: number;
  longitude: number;
  accuracy_m?: number | null;
  location_source: LocationSource;
  rootstock?: string | null;
  pollination?: string | null;
  notes?: string | null;
  activities?: Partial<Record<ActivityType, readonly number[]>>;
}

/** Values accepted when only the map position changes. */
export interface PlantLocationInput {
  latitude: number;
  longitude: number;
  accuracy_m?: number | null;
  location_source: LocationSource;
}

export type PlantIdentification = Pick<
  PlantRecord,
  'variety' | 'species_common' | 'category'
>;

/**
 * Display label priority: variety, then common species, then category.
 * Values are trimmed before the empty check.
 */
export function getDisplayLabel(plant: PlantIdentification): string {
  const values = [plant.variety, plant.species_common, plant.category];
  for (const value of values) {
    const trimmed = value?.trim();
    if (trimmed) {
      return trimmed;
    }
  }
  return 'Unnamed plant';
}
