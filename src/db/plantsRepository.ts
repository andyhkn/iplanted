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

function toPlant(row: PlantRecord): PlantRecord {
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
    pollination: row.pollination,
    notes: row.notes,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function createPlantsRepository(
  db: AppDatabase,
  options: RepositoryOptions = {},
) {
  const now = options.now ?? (() => new Date());
  const newId = options.newId ?? defaultId;

  async function getAllPlants(): Promise<PlantRecord[]> {
    const rows = await db.getAllAsync<PlantRecord>(
      'SELECT * FROM plants ORDER BY created_at DESC, id ASC',
    );
    return rows.map(toPlant);
  }

  async function getPlantById(id: string): Promise<PlantRecord | null> {
    const plantId = normalizePlantId(id);
    const row = await db.getFirstAsync<PlantRecord>(
      'SELECT * FROM plants WHERE id = ?',
      [plantId],
    );
    return row ? toPlant(row) : null;
  }

  async function createPlant(input: PlantInput): Promise<PlantRecord> {
    const values = validatePlantInput(input);
    const id = normalizePlantId(newId());
    const timestamp = now().toISOString();

    await db.runAsync(
      `INSERT INTO plants (
        id, category, species_common, variety, planted_date,
        latitude, longitude, accuracy_m, location_source,
        rootstock, pollination, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        values.pollination,
        values.notes,
        timestamp,
        timestamp,
      ],
    );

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

    const updatedAt = now().toISOString();
    await db.runAsync(
      `UPDATE plants SET
        category = ?, species_common = ?, variety = ?, planted_date = ?,
        latitude = ?, longitude = ?, accuracy_m = ?, location_source = ?,
        rootstock = ?, pollination = ?, notes = ?, updated_at = ?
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
        values.pollination,
        values.notes,
        updatedAt,
        plantId,
      ],
    );

    return {
      id: plantId,
      ...values,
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
    await db.runAsync('DELETE FROM plants WHERE id = ?', [plantId]);
    return true;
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
    getDistinctSpeciesCommon,
  };
}

export type PlantsRepository = ReturnType<typeof createPlantsRepository>;
