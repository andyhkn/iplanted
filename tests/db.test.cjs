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
  category: 'Fruit',
  species_common: 'Apple',
  variety: 'Braeburn',
  planted_date: null,
  latitude: -39.63948,
  longitude: 176.83902,
  accuracy_m: null,
  location_source: 'manual',
  rootstock: null,
  pollination_type: null,
  pollination_type_other: null,
  pollination_group: null,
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
    category: 'Fruit',
    species_common: null,
    variety: null,
    planted_date: null,
    latitude: -39.6,
    longitude: 176.8,
    accuracy_m: null,
    location_source: 'manual',
    rootstock: null,
    pollination_type: null,
    pollination_type_other: null,
    pollination_group: null,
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

function fullRecord(overrides = {}) {
  return {
    id: 'replace-1',
    category: 'Berries',
    species_common: 'Blackcurrant',
    variety: null,
    planted_date: null,
    latitude: -36.85,
    longitude: 174.76,
    accuracy_m: null,
    location_source: 'manual',
    rootstock: null,
    pollination_type: null,
    pollination_type_other: null,
    pollination_group: null,
    notes: null,
    created_at: '2026-12-24T00:00:00.000Z',
    updated_at: '2026-12-24T00:00:00.000Z',
    activities: {
      flowering: [],
      spray: [],
      fruit_thinning: [],
      feed: [],
      harvest: [12],
      prune: [],
    },
    ...overrides,
  };
}

test('migration creates schema v4 with foreign keys on and is idempotent', async () => {
  const db = openNodeDatabase();
  assert.equal(await getSchemaVersion(db), 0);
  await migrate(db);
  assert.equal(await getSchemaVersion(db), SCHEMA_VERSION);
  assert.equal(SCHEMA_VERSION, 4);

  const pragma = await db.getFirstAsync('PRAGMA foreign_keys');
  assert.equal(pragma.foreign_keys, 1);

  const tables = await db.getAllAsync(
    "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
  );
  const names = tables.map((row) => row.name);
  assert.ok(names.includes('plants'));
  assert.ok(names.includes('plant_activities'));

  await migrate(db);
  assert.equal(await getSchemaVersion(db), 4);
  await db.closeAsync();
});

test('an old v1 database resets cleanly to v4', async () => {
  const db = openNodeDatabase();
  await db.execAsync(`
    CREATE TABLE plants (
      id TEXT PRIMARY KEY NOT NULL,
      category TEXT
    );
  `);
  await db.runAsync("INSERT INTO plants (id, category) VALUES ('old', 'Fruit tree')");
  await db.execAsync('PRAGMA user_version = 1');

  await migrate(db);
  assert.equal(await getSchemaVersion(db), 4);
  const count = await db.getFirstAsync('SELECT COUNT(*) AS n FROM plants');
  assert.equal(count.n, 0);
  const activities = await db.getFirstAsync(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'plant_activities'",
  );
  assert.equal(activities.name, 'plant_activities');
  await db.closeAsync();
});

test('a v2 database with records resets cleanly to v4', async () => {
  const db = openNodeDatabase();
  await db.execAsync(`
    CREATE TABLE plants (
      id TEXT PRIMARY KEY NOT NULL,
      category TEXT,
      pollination TEXT
    );
    CREATE TABLE plant_activities (
      plant_id TEXT NOT NULL,
      activity_type TEXT NOT NULL,
      month INTEGER NOT NULL,
      PRIMARY KEY (plant_id, activity_type, month)
    );
  `);
  await db.runAsync(
    "INSERT INTO plants (id, category, pollination) VALUES ('old', 'Fruit', 'Granny Smith')",
  );
  await db.runAsync(
    "INSERT INTO plant_activities (plant_id, activity_type, month) VALUES ('old', 'harvest', 3)",
  );
  await db.execAsync('PRAGMA user_version = 2');

  await migrate(db);
  assert.equal(await getSchemaVersion(db), 4);
  const count = await db.getFirstAsync('SELECT COUNT(*) AS n FROM plants');
  assert.equal(count.n, 0);
  const activityCount = await db.getFirstAsync(
    'SELECT COUNT(*) AS n FROM plant_activities',
  );
  assert.equal(activityCount.n, 0);

  const columns = await db.getAllAsync('PRAGMA table_info(plants)');
  const names = columns.map((row) => row.name);
  assert.ok(names.includes('pollination_type'));
  assert.ok(names.includes('pollination_type_other'));
  assert.ok(names.includes('pollination_group'));
  assert.equal(names.includes('pollination'), false);
  await db.closeAsync();
});

test('a v3 database with records resets cleanly to v4', async () => {
  const db = openNodeDatabase();
  await db.execAsync(`
    CREATE TABLE plants (
      id TEXT PRIMARY KEY NOT NULL,
      category TEXT
    );
    CREATE TABLE plant_activities (
      plant_id TEXT NOT NULL,
      activity_type TEXT NOT NULL,
      month INTEGER NOT NULL
    );
  `);
  await db.runAsync("INSERT INTO plants (id, category) VALUES ('old', 'Vines')");
  await db.runAsync(
    "INSERT INTO plant_activities (plant_id, activity_type, month) VALUES ('old', 'harvest', 3)",
  );
  await db.execAsync('PRAGMA user_version = 3');

  await migrate(db);
  assert.equal(await getSchemaVersion(db), 4);
  const count = await db.getFirstAsync('SELECT COUNT(*) AS n FROM plants');
  assert.equal(count.n, 0);
  const activityCount = await db.getFirstAsync(
    'SELECT COUNT(*) AS n FROM plant_activities',
  );
  assert.equal(activityCount.n, 0);

  for (const category of ['Vines', 'Herbs and spices']) {
    const insert = insertStatement({ category });
    await assert.rejects(
      () => db.runAsync(insert.sql, insert.params),
      undefined,
      category,
    );
  }
  for (const category of ['Fruit', 'Nut', 'Berries', 'Other']) {
    const insert = insertStatement({ id: `ok-${category}`, category });
    await db.runAsync(insert.sql, insert.params);
  }
  await db.closeAsync();
});

test('re-running migrate at v4 keeps the saved rows', async () => {
  const db = await freshDatabase();
  const repository = makeRepository(db);
  await repository.createPlant({
    ...sample,
    pollination_type: 'Type A',
    activities: { harvest: [4] },
  });

  await migrate(db);
  const all = await repository.getAllPlants();
  assert.equal(all.length, 1);
  assert.equal(all[0].pollination_type, 'Type A');
  assert.deepEqual(all[0].activities.harvest, [4]);
  await db.closeAsync();
});

test('CHECK constraints reject bad data on real SQLite', async () => {
  const db = await freshDatabase();

  const badRows = [
    [{ latitude: 91 }],
    [{ longitude: -181 }],
    [{ accuracy_m: -1 }],
    [{ location_source: 'other' }],
    [{ location_source: 'manual', accuracy_m: 5 }],
    [{ planted_date: '2026-02-30' }],
    [{ planted_date: '24/12/2026' }],
    [{ planted_date: '' }],
    [{ category: ' ' }],
    [{ id: '  ' }],
    [{ created_at: ' ' }],
    [{ category: 'Fruit tree' }],
    [{ category: 'Vines' }],
    [{ category: 'Herbs and spices' }],
    [{ pollination_type: 'Sometimes' }],
    [{ pollination_type: 'Unknown', pollination_type_other: 'Bee' }],
    [{ pollination_type: 'Self-fertile', pollination_type_other: 'Bee' }],
    [{ pollination_type: null, pollination_type_other: 'Bee' }],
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
  assert.deepEqual(created.activities.harvest, []);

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
    pollination_type: 'Other',
    pollination_type_other: 'Granny Smith',
    pollination_group: 'B',
    notes: 'South row',
    planted_date: '2026-09-01',
  });

  await repository.updatePlant(created.id, {
    ...sample,
    rootstock: null,
    pollination_type: null,
    pollination_type_other: null,
    pollination_group: null,
    notes: null,
    planted_date: null,
  });

  const row = await db.getFirstAsync(
    `SELECT rootstock, pollination_type, pollination_type_other,
       pollination_group, notes, planted_date
     FROM plants WHERE id = ?`,
    [created.id],
  );
  assert.deepEqual({ ...row }, {
    rootstock: null,
    pollination_type: null,
    pollination_type_other: null,
    pollination_group: null,
    notes: null,
    planted_date: null,
  });
  await db.closeAsync();
});

test('activities save, reload, update and clear with the plant', async () => {
  const db = await freshDatabase();
  const repository = makeRepository(db);
  const created = await repository.createPlant({
    ...sample,
    activities: {
      harvest: [10, 9, 10],
      feed: [2, 3],
      prune: [],
    },
  });

  assert.deepEqual(created.activities.harvest, [9, 10]);
  assert.deepEqual(created.activities.feed, [2, 3]);

  const loaded = await repository.getPlantById(created.id);
  assert.deepEqual(loaded.activities, created.activities);

  const updated = await repository.updatePlant(created.id, {
    ...sample,
    activities: { harvest: [], feed: [4] },
  });
  assert.deepEqual(updated.activities.harvest, []);
  assert.deepEqual(updated.activities.feed, [4]);

  const afterEdit = await repository.getPlantById(created.id);
  assert.deepEqual(afterEdit.activities.feed, [4]);
  assert.deepEqual(afterEdit.activities.harvest, []);

  const stillThere = await repository.updatePlantLocation(created.id, {
    latitude: -39.64,
    longitude: 176.84,
    location_source: 'manual',
    accuracy_m: null,
  });
  assert.deepEqual(stillThere.activities.feed, [4]);

  const preserved = await repository.updatePlant(created.id, {
    ...sample,
    variety: 'New variety',
  });
  assert.deepEqual(preserved.activities.feed, [4]);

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

test('GPS and manual positions keep exact coordinates, source and category through SQLite', async () => {
  const db = await freshDatabase();
  const repository = makeRepository(db);

  // GPS create, with an accuracy value.
  const gps = await repository.createPlant({
    ...sample,
    category: 'Fruit',
    species_common: 'Apple',
    latitude: -39.6394812,
    longitude: 176.8390245,
    accuracy_m: 6.5,
    location_source: 'gps',
  });
  assert.equal(gps.latitude, -39.6394812);
  assert.equal(gps.longitude, 176.8390245);
  assert.equal(gps.accuracy_m, 6.5);
  assert.equal(gps.location_source, 'gps');
  assert.equal(gps.category, 'Fruit');

  // Manual create, with no accuracy.
  const manual = await repository.createPlant({
    ...sample,
    category: 'Berries',
    species_common: 'Blueberry',
    latitude: -36.848461,
    longitude: 174.763336,
    accuracy_m: null,
    location_source: 'manual',
  });
  assert.equal(manual.latitude, -36.848461);
  assert.equal(manual.longitude, 174.763336);
  assert.equal(manual.accuracy_m, null);
  assert.equal(manual.location_source, 'manual');
  assert.equal(manual.category, 'Berries');

  // A GPS move to a manual position clears the accuracy and keeps category.
  const movedManual = await repository.updatePlantLocation(gps.id, {
    latitude: -41.2865123,
    longitude: 174.7762345,
    accuracy_m: null,
    location_source: 'manual',
  });
  assert.equal(movedManual.latitude, -41.2865123);
  assert.equal(movedManual.longitude, 174.7762345);
  assert.equal(movedManual.accuracy_m, null);
  assert.equal(movedManual.location_source, 'manual');
  assert.equal(movedManual.category, 'Fruit');
  assert.equal(movedManual.species_common, 'Apple');

  // A manual move to a GPS position stores the accuracy and source.
  const movedGps = await repository.updatePlantLocation(manual.id, {
    latitude: -37.6854911,
    longitude: 176.1671234,
    accuracy_m: 4.2,
    location_source: 'gps',
  });
  assert.equal(movedGps.latitude, -37.6854911);
  assert.equal(movedGps.longitude, 176.1671234);
  assert.equal(movedGps.accuracy_m, 4.2);
  assert.equal(movedGps.location_source, 'gps');
  assert.equal(movedGps.category, 'Berries');

  // Read back from a fresh query, not only the returned record.
  const all = await repository.getAllPlants();
  const storedGps = all.find((plant) => plant.id === gps.id);
  assert.equal(storedGps.latitude, -41.2865123);
  assert.equal(storedGps.longitude, 174.7762345);
  assert.equal(storedGps.location_source, 'manual');
  assert.equal(storedGps.category, 'Fruit');
  const storedManual = all.find((plant) => plant.id === manual.id);
  assert.equal(storedManual.latitude, -37.6854911);
  assert.equal(storedManual.longitude, 176.1671234);
  assert.equal(storedManual.accuracy_m, 4.2);
  assert.equal(storedManual.location_source, 'gps');
  assert.equal(storedManual.category, 'Berries');

  const row = await db.getFirstAsync(
    'SELECT latitude, longitude, accuracy_m, location_source, category FROM plants WHERE id = ?',
    [gps.id],
  );
  assert.deepEqual({ ...row }, {
    latitude: -41.2865123,
    longitude: 174.7762345,
    accuracy_m: null,
    location_source: 'manual',
    category: 'Fruit',
  });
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
  await assert.rejects(
    () => repository.createPlant({ ...sample, category: 'Nut', species_common: 'Apple' }),
    /belongs under Fruit/i,
  );

  const count = await db.getFirstAsync('SELECT COUNT(*) AS n FROM plants');
  assert.equal(count.n, 0);
  await db.closeAsync();
});

test('activity rows reject orphans, duplicates and bad months', async () => {
  const db = await freshDatabase();
  const repository = makeRepository(db);
  const created = await repository.createPlant(sample);

  await assert.rejects(
    () =>
      db.runAsync(
        "INSERT INTO plant_activities (plant_id, activity_type, month) VALUES ('missing', 'harvest', 3)",
      ),
    /FOREIGN KEY/i,
  );

  await db.runAsync(
    "INSERT INTO plant_activities (plant_id, activity_type, month) VALUES (?, 'harvest', 3)",
    [created.id],
  );
  await assert.rejects(
    () =>
      db.runAsync(
        "INSERT INTO plant_activities (plant_id, activity_type, month) VALUES (?, 'harvest', 3)",
        [created.id],
      ),
    /UNIQUE/i,
  );

  for (const [type, month] of [
    ['water', 3],
    ['harvest', 0],
    ['harvest', 13],
    ['harvest', 3.5],
  ]) {
    await assert.rejects(
      () =>
        db.runAsync(
          'INSERT INTO plant_activities (plant_id, activity_type, month) VALUES (?, ?, ?)',
          [created.id, type, month],
        ),
      undefined,
      `${type} ${month}`,
    );
  }

  await db.closeAsync();
});

test('deleting a plant cascades to its activities', async () => {
  const db = await freshDatabase();
  const repository = makeRepository(db);
  const created = await repository.createPlant({
    ...sample,
    activities: { harvest: [9], prune: [6] },
  });

  let count = await db.getFirstAsync(
    'SELECT COUNT(*) AS n FROM plant_activities WHERE plant_id = ?',
    [created.id],
  );
  assert.equal(count.n, 2);

  assert.equal(await repository.deletePlant(created.id), true);
  count = await db.getFirstAsync('SELECT COUNT(*) AS n FROM plant_activities');
  assert.equal(count.n, 0);
  await db.closeAsync();
});

test('replaceAllPlants swaps every record and activity in one transaction', async () => {
  const db = await freshDatabase();
  const repository = makeRepository(db);
  await repository.createPlant(sample);

  const first = fullRecord({ id: 'replace-1' });
  const second = fullRecord({
    id: 'replace-2',
    category: 'Fruit',
    species_common: 'Grape',
    variety: 'Māori grape',
    latitude: -41.29,
    longitude: 174.78,
    activities: {
      flowering: [11],
      spray: [],
      fruit_thinning: [],
      feed: [],
      harvest: [],
      prune: [7],
    },
  });

  await repository.replaceAllPlants([first, second]);
  const all = await repository.getAllPlants();
  assert.equal(all.length, 2);
  const loadedFirst = await repository.getPlantById('replace-1');
  assert.equal(loadedFirst.species_common, 'Blackcurrant');
  assert.deepEqual(loadedFirst.activities.harvest, [12]);
  const loadedSecond = await repository.getPlantById('replace-2');
  assert.equal(loadedSecond.variety, 'Māori grape');
  assert.deepEqual(loadedSecond.activities.prune, [7]);
  await db.closeAsync();
});

test('replaceAllPlants rolls back and keeps original records on failure', async () => {
  const db = await freshDatabase();
  const repository = makeRepository(db);
  const original = await repository.createPlant({
    ...sample,
    activities: { harvest: [9] },
  });

  const duplicate = fullRecord({ id: 'same-id' });

  await assert.rejects(() =>
    repository.replaceAllPlants([duplicate, { ...duplicate }]),
  );

  const all = await repository.getAllPlants();
  assert.equal(all.length, 1);
  assert.equal(all[0].id, original.id);
  assert.deepEqual(all[0].activities.harvest, [9]);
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
  await repository.createPlant({
    ...sample,
    activities: { harvest: [12] },
  });
  await first.closeAsync();

  const second = openNodeDatabase(filename);
  await migrate(second);
  const reopened = await createPlantsRepository(second).getAllPlants();
  assert.equal(reopened.length, 1);
  assert.equal(reopened[0].species_common, 'Apple');
  assert.deepEqual(reopened[0].activities.harvest, [12]);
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
