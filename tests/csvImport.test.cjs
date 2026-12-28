const test = require('node:test');
const assert = require('node:assert/strict');

const {
  CSV_COLUMNS,
  buildPlantsCsv,
} = require('../.test-build/src/features/csvFormat.js');
const {
  parseCsvImport,
} = require('../.test-build/src/features/csvImportFormat.js');
const {
  migrate,
} = require('../.test-build/src/db/migrations.js');
const {
  createPlantsRepository,
} = require('../.test-build/src/db/plantsRepository.js');
const { openNodeDatabase } = require('./helpers/nodeDatabase.cjs');

const UNREADABLE =
  "We couldn't read this file. Please check that it is a valid CSV.";

function record(overrides = {}) {
  return {
    id: 'p1',
    category: 'Fruit',
    species_common: 'Apple',
    variety: 'Braeburn',
    planted_date: '2026-12-24',
    latitude: -41.2865,
    longitude: 174.7762,
    accuracy_m: null,
    location_source: 'manual',
    rootstock: 'M9',
    pollination_type: 'Other',
    pollination_type_other: 'Granny Smith',
    pollination_group: 'B',
    notes: 'North row',
    created_at: '2026-12-24T00:00:00.000Z',
    updated_at: '2026-12-24T00:00:00.000Z',
    activities: {
      flowering: [],
      spray: [],
      fruit_thinning: [],
      feed: [],
      harvest: [],
      prune: [],
    },
    ...overrides,
  };
}

function makeRow(overrides = {}) {
  const row = {
    id: 'p1',
    category: 'Fruit',
    species_common: 'Apple',
    variety: '',
    planted_date: '',
    latitude: '-41.2',
    longitude: '174.7',
    accuracy_m: '',
    location_source: 'manual',
    rootstock: '',
    pollination_type: '',
    pollination_type_other: '',
    pollination_group: '',
    notes: '',
    created_at: '2026-12-24T00:00:00.000Z',
    updated_at: '2026-12-24T00:00:00.000Z',
    flowering_months: '',
    spray_months: '',
    fruit_thinning_months: '',
    feed_months: '',
    harvest_months: '',
    prune_months: '',
    ...overrides,
  };
  return CSV_COLUMNS.map((column) =>
    String(row[column] ?? '').includes(',')
      ? `"${String(row[column]).replace(/"/g, '""')}"`
      : String(row[column] ?? ''),
  ).join(',');
}

function csvWith(rows) {
  return `\uFEFF${CSV_COLUMNS.join(',')}\r\n${rows.join('\r\n')}\r\n`;
}

async function openRepository() {
  const db = openNodeDatabase();
  await migrate(db);
  return { db, repository: createPlantsRepository(db) };
}

test('export, parse, save and export again gives the same file', async () => {
  const originals = [
    record({
      id: 'p1',
      created_at: '2026-12-24T00:00:03.000Z',
      updated_at: '2026-12-24T00:00:03.000Z',
      variety: 'Māori apple, early',
      notes: 'Line one\r\nLine two, with "quotes"',
      activities: {
        flowering: [10, 11],
        spray: [9],
        fruit_thinning: [11, 12],
        feed: [8, 9],
        harvest: [3, 4],
        prune: [7],
      },
    }),
    record({
      id: 'p2',
      created_at: '2026-12-24T00:00:02.000Z',
      updated_at: '2026-12-24T00:00:02.000Z',
      category: 'Fruit',
      species_common: 'Grape',
      variety: '=SUM(1,2)',
      latitude: -36.8485,
      longitude: 174.7633,
      location_source: 'gps',
      accuracy_m: 6.5,
      rootstock: null,
      pollination_type: null,
      pollination_type_other: null,
      pollination_group: null,
      notes: '+plus note',
      planted_date: null,
    }),
    record({
      id: 'p3',
      created_at: '2026-12-24T00:00:01.000Z',
      updated_at: '2026-12-24T00:00:01.000Z',
      category: 'Other',
      species_common: 'Olive',
      variety: '@custom',
      latitude: -45.8788,
      longitude: 170.5028,
      planted_date: '2026-01-31',
    }),
  ];

  const first = buildPlantsCsv(originals);
  const parsed = parseCsvImport(first);
  assert.equal(parsed.ok, true, parsed.ok ? '' : parsed.message);
  assert.equal(parsed.plants.length, 3);
  assert.equal(parsed.activityCount, 10);
  assert.equal(parsed.plants[0].variety, 'Māori apple, early');
  assert.equal(parsed.plants[0].notes, 'Line one\r\nLine two, with "quotes"');
  assert.equal(parsed.plants[1].variety, '=SUM(1,2)');
  assert.equal(parsed.plants[1].accuracy_m, 6.5);
  assert.equal(parsed.plants[1].rootstock, null);
  assert.deepEqual(parsed.plants[0].activities.harvest, [3, 4]);

  // An import writes fresh ids and fresh saved times, so compare the saved
  // rows in id order instead of the original text.
  const { db, repository } = await openRepository();
  await repository.replaceAllPlants(parsed.plants);
  const loaded = await repository.getAllPlants();
  assert.equal(loaded.length, 3);
  const byId = (left, right) => left.id.localeCompare(right.id);
  assert.equal(
    buildPlantsCsv([...loaded].sort(byId)),
    buildPlantsCsv([...parsed.plants].sort(byId)),
  );
  await db.closeAsync();
});

test('an empty export is a valid import and stays empty', async () => {
  const csv = buildPlantsCsv([]);
  const parsed = parseCsvImport(csv);
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.plants, []);
  assert.equal(parsed.activityCount, 0);

  const { db, repository } = await openRepository();
  await repository.replaceAllPlants(parsed.plants);
  assert.equal((await repository.getAllPlants()).length, 0);
  await db.closeAsync();
});

test('the header must be the exact 22 columns', () => {
  const missing = CSV_COLUMNS.slice(0, 21).join(',');
  const result = parseCsvImport(`${missing}\r\n${makeRow()}\r\n`);
  assert.equal(result.ok, false);
  assert.equal(result.message, "This file doesn't appear to be an iPlanted CSV file.");

  const reordered = [...CSV_COLUMNS];
  [reordered[1], reordered[2]] = [reordered[2], reordered[1]];
  const swapped = parseCsvImport(
    `\uFEFF${reordered.join(',')}\r\n${makeRow()}\r\n`,
  );
  assert.equal(swapped.ok, false);

  assert.equal(parseCsvImport('').ok, false);
  assert.equal(parseCsvImport('hello world').ok, false);
});

test('messy categories are repaired without losing a custom name', () => {
  // Unknown category, bundled species: the species' real category wins.
  const treeApple = parseCsvImport(
    csvWith([makeRow({ category: 'Tree', species_common: 'Apple' })]),
  );
  assert.equal(treeApple.ok, true, treeApple.ok ? '' : treeApple.message);
  assert.equal(treeApple.plants[0].category, 'Fruit');

  // Unknown category, custom species: Other, and the name is kept as typed.
  const herbYuzu = parseCsvImport(
    csvWith([makeRow({ category: 'Herb', species_common: 'Yuzu' })]),
  );
  assert.equal(herbYuzu.ok, true, herbYuzu.ok ? '' : herbYuzu.message);
  assert.equal(herbYuzu.plants[0].category, 'Other');
  assert.equal(herbYuzu.plants[0].species_common, 'Yuzu');

  // Empty category, custom name only: the plant lands under Other.
  const nameOnly = parseCsvImport(
    csvWith([makeRow({ category: '', species_common: '', variety: 'Seedling 3' })]),
  );
  assert.equal(nameOnly.ok, true, nameOnly.ok ? '' : nameOnly.message);
  assert.equal(nameOnly.plants[0].category, 'Other');
  assert.equal(nameOnly.plants[0].variety, 'Seedling 3');

  // A known category takes the bundled spelling, whatever the file says.
  const lower = parseCsvImport(
    csvWith([makeRow({ category: 'fruit', species_common: 'Apple' })]),
  );
  assert.equal(lower.ok, true, lower.ok ? '' : lower.message);
  assert.equal(lower.plants[0].category, 'Fruit');

  // A known category with a custom species keeps both as typed.
  const custom = parseCsvImport(
    csvWith([makeRow({ category: 'Fruit', species_common: 'Plumcot' })]),
  );
  assert.equal(custom.ok, true, custom.ok ? '' : custom.message);
  assert.equal(custom.plants[0].species_common, 'Plumcot');
  assert.equal(custom.plants[0].category, 'Fruit');

  const mismatch = parseCsvImport(
    csvWith([makeRow({ category: 'Nut', species_common: 'Apple' })]),
  );
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.message, "Some species don't match their selected category.");
  assert.match(mismatch.hints[0], /^Row 2: Apple belongs under Fruit, not Nut\.$/);
});

test('invalid months are rejected in every possible way', () => {
  for (const value of ['13', '0', '9;9', '9-10', 'Sep', '9;', ' 9 ; 10']) {
    const result = parseCsvImport(
      csvWith([makeRow({ harvest_months: value })]),
    );
    assert.equal(result.ok, false, value);
    assert.equal(result.message, "Some activity months aren't valid.", value);
  }

  const good = parseCsvImport(
    csvWith([makeRow({ harvest_months: '11;9;10' })]),
  );
  assert.equal(good.ok, true);
  assert.deepEqual(good.plants[0].activities.harvest, [9, 10, 11]);
});

test('every import gets a fresh id and a fresh saved time', () => {
  const now = new Date('2026-12-24T01:02:03.000Z');
  const result = parseCsvImport(
    csvWith([
      makeRow({ id: '', created_at: '', updated_at: '' }),
      makeRow({ id: 'same' }),
      makeRow({ id: 'same' }),
    ]),
    now,
  );
  assert.equal(result.ok, true, result.ok ? '' : result.message);
  const ids = result.plants.map((plant) => plant.id);
  assert.equal(new Set(ids).size, 3);
  for (const plant of result.plants) {
    assert.equal(plant.created_at, '2026-12-24T01:02:03.000Z');
    assert.equal(plant.updated_at, '2026-12-24T01:02:03.000Z');
  }

  const blanks = parseCsvImport(csvWith([makeRow({ id: '   ' })]));
  assert.equal(blanks.ok, true);
  assert.ok(blanks.plants[0].id.length > 0);

  const supplied = parseCsvImport(
    csvWith([makeRow({ id: '' })]),
    undefined,
    () => 'fixed-id',
  );
  assert.equal(supplied.ok, true);
  assert.equal(supplied.plants[0].id, 'fixed-id');
});

test('positions, sources and accuracy are validated', () => {
  assert.equal(
    parseCsvImport(csvWith([makeRow({ latitude: '100' })])).message,
    'Some map positions are outside the allowed range.',
  );
  assert.equal(
    parseCsvImport(csvWith([makeRow({ longitude: '181' })])).message,
    'Some map positions are outside the allowed range.',
  );
  assert.equal(
    parseCsvImport(csvWith([makeRow({ latitude: 'abc' })])).message,
    'Some map positions are outside the allowed range.',
  );
  assert.equal(
    parseCsvImport(csvWith([makeRow({ location_source: 'other' })])).message,
    "Some plants don't say whether the position came from GPS or a tap.",
  );
  // A tapped position has no GPS accuracy, so that cell is ignored.
  const tappedWithAccuracy = parseCsvImport(
    csvWith([makeRow({ location_source: 'manual', accuracy_m: '5' })]),
  );
  assert.equal(tappedWithAccuracy.ok, true);
  assert.equal(tappedWithAccuracy.plants[0].accuracy_m, null);

  // An empty source means a tapped position.
  const noSource = parseCsvImport(csvWith([makeRow({ location_source: '' })]));
  assert.equal(noSource.ok, true);
  assert.equal(noSource.plants[0].location_source, 'manual');
  assert.equal(noSource.plants[0].accuracy_m, null);
  assert.equal(
    parseCsvImport(
      csvWith([makeRow({ location_source: 'gps', accuracy_m: '-2' })]),
    ).message,
    'Some GPS accuracy values are not valid.',
  );

  const gps = parseCsvImport(
    csvWith([makeRow({ location_source: 'gps', accuracy_m: '4.5' })]),
  );
  assert.equal(gps.ok, true);
  assert.equal(gps.plants[0].accuracy_m, 4.5);
});

test('dates, identification fields and timestamps are validated', () => {
  assert.equal(
    parseCsvImport(csvWith([makeRow({ planted_date: '2026-02-30' })])).message,
    'Some planted dates are not real calendar dates.',
  );
  assert.equal(
    parseCsvImport(csvWith([makeRow({ planted_date: '24/12/2026' })])).message,
    'Some planted dates are not real calendar dates.',
  );
  assert.equal(
    parseCsvImport(
      csvWith([makeRow({ category: '', species_common: '', variety: '' })]),
    ).message,
    'Some plants have no category, common name or variety.',
  );

  const now = new Date(2026, 11, 27, 9, 30);
  assert.equal(
    parseCsvImport(
      csvWith([makeRow({ planted_date: '2026-12-28' })]),
      now,
    ).message,
    'Some planted dates are in the future.',
  );
  assert.equal(
    parseCsvImport(
      csvWith([makeRow({ planted_date: '2027-06-01' })]),
      now,
    ).message,
    'Some planted dates are in the future.',
  );
  const todayImport = parseCsvImport(
    csvWith([makeRow({ planted_date: '2026-12-27' })]),
    now,
  );
  assert.equal(todayImport.ok, true);
  assert.equal(todayImport.plants[0].planted_date, '2026-12-27');
  const pastImport = parseCsvImport(
    csvWith([makeRow({ planted_date: '2025-04-02' })]),
    now,
  );
  assert.equal(pastImport.ok, true);
  assert.equal(pastImport.plants[0].planted_date, '2025-04-02');
  // Saved times in the file are ignored: the import writes its own.
  const noTimes = parseCsvImport(
    csvWith([makeRow({ created_at: '', updated_at: 'yesterday' })]),
  );
  assert.equal(noTimes.ok, true, noTimes.ok ? '' : noTimes.message);

  const custom = parseCsvImport(
    csvWith([makeRow({ category: 'Nut', species_common: 'Plumcot' })]),
  );
  assert.equal(custom.ok, true);
  assert.equal(custom.plants[0].species_common, 'Plumcot');
});

test('broken CSV syntax is rejected as unreadable', () => {
  const unclosed = `\uFEFF${CSV_COLUMNS.join(',')}\r\n"unclosed,1,2\r\n`;
  const result = parseCsvImport(unclosed);
  assert.equal(result.ok, false);
  assert.equal(result.message, UNREADABLE);

  const strayQuote = parseCsvImport(csvWith([makeRow({ variety: 'Ga"la' })]));
  assert.equal(strayQuote.ok, false);
  assert.equal(strayQuote.message, UNREADABLE);

  const shortRow = parseCsvImport(
    `\uFEFF${CSV_COLUMNS.join(',')}\r\np1,Fruit\r\n`,
  );
  assert.equal(shortRow.ok, false);
  assert.equal(shortRow.message, UNREADABLE);
  assert.match(shortRow.hints[0], /^Row 2: expected 22 values but found 2\.$/);

  const oldV2 = [
    'id,category,species_common,variety,planted_date,latitude,longitude,',
    'accuracy_m,location_source,rootstock,pollination,notes,created_at,',
    'updated_at,flowering_months,spray_months,fruit_thinning_months,',
    'feed_months,harvest_months,prune_months',
  ].join('');
  const old = parseCsvImport(`\uFEFF${oldV2}\r\n`);
  assert.equal(old.ok, false);
  assert.equal(old.message, "This file doesn't appear to be an iPlanted CSV file.");
});

test('quoted fields, CRLF, LF and a trailing blank line are accepted', () => {
  const body = [
    makeRow({ notes: '', variety: 'Gala' }),
    makeRow({ id: 'p2', variety: 'Fuji' }),
  ].join('\n');

  const result = parseCsvImport(
    `${CSV_COLUMNS.join(',')}\n${body}\n\n`,
  );
  assert.equal(result.ok, true);
  assert.equal(result.plants.length, 2);
  assert.equal(result.plants[0].variety, 'Gala');
});

test('pollination fields survive a full round trip', async () => {
  const originals = [
    record({
      id: 'p1',
      pollination_type: 'Other',
      pollination_type_other: "'=Māori pollination, needs a mate",
      pollination_group: 'B',
    }),
    record({
      id: 'p2',
      pollination_type: 'Self-fertile',
      pollination_type_other: null,
      pollination_group: null,
    }),
    record({
      id: 'p3',
      pollination_type: null,
      pollination_type_other: null,
      pollination_group: '3',
    }),
  ];

  const csv = buildPlantsCsv(originals);
  assert.ok(csv.includes('pollination_type,pollination_type_other,pollination_group'));
  assert.ok(csv.includes('"\'=Māori pollination, needs a mate"'));

  const parsed = parseCsvImport(csv);
  assert.equal(parsed.ok, true, parsed.ok ? '' : parsed.message);
  assert.equal(parsed.plants[0].pollination_type, 'Other');
  assert.equal(parsed.plants[0].pollination_type_other, '=Māori pollination, needs a mate');
  assert.equal(parsed.plants[0].pollination_group, 'B');
  assert.equal(parsed.plants[1].pollination_type, 'Self-fertile');
  assert.equal(parsed.plants[1].pollination_type_other, null);
  assert.equal(parsed.plants[2].pollination_type, null);
  assert.equal(parsed.plants[2].pollination_group, '3');

  const { db, repository } = await openRepository();
  await repository.replaceAllPlants(parsed.plants);
  const loaded = await repository.getAllPlants();
  const byId = (left, right) => left.id.localeCompare(right.id);
  assert.equal(
    buildPlantsCsv([...loaded].sort(byId)),
    buildPlantsCsv([...parsed.plants].sort(byId)),
  );
  await db.closeAsync();
});

test('pollination types and the Other rule are validated on import', () => {
  const badType = parseCsvImport(
    csvWith([makeRow({ pollination_type: 'Sometimes' })]),
  );
  assert.equal(badType.ok, false);
  assert.equal(badType.message, 'Some pollination types are not on the list.');

  const mismatch = parseCsvImport(
    csvWith([
      makeRow({
        pollination_type: 'Unknown',
        pollination_type_other: 'needs a mate',
      }),
    ]),
  );
  assert.equal(mismatch.ok, false);
  assert.equal(
    mismatch.message,
    'Some plants have an Other pollination description without choosing Other.',
  );

  const noType = parseCsvImport(
    csvWith([makeRow({ pollination_type_other: 'needs a mate' })]),
  );
  assert.equal(noType.ok, false);
  assert.equal(
    noType.message,
    'Some plants have an Other pollination description without choosing Other.',
  );

  const good = parseCsvImport(
    csvWith([
      makeRow({
        pollination_type: 'Other',
        pollination_type_other: "'=needs a mate",
        pollination_group: "'-2",
      }),
    ]),
  );
  assert.equal(good.ok, true);
  assert.equal(good.plants[0].pollination_type, 'Other');
  assert.equal(good.plants[0].pollination_type_other, '=needs a mate');
  assert.equal(good.plants[0].pollination_group, '-2');

  const blank = parseCsvImport(csvWith([makeRow({ pollination_type: '' })]));
  assert.equal(blank.ok, true);
  assert.equal(blank.plants[0].pollination_type, null);
});

test('one apostrophe is stripped from protected text on import', () => {
  const result = parseCsvImport(
    csvWith([
      makeRow({
        variety: "'=SUM(1,2)",
        notes: "'+note",
        rootstock: "'-root",
        latitude: '-41.2',
      }),
    ]),
  );
  assert.equal(result.ok, true);
  assert.equal(result.plants[0].variety, '=SUM(1,2)');
  assert.equal(result.plants[0].notes, '+note');
  assert.equal(result.plants[0].rootstock, '-root');
  assert.equal(result.plants[0].latitude, -41.2);
});

test('a failure inside replaceAllPlants keeps every old plant and activity', async () => {
  const { db, repository } = await openRepository();
  const kept = record({
    id: 'keep-1',
    activities: { harvest: [9, 10], prune: [6] },
  });
  await repository.replaceAllPlants([kept]);

  const duplicate = record({ id: 'same-id' });
  await assert.rejects(() =>
    repository.replaceAllPlants([duplicate, { ...duplicate }]),
  );

  const plants = await repository.getAllPlants();
  assert.equal(plants.length, 1);
  assert.equal(plants[0].id, 'keep-1');
  assert.deepEqual(plants[0].activities.harvest, [9, 10]);
  assert.deepEqual(plants[0].activities.prune, [6]);

  const activityRows = await db.getAllAsync(
    'SELECT plant_id, month FROM plant_activities ORDER BY month',
  );
  assert.equal(activityRows.length, 3);
  assert.ok(activityRows.every((row) => row.plant_id === 'keep-1'));
  await db.closeAsync();
});
