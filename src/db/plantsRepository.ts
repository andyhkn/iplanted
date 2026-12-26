import {
  ACTIVITY_TYPES,
  createEmptyActivities,
  type ActivityType,
  type PlantActivities,
} from '../domain/activities';
import type {
  PlantInput,
  PlantLocationInput,
  PlantRecord,
} from '../domain/plant';
import { groupSpeciesCommon } from '../domain/speciesFilter';
import {
  normalizePlantId,
  validateLocationInput,
  validatePlantInput,
} from '../domain/validation';
import type { AppDatabase } from './database';

export interface RepositoryOptions {
  now?: () => Date;
  newId?: () => string;
}

type PlantRow = Omit<PlantRecord, 'activities'>;

interface ActivityRow {
  plant_id: string;
  activity_type: ActivityType;
  month: number;
}

function defaultId(): string {
  const generator = (
    globalThis as { crypto?: { randomUUID?: () => string } }
  ).crypto;
  const id = generator?.randomUUID?.();
  if (!id) {
    throw new Error('No plant id generator is available.');
  }
  return id;
}

function toPlant(row: PlantRow, activities: PlantActivities): PlantRecord {
  return {
    id: row.id,
    category: row.category,
    species_common: row.species_common,
    variety: row.variety,
    planted_date: row.planted_date,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    accuracy_m: row.accuracy_m === null ? null : Number(row.accuracy_m),
    location_source: row.location_source,
    rootstock: row.rootstock,
    pollination_type: row.pollination_type,
    pollination_type_other: row.pollination_type_other,
    pollination_group: row.pollination_group,
    notes: row.notes,
    created_at: row.created_at,
    updated_at: row.updated_at,
    activities,
  };
}

function groupActivities(
  rows: readonly ActivityRow[],
): Map<string, PlantActivities> {
  const byPlant = new Map<string, PlantActivities>();
  for (const row of rows) {
    let activities = byPlant.get(row.plant_id);
    if (activities === undefined) {
      activities = createEmptyActivities();
      byPlant.set(row.plant_id, activities);
    }
    if (ACTIVITY_TYPES.includes(row.activity_type)) {
      activities[row.activity_type].push(Number(row.month));
    }
  }
  for (const activities of byPlant.values()) {
    for (const type of ACTIVITY_TYPES) {
      activities[type].sort((left, right) => left - right);
    }
  }
  return byPlant;
}

async function insertActivities(
  db: AppDatabase,
  plantId: string,
  activities: PlantActivities,
): Promise<void> {
  for (const type of ACTIVITY_TYPES) {
    for (const month of activities[type]) {
      await db.runAsync(
        'INSERT INTO plant_activities (plant_id, activity_type, month) VALUES (?, ?, ?)',
        [plantId, type, month],
      );
    }
  }
}

export function createPlantsRepository(
  db: AppDatabase,
  options: RepositoryOptions = {},
) {
  const now = options.now ?? (() => new Date());
  const newId = options.newId ?? defaultId;

  async function getAllPlants(): Promise<PlantRecord[]> {
    const rows = await db.getAllAsync<PlantRow>(
      'SELECT * FROM plants ORDER BY created_at DESC, id ASC',
    );
    const activityRows = await db.getAllAsync<ActivityRow>(
      'SELECT plant_id, activity_type, month FROM plant_activities',
    );
    const byPlant = groupActivities(activityRows);

    return rows.map((row) =>
      toPlant(row, byPlant.get(row.id) ?? createEmptyActivities()),
    );
  }

  async function getPlantById(id: string): Promise<PlantRecord | null> {
    const plantId = normalizePlantId(id);
    const row = await db.getFirstAsync<PlantRow>(
      'SELECT * FROM plants WHERE id = ?',
      [plantId],
    );
    if (row === null) {
      return null;
    }
    const activityRows = await db.getAllAsync<ActivityRow>(
      'SELECT plant_id, activity_type, month FROM plant_activities WHERE plant_id = ?',
      [plantId],
    );
    const activities =
      groupActivities(activityRows).get(plantId) ?? createEmptyActivities();
    return toPlant(row, activities);
  }

  async function createPlant(input: PlantInput): Promise<PlantRecord> {
    const values = validatePlantInput(input);
    const id = normalizePlantId(newId());
    const timestamp = now().toISOString();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO plants (
          id, category, species_common, variety, planted_date,
          latitude, longitude, accuracy_m, location_source,
          rootstock, pollination_type, pollination_type_other,
          pollination_group, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          values.category,
          values.species_common,
          values.variety,
          values.planted_date,
          values.latitude,
          values.longitude,
          values.accuracy_m,
          values.location_source,
          values.rootstock,
          values.pollination_type,
          values.pollination_type_other,
          values.pollination_group,
          values.notes,
          timestamp,
          timestamp,
        ],
      );
      await insertActivities(db, id, values.activities);
    });

    return {
      id,
      ...values,
      created_at: timestamp,
      updated_at: timestamp,
    };
  }

  async function updatePlant(
    id: string,
    input: PlantInput,
  ): Promise<PlantRecord | null> {
    const plantId = normalizePlantId(id);
    const values = validatePlantInput(input);
    const existing = await getPlantById(plantId);
    if (existing === null) {
      return null;
    }
    const activities =
      input.activities === undefined
        ? existing.activities
        : values.activities;

    const updatedAt = now().toISOString();
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE plants SET
          category = ?, species_common = ?, variety = ?, planted_date = ?,
          latitude = ?, longitude = ?, accuracy_m = ?, location_source = ?,
          rootstock = ?, pollination_type = ?, pollination_type_other = ?,
          pollination_group = ?, notes = ?, updated_at = ?
        WHERE id = ?`,
        [
          values.category,
          values.species_common,
          values.variety,
          values.planted_date,
          values.latitude,
          values.longitude,
          values.accuracy_m,
          values.location_source,
          values.rootstock,
          values.pollination_type,
          values.pollination_type_other,
          values.pollination_group,
          values.notes,
          updatedAt,
          plantId,
        ],
      );

      if (input.activities !== undefined) {
        await db.runAsync('DELETE FROM plant_activities WHERE plant_id = ?', [
          plantId,
        ]);
        await insertActivities(db, plantId, activities);
      }
    });

    return {
      id: plantId,
      ...values,
      activities,
      created_at: existing.created_at,
      updated_at: updatedAt,
    };
  }

  async function updatePlantLocation(
    id: string,
    location: PlantLocationInput,
  ): Promise<PlantRecord | null> {
    const plantId = normalizePlantId(id);
    const values = validateLocationInput(location);
    const existing = await getPlantById(plantId);
    if (existing === null) {
      return null;
    }

    const updatedAt = now().toISOString();
    await db.runAsync(
      `UPDATE plants SET
        latitude = ?, longitude = ?, accuracy_m = ?,
        location_source = ?, updated_at = ?
      WHERE id = ?`,
      [
        values.latitude,
        values.longitude,
        values.accuracy_m,
        values.location_source,
        updatedAt,
        plantId,
      ],
    );

    return {
      ...existing,
      ...values,
      updated_at: updatedAt,
    };
  }

  async function deletePlant(id: string): Promise<boolean> {
    const plantId = normalizePlantId(id);
    const existing = await getPlantById(plantId);
    if (existing === null) {
      return false;
    }
    // ON DELETE CASCADE removes the plant's activity rows.
    await db.runAsync('DELETE FROM plants WHERE id = ?', [plantId]);
    return true;
  }

  /** Replace every record in one transaction. Used by CSV import. */
  async function replaceAllPlants(
    records: readonly PlantRecord[],
  ): Promise<void> {
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM plant_activities');
      await db.runAsync('DELETE FROM plants');

      for (const record of records) {
        const values = validatePlantInput({
          ...record,
          activities: record.activities,
        });
        const plantId = normalizePlantId(record.id);
        await db.runAsync(
          `INSERT INTO plants (
            id, category, species_common, variety, planted_date,
            latitude, longitude, accuracy_m, location_source,
            rootstock, pollination_type, pollination_type_other,
            pollination_group, notes, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            plantId,
            values.category,
            values.species_common,
            values.variety,
            values.planted_date,
            values.latitude,
            values.longitude,
            values.accuracy_m,
            values.location_source,
            values.rootstock,
            values.pollination_type,
            values.pollination_type_other,
            values.pollination_group,
            values.notes,
            record.created_at,
            record.updated_at,
          ],
        );
        await insertActivities(db, plantId, values.activities);
      }
    });
  }

  async function getDistinctSpeciesCommon(): Promise<string[]> {
    const rows = await db.getAllAsync<{ species_common: string | null }>(
      `SELECT species_common FROM plants
       WHERE species_common IS NOT NULL
         AND length(trim(species_common)) > 0`,
    );
    return groupSpeciesCommon(rows.map((row) => row.species_common));
  }

  return {
    getAllPlants,
    getPlantById,
    createPlant,
    updatePlant,
    updatePlantLocation,
    deletePlant,
    replaceAllPlants,
    getDistinctSpeciesCommon,
  };
}

export type PlantsRepository = ReturnType<typeof createPlantsRepository>;
