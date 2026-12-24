const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  getSchemaVersion,
  migrate,
  SCHEMA_VERSION,
} = require('../.test-build/src/db/migrations.js');
const {
  createPlantsRepository,
} = require('../.test-build/src/db/plantsRepository.js');
const {
  openNodeDatabase,
} = require('./helpers/nodeDatabase.cjs');

const sample = {
  category: 'Fruit tree',
  species_common: 'Apple',
  variety: 'Braeburn',
  planted_date: null,
  latitude: -39.63948,
  longitude: 176.83902,
  accuracy_m: null,
  location_source: 'manual',
  rootstock: null,
  pollination: null,
  notes: null,
};

async function freshDatabase() {
  const db = openNodeDatabase();
  await migrate(db);
  return db;
}

function makeRepository(db) {
  let tick = Date.parse('2026-12-24T00:00:00.000Z');
  let id = 0;
  return createPlantsRepository(db, {
    now: () => new Date((tick += 1000)),
    newId: () => `plant-${++id}`,
  });
}

function insertStatement(overrides = {}) {
  const row = {
    id: 'raw-1',
    category: 'Fruit tree',
    species_common: null,
    variety: null,
    planted_date: null,
    latitude: -39.6,
    longitude: 176.8,
    accuracy_m: null,
    location_source: 'manual',
    rootstock: null,
    pollination: null,
    notes: null,
    created_at: '2026-12-24T00:00:00.000Z',
    updated_at: '2026-12-24T00:00:00.000Z',
    ...overrides,
  };
  const columns = Object.keys(row);
  return {
    sql: `INSERT INTO plants (${columns.join(', ')}) VALUES (${columns
      .map(() => '?')
      .join(', ')})`,
    params: columns.map((column) => row[column]),
  };
}

test('migration creates the schema and is idempotent', async () => {
  const db = openNodeDatabase();
  assert.equal(await getSchemaVersion(db), 0);
  await migrate(db);
  assert.equal(await getSchemaVersion(db), SCHEMA_VERSION);
  await migrate(db);
  assert.equal(await getSchemaVersion(db), SCHEMA_VERSION);

  const table = await db.getFirstAsync(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'plants'",
  );
  assert.equal(table.name, 'plants');
  await db.closeAsync();
});

test('CHECK constraints reject bad data on real SQLite', async () => {
  const db = await freshDatabase();

  const badRows = [
    [{ latitude: 91 }, 'latitude'],
    [{ longitude: -181 }, 'longitude'],
    [{ accuracy_m: -1 }, 'accuracy_m'],
    [{ location_source: 'other' }, 'location_source'],
    [{ location_source: 'manual', accuracy_m: 5 }],
    [{ planted_date: '2026-02-30' }],
    [{ planted_date: '24/12/2026' }],
    [{ planted_date: '' }],
    [{ category: ' ', species_common: '\t', variety: '\n' }],
    [{ id: '  ' }],
    [{ created_at: ' ' }],
  ];

  for (const [overrides] of badRows) {
    const insert = insertStatement(overrides);
    await assert.rejects(
      () => db.runAsync(insert.sql, insert.params),
      undefined,
      JSON.stringify(overrides),
    );
  }

  const good = insertStatement({ planted_date: '2026-12-24' });
  await db.runAsync(good.sql, good.params);
  const count = await db.getFirstAsync('SELECT COUNT(*) AS n FROM plants');
  assert.equal(count.n, 1);
  await db.closeAsync();
});

test('the same bad row succeeds when the CHECKs are absent', async () => {
  const db = openNodeDatabase();
  await db.execAsync(`
    CREATE TABLE plants_unchecked (
      id TEXT PRIMARY KEY NOT NULL,
      category TEXT,
      latitude REAL,
      longitude REAL,
      planted_date TEXT
    );
  `);
  await db.runAsync(
    'INSERT INTO plants_unchecked (id, category, latitude, longitude, planted_date) VALUES (?, ?, ?, ?, ?)',
    ['raw', 'Fruit tree', 999, 999, '2026-02-30'],
  );
  const row = await db.getFirstAsync('SELECT latitude FROM plants_unchecked');
  assert.equal(row.latitude, 999);
  await db.closeAsync();
});

test('repository creates, reads, updates and deletes a plant', async () => {
  const db = await freshDatabase();
  const repository = makeRepository(db);

  const created = await repository.createPlant(sample);
  assert.equal(created.id, 'plant-1');
  assert.equal(created.created_at, '2026-12-24T00:00:01.000Z');
  assert.equal(created.updated_at, created.created_at);

  const all = await repository.getAllPlants();
  assert.equal(all.length, 1);
  assert.equal(all[0].variety, 'Braeburn');

  const loaded = await repository.getPlantById('plant-1');
  assert.deepEqual(loaded, created);

  const updated = await repository.updatePlant('plant-1', {
    ...sample,
    species_common: 'Pear',
    variety: 'Packham',
    planted_date: '2026-08-01',
    notes: '  ',
  });
  assert.equal(updated.species_common, 'Pear');
  assert.equal(updated.variety, 'Packham');
  assert.equal(updated.planted_date, '2026-08-01');
  assert.equal(updated.notes, null);
  assert.equal(updated.created_at, created.created_at);
  assert.notEqual(updated.updated_at, created.updated_at);

  assert.equal(await repository.deletePlant('plant-1'), true);
  assert.equal(await repository.getPlantById('plant-1'), null);
  assert.equal(await repository.deletePlant('plant-1'), false);
  await db.closeAsync();
});

test('clearing optional fields writes SQL NULL', async () => {
  const db = await freshDatabase();
  const repository = makeRepository(db);
  const created = await repository.createPlant({
    ...sample,
    rootstock: 'M9',
    pollination: 'Granny Smith',
    notes: 'South row',
    planted_date: '2026-09-01',
  });

  await repository.updatePlant(created.id, {
    ...sample,
    rootstock: null,
    pollination: null,
    notes: null,
    planted_date: null,
  });

  const row = await db.getFirstAsync(
    'SELECT rootstock, pollination, notes, planted_date FROM plants WHERE id = ?',
    [created.id],
  );
  assert.deepEqual({ ...row }, {
    rootstock: null,
    pollination: null,
    notes: null,
    planted_date: null,
  });
  await db.closeAsync();
});

test('location update keeps the plant fields and changes its position', async () => {
  const db = await freshDatabase();
  const repository = makeRepository(db);
  const created = await repository.createPlant({
    ...sample,
    location_source: 'gps',
    accuracy_m: 4.2,
  });

  const moved = await repository.updatePlantLocation(created.id, {
    latitude: -39.64,
    longitude: 176.84,
    location_source: 'manual',
    accuracy_m: null,
  });

  assert.equal(moved.latitude, -39.64);
  assert.equal(moved.longitude, 176.84);
  assert.equal(moved.accuracy_m, null);
  assert.equal(moved.location_source, 'manual');
  assert.equal(moved.variety, 'Braeburn');
  assert.equal(moved.created_at, created.created_at);

  await assert.rejects(
    () =>
      repository.updatePlantLocation(created.id, {
        latitude: -39.64,
        longitude: 176.84,
        location_source: 'manual',
        accuracy_m: 3,
      }),
    /manual map position/i,
  );
  await db.closeAsync();
});

test('repository rejects invalid input before it reaches SQL', async () => {
  const db = await freshDatabase();
  const repository = makeRepository(db);

  await assert.rejects(
    () => repository.createPlant({ ...sample, category: null, species_common: null, variety: null }),
    /at least one/i,
  );
  await assert.rejects(
    () => repository.createPlant({ ...sample, latitude: 200 }),
    /latitude/i,
  );
  await assert.rejects(
    () => repository.createPlant({ ...sample, planted_date: '2026-02-30' }),
    /calendar date/i,
  );

  const count = await db.getFirstAsync('SELECT COUNT(*) AS n FROM plants');
  assert.equal(count.n, 0);
  await db.closeAsync();
});

test('distinct species are grouped case-insensitively', async () => {
  const db = await freshDatabase();
  const repository = makeRepository(db);

  await repository.createPlant({ ...sample, species_common: 'apple' });
  await repository.createPlant({ ...sample, species_common: 'Apple' });
  await repository.createPlant({ ...sample, species_common: 'Pear' });
  await repository.createPlant({ ...sample, species_common: '  ' });

  assert.deepEqual(await repository.getDistinctSpeciesCommon(), [
    'Apple',
    'Pear',
  ]);
  await db.closeAsync();
});

test('records persist across close and reopen', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'iplanted-test-'));
  const filename = path.join(directory, 'iplanted.db');

  const first = openNodeDatabase(filename);
  await migrate(first);
  const repository = makeRepository(first);
  await repository.createPlant(sample);
  await first.closeAsync();

  const second = openNodeDatabase(filename);
  await migrate(second);
  const reopened = await createPlantsRepository(second).getAllPlants();
  assert.equal(reopened.length, 1);
  assert.equal(reopened[0].species_common, 'Apple');
  await second.closeAsync();

  fs.rmSync(directory, { recursive: true, force: true });
});

test('missing ids and unknown plants return clean results', async () => {
  const db = await freshDatabase();
  const repository = makeRepository(db);

  await assert.rejects(() => repository.getPlantById('   '), /id is required/i);
  assert.equal(await repository.updatePlant('missing', sample), null);
  assert.equal(
    await repository.updatePlantLocation('missing', {
      latitude: -39.6,
      longitude: 176.8,
      location_source: 'manual',
      accuracy_m: null,
    }),
    null,
  );
  await db.closeAsync();
});
