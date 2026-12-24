export type LocationSource = 'gps' | 'manual';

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
}
