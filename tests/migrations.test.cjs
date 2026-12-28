const test = require('node:test');
const assert = require('node:assert/strict');

const {
  LAST_RESET_VERSION,
  MIGRATIONS,
  SCHEMA_VERSION,
  assertNonDestructiveMigrations,
  getSchemaVersion,
  migrate,
} = require('../.test-build/src/db/migrations.js');
const {
  createPlantsRepository,
} = require('../.test-build/src/db/plantsRepository.js');
const {
  openNodeDatabase,
} = require('./helpers/nodeDatabase.cjs');

const sample = {
  category: 'Fruit',
  species_common: 'Apple',
  variety: 'Braeburn',
  planted_date: '2026-09-01',
  latitude: -39.63948,
  longitude: 176.83902,
  accuracy_m: null,
  location_source: 'manual',
  rootstock: 'M9',
  pollination_type: 'Other',
  pollination_type_other: 'Granny Smith',
  pollination_group: 'A',
  notes: 'North row',
};

/**
 * A realistic v5 migration: one additive column, no table rebuild and no
 * data loss. It is not in MIGRATIONS on purpose; it only exists to prove the
 * machinery keeps records when the first real v5 arrives.
 */
const V5_ADD_TAG = {
  version: 5,
  statements: ['ALTER TABLE plants ADD COLUMN tag TEXT;'],
};

async function populatedV4Database() {
  const db = openNodeDatabase();
  await migrate(db);
  assert.equal(await getSchemaVersion(db), LAST_RESET_VERSION);

  let tick = Date.parse('2026-12-24T00:00:00.000Z');
  let id = 0;
  const repository = createPlantsRepository(db, {
    now: () => new Date((tick += 1000)),
    newId: () => `plant-${++id}`,
  });

  await repository.createPlant({
    ...sample,
    activities: {
      flowering: [9, 10],
      spray: [8],
      fruit_thinning: [11],
      feed: [7, 8],
      harvest: [3, 4],
      prune: [6],
    },
  });
  await repository.createPlant({
    ...sample,
    category: null,
    species_common: null,
    variety: 'Māori plum',
    planted_date: null,
    latitude: -41.29,
    longitude: 174.78,
    accuracy_m: 6.5,
    location_source: 'gps',
    rootstock: null,
    pollination_type: null,
    pollination_type_other: null,
    pollination_group: null,
    notes: null,
    activities: { prune: [12] },
  });

  return { db, repository };
}

test('the shipped schema is version 4 and no later migration drops plants', () => {
  assert.equal(SCHEMA_VERSION, 4);
  assert.equal(LAST_RESET_VERSION, 4);
  assert.equal(
    MIGRATIONS[MIGRATIONS.length - 1].version,
    SCHEMA_VERSION,
    'the last migration must be the current schema version',
  );
  assert.doesNotThrow(() => assertNonDestructiveMigrations(MIGRATIONS));
});

test('the guard rejects a post-v4 migration that drops a plant table', () => {
  for (const statement of [
    'DROP TABLE plants;',
    'DROP TABLE IF EXISTS plants;',
    'drop table plant_activities;',
    'BEGIN; DROP TABLE IF EXISTS plant_activities; COMMIT;',
  ]) {
    assert.throws(
      () =>
        assertNonDestructiveMigrations([
          { version: 5, statements: [statement] },
        ]),
      /must preserve user data/,
      statement,
    );
  }
});

test('the guard still allows the deliberate resets at v4 and earlier', () => {
  assert.doesNotThrow(() =>
    assertNonDestructiveMigrations([
      { version: 4, statements: ['DROP TABLE IF EXISTS plants;'] },
      { version: 3, statements: ['DROP TABLE IF EXISTS plant_activities;'] },
    ]),
  );
  // A statement that only mentions a plant table in a copy is not a drop.
  assert.doesNotThrow(() =>
    assertNonDestructiveMigrations([
      {
        version: 6,
        statements: ['CREATE TABLE plants_new AS SELECT * FROM plants;'],
      },
    ]),
  );
});

test('migrate refuses a destructive v5 before it touches the database', async () => {
  const { db } = await populatedV4Database();

  await assert.rejects(
    () =>
      migrate(db, [
        ...MIGRATIONS,
        {
          version: 5,
          statements: ['DROP TABLE plant_activities;', 'DROP TABLE plants;'],
        },
      ]),
    /must preserve user data/,
  );

  assert.equal(await getSchemaVersion(db), 4);
  const count = await db.getFirstAsync('SELECT COUNT(*) AS n FROM plants');
  assert.equal(count.n, 2);
  await db.closeAsync();
});

test('a populated v4 database upgrades to v5 with every record intact', async () => {
  const { db, repository } = await populatedV4Database();
  const before = await repository.getAllPlants();
  assert.equal(before.length, 2);

  await migrate(db, [...MIGRATIONS, V5_ADD_TAG]);

  assert.equal(await getSchemaVersion(db), 5);
  const after = await repository.getAllPlants();
  assert.deepEqual(after, before);

  const columns = await db.getAllAsync('PRAGMA table_info(plants)');
  assert.ok(columns.map((row) => row.name).includes('tag'));

  const activityCount = await db.getFirstAsync(
    'SELECT COUNT(*) AS n FROM plant_activities',
  );
  assert.equal(activityCount.n, 10);

  // Still additive: running the same list again changes nothing.
  await migrate(db, [...MIGRATIONS, V5_ADD_TAG]);
  assert.equal(await getSchemaVersion(db), 5);
  assert.deepEqual(await repository.getAllPlants(), before);
  await db.closeAsync();
});

test('a v5 migration that fails part way rolls back and leaves v4 usable', async () => {
  const { db, repository } = await populatedV4Database();
  const before = await repository.getAllPlants();

  await assert.rejects(() =>
    migrate(db, [
      ...MIGRATIONS,
      {
        version: 5,
        statements: [
          'ALTER TABLE plants ADD COLUMN tag TEXT;',
          // The column exists already, so SQLite rejects this statement.
          'ALTER TABLE plants ADD COLUMN tag TEXT;',
        ],
      },
    ]),
  );

  assert.equal(await getSchemaVersion(db), 4);
  const columns = await db.getAllAsync('PRAGMA table_info(plants)');
  assert.equal(
    columns.map((row) => row.name).includes('tag'),
    false,
    'the failed migration left a half-applied column behind',
  );
  assert.deepEqual(await repository.getAllPlants(), before);

  // The database still takes a correct migration afterwards.
  await migrate(db, [...MIGRATIONS, V5_ADD_TAG]);
  assert.equal(await getSchemaVersion(db), 5);
  assert.deepEqual(await repository.getAllPlants(), before);
  await db.closeAsync();
});
