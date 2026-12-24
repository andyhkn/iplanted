import type { AppDatabase } from './database';

export const SCHEMA_VERSION = 1;

const CREATE_PLANTS_TABLE = `
CREATE TABLE IF NOT EXISTS plants (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(trim(id)) > 0),
  category TEXT,
  species_common TEXT,
  variety TEXT,
  planted_date TEXT,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  accuracy_m REAL,
  location_source TEXT NOT NULL,
  rootstock TEXT,
  pollination TEXT,
  notes TEXT,
  created_at TEXT NOT NULL CHECK (length(trim(created_at)) > 0),
  updated_at TEXT NOT NULL CHECK (length(trim(updated_at)) > 0),

  CHECK (
    NULLIF(TRIM(REPLACE(REPLACE(REPLACE(COALESCE(category, ''), char(9), ''), char(10), ''), char(13), '')), '') IS NOT NULL
    OR NULLIF(TRIM(REPLACE(REPLACE(REPLACE(COALESCE(species_common, ''), char(9), ''), char(10), ''), char(13), '')), '') IS NOT NULL
    OR NULLIF(TRIM(REPLACE(REPLACE(REPLACE(COALESCE(variety, ''), char(9), ''), char(10), ''), char(13), '')), '') IS NOT NULL
  ),
  CHECK (planted_date IS date(planted_date)),
  CHECK (latitude BETWEEN -90 AND 90),
  CHECK (longitude BETWEEN -180 AND 180),
  CHECK (accuracy_m IS NULL OR accuracy_m >= 0),
  CHECK (location_source IN ('gps', 'manual')),
  CHECK (location_source != 'manual' OR accuracy_m IS NULL)
);
`;

export interface Migration {
  version: number;
  statements: string[];
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    statements: [CREATE_PLANTS_TABLE],
  },
];

export async function getSchemaVersion(db: AppDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version',
  );
  return Number(row?.user_version ?? 0);
}

/**
 * Run each pending migration and its version bump in one transaction.
 * Running this again on an up-to-date database does nothing.
 */
export async function migrate(db: AppDatabase): Promise<void> {
  let current = await getSchemaVersion(db);

  for (const migration of MIGRATIONS) {
    if (migration.version <= current) {
      continue;
    }

    await db.withTransactionAsync(async () => {
      for (const statement of migration.statements) {
        await db.execAsync(statement);
      }
      // user_version is an internal integer, never user input.
      await db.execAsync(`PRAGMA user_version = ${migration.version}`);
    });

    current = migration.version;
  }
}
