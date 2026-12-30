import type { PlantRecord } from './plant';

/** The sprite a plant shows on the map. */
export type PlantPinKind =
  | 'fruit'
  | 'nut'
  | 'berries'
  | 'other'
  | 'adjusting';

/**
 * Pin kind for one plant on the map. The plant being moved shows the
 * adjusting pin. Every other plant shows its category pin, and a null, empty
 * or unknown category falls back to Other.
 */
export function getPlantPinKind(
  plant: Pick<PlantRecord, 'id' | 'category'>,
  mode: 'idle' | 'placing' | 'adjusting',
  adjustingPlantId: string | null,
): PlantPinKind {
  if (
    mode === 'adjusting' &&
    adjustingPlantId !== null &&
    plant.id === adjustingPlantId
  ) {
    return 'adjusting';
  }
  const key = plant.category?.trim().toLowerCase();
  if (key === 'fruit' || key === 'nut' || key === 'berries') {
    return key;
  }
  return 'other';
}
