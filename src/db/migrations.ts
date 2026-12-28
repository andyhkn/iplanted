import type { AppDatabase } from './database';

export const SCHEMA_VERSION = 4;

const CREATE_PLANTS_TABLE_V1 = `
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

// Version 2 is the first baseline schema; future migrations (v3+) must preserve user data.
const CREATE_PLANTS_TABLE_V2 = `
CREATE TABLE plants (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(trim(id)) > 0),
  category TEXT CHECK (
    category IS NULL OR category IN (
      'Fruit', 'Nut', 'Berries', 'Vines', 'Herbs and spices', 'Other'
    )
  ),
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

// Version 3 is the current clean baseline; once real orchard data exists in the standalone app, future migrations (v4+) must preserve user data.
const CREATE_PLANTS_TABLE_V3 = `
CREATE TABLE plants (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(trim(id)) > 0),
  category TEXT CHECK (
    category IS NULL OR category IN (
      'Fruit', 'Nut', 'Berries', 'Vines', 'Herbs and spices', 'Other'
    )
  ),
  species_common TEXT,
  variety TEXT,
  planted_date TEXT,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  accuracy_m REAL,
  location_source TEXT NOT NULL,
  rootstock TEXT,
  pollination_type TEXT CHECK (
    pollination_type IS NULL OR pollination_type IN (
      'Self-fertile',
      'Partially self-fertile',
      'Requires cross-pollination',
      'Type A',
      'Type B',
      'Male',
      'Female',
      'Not applicable',
      'Unknown',
      'Other'
    )
  ),
  pollination_type_other TEXT,
  pollination_group TEXT,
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
  CHECK (location_source != 'manual' OR accuracy_m IS NULL),
  CHECK (pollination_type IS 'Other' OR pollination_type_other IS NULL)
);
`;

// Version 4 narrows the category list to 4 categories. This is still a clean
// reset for the Expo Go sandbox. Once real orchard data exists in the
// standalone app, v5+ migrations MUST preserve user data instead of dropping
// tables.
const CREATE_PLANTS_TABLE_V4 = `
CREATE TABLE plants (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(trim(id)) > 0),
  category TEXT CHECK (
    category IS NULL OR category IN ('Fruit', 'Nut', 'Berries', 'Other')
  ),
  species_common TEXT,
  variety TEXT,
  planted_date TEXT,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  accuracy_m REAL,
  location_source TEXT NOT NULL,
  rootstock TEXT,
  pollination_type TEXT CHECK (
    pollination_type IS NULL OR pollination_type IN (
      'Self-fertile',
      'Partially self-fertile',
      'Requires cross-pollination',
      'Type A',
      'Type B',
      'Male',
      'Female',
      'Not applicable',
      'Unknown',
      'Other'
    )
  ),
  pollination_type_other TEXT,
  pollination_group TEXT,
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
  CHECK (location_source != 'manual' OR accuracy_m IS NULL),
  CHECK (pollination_type IS 'Other' OR pollination_type_other IS NULL)
);
`;

const CREATE_ACTIVITIES_TABLE = `
CREATE TABLE plant_activities (
  plant_id TEXT NOT NULL,
  activity_type TEXT NOT NULL,
  month INTEGER NOT NULL,

  PRIMARY KEY (plant_id, activity_type, month),
  FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE CASCADE,
  CHECK (activity_type IN ('flowering', 'spray', 'fruit_thinning', 'feed', 'harvest', 'prune')),
  CHECK (typeof(month) = 'integer' AND month BETWEEN 1 AND 12)
);
`;

const CREATE_ACTIVITIES_INDEX = `
CREATE INDEX idx_plant_activities_lookup
  ON plant_activities (activity_type, month, plant_id);
`;

export interface Migration {
  version: number;
  statements: string[];
}

/**
 * Version 4 is the last deliberate reset. Versions 5 and later must preserve
 * saved orchard records, so a migration for those versions may never drop the
 * plant tables.
 */
export const LAST_RESET_VERSION = 4;

const DESTRUCTIVE_STATEMENT =
  /\bDROP\s+TABLE\s+(?:IF\s+EXISTS\s+)?(?:plants|plant_activities)\b/i;

/**
 * Throw when a migration from version 5 onward would drop the user tables.
 * `migrate` runs this before it opens a transaction, so a destructive
 * migration can never reach a real database.
 */
export function assertNonDestructiveMigrations(
  migrations: readonly Migration[],
): void {
  for (const migration of migrations) {
    if (migration.version <= LAST_RESET_VERSION) {
      continue;
    }
    for (const statement of migration.statements) {
      if (DESTRUCTIVE_STATEMENT.test(statement)) {
        throw new Error(
          `Migration ${migration.version} drops a plant table. ` +
            `Versions after ${LAST_RESET_VERSION} must preserve user data.`,
        );
      }
    }
  }
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    statements: [CREATE_PLANTS_TABLE_V1],
  },
  {
    version: 2,
    statements: [
      // v1 Expo Go data is test data and does not need to survive this reset.
      'DROP TABLE IF EXISTS plant_activities;',
      'DROP TABLE IF EXISTS plants;',
      CREATE_PLANTS_TABLE_V2,
      CREATE_ACTIVITIES_TABLE,
      CREATE_ACTIVITIES_INDEX,
    ],
  },
  {
    version: 3,
    statements: [
      // Existing v2 Expo Go data is test data and does not need to survive.
      'DROP TABLE IF EXISTS plant_activities;',
      'DROP TABLE IF EXISTS plants;',
      CREATE_PLANTS_TABLE_V3,
      CREATE_ACTIVITIES_TABLE,
      CREATE_ACTIVITIES_INDEX,
    ],
  },
  {
    version: 4,
    statements: [
      // Existing v3 Expo Go data is test data and does not need to survive.
      'DROP TABLE IF EXISTS plant_activities;',
      'DROP TABLE IF EXISTS plants;',
      CREATE_PLANTS_TABLE_V4,
      CREATE_ACTIVITIES_TABLE,
      CREATE_ACTIVITIES_INDEX,
    ],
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
export async function migrate(
  db: AppDatabase,
  migrations: readonly Migration[] = MIGRATIONS,
): Promise<void> {
  assertNonDestructiveMigrations(migrations);

  let current = await getSchemaVersion(db);

  for (const migration of migrations) {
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
