const test = require('node:test');
const assert = require('node:assert/strict');

const {
  CSV_COLUMNS,
  buildPlantsCsv,
  csvFilename,
} = require('../.test-build/src/features/csvFormat.js');
const {
  speciesMatchesFilter,
} = require('../.test-build/src/domain/speciesFilter.js');

function makePlant(overrides = {}) {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    category: 'Fruit',
    species_common: 'Apple',
    variety: 'Braeburn',
    planted_date: '2026-12-24',
    latitude: -37.787,
    longitude: 175.2793,
    accuracy_m: 6.5,
    location_source: 'gps',
    rootstock: 'M9',
    pollination_type: 'Other',
    pollination_type_other: 'Granny Smith',
    pollination_group: 'A',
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

function lines(csv) {
  return csv.slice(1).split('\r\n');
}

test('CSV starts with BOM, exact header order and CRLF, even when empty', () => {
  const csv = buildPlantsCsv([  ]);
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.equal(csv, `\uFEFF${CSV_COLUMNS.join(',')}\r\n`);
  assert.deepEqual(
    [...CSV_COLUMNS],
    [
      'id',
      'category',
      'species_common',
      'variety',
      'planted_date',
      'latitude',
      'longitude',
      'accuracy_m',
      'location_source',
      'rootstock',
      'pollination_type',
      'pollination_type_other',
      'pollination_group',
      'notes',
      'created_at',
      'updated_at',
      'flowering_months',
      'spray_months',
      'fruit_thinning_months',
      'feed_months',
      'harvest_months',
      'prune_months',
    ],
  );
  assert.equal(CSV_COLUMNS.length, 22);
});

test('month columns are sorted semicolon numbers, never dates', () => {
  const csv = buildPlantsCsv([
    makePlant({
      activities: {
        flowering: [10, 11],
        spray: [],
        fruit_thinning: [11],
        feed: [8, 9],
        harvest: [9, 10, 11],
        prune: [],
      },
    }),
  ]);
  const row = lines(csv)[1];
  assert.ok(row.endsWith('10;11,,11,8;9,9;10;11,'));
  assert.equal(row.includes('-'), true, 'the negative latitude keeps its minus');
});

test('an empty activity set writes empty month cells', () => {
  const csv = buildPlantsCsv([
    makePlant({
      activities: {
        flowering: [],
        spray: [],
        fruit_thinning: [],
        feed: [],
        harvest: [],
        prune: [],
      },
    }),
  ]);
  const row = lines(csv)[1];
  assert.ok(row.endsWith(',,,,,'));
});

test('null fields become empty cells and negative numbers stay numeric', () => {
  const csv = buildPlantsCsv([
    makePlant({
      category: null,
      species_common: null,
      variety: null,
      planted_date: null,
      accuracy_m: null,
      location_source: 'manual',
      rootstock: null,
      pollination_type: null,
      pollination_type_other: null,
      pollination_group: null,
      notes: null,
    }),
  ]);
  const row = lines(csv)[1];
  assert.ok(row.includes('-37.787,175.2793,,manual'));
  const cells = row.split(',');
  assert.equal(cells[0], '11111111-1111-4111-8111-111111111111');
  assert.equal(cells[1], '');
  assert.equal(cells[4], '');
  assert.equal(cells[5], '-37.787');
  assert.equal(cells[6], '175.2793');
  assert.equal(cells[7], '');
});

test('quotes commas, quotes, CR and LF after formula prefixing', () => {
  const csv = buildPlantsCsv([
    makePlant({
      variety: 'Gala, early',
      rootstock: 'M9 "dwarf"',
      notes: 'Line one\r\nLine two',
      pollination_type: 'Other',
      pollination_type_other: '=SUM(1,2)',
    }),
  ]);
  const row = lines(csv).find((line) => line.includes('Gala'));
  assert.ok(row.includes('"Gala, early"'));
  assert.ok(row.includes('"M9 ""dwarf"""'));
  assert.ok(row.includes('"\'=SUM(1,2)"'));
  assert.ok(csv.includes('"Line one\r\nLine two"'));
});

test('formula protection applies to text columns only', () => {
  const csv = buildPlantsCsv([
    makePlant({
      id: '=not-a-formula',
      category: '=cat',
      species_common: '+species',
      variety: '-variety',
      rootstock: '@root',
      pollination_type_other: '\tpol',
      pollination_group: '=grp',
      notes: '\rnotes',
    }),
  ]);
  const row = lines(csv)[1];
  assert.ok(row.startsWith('=not-a-formula,'));
  assert.ok(row.includes("'=cat"));
  assert.ok(row.includes("'+species"));
  assert.ok(row.includes("'-variety"));
  assert.ok(row.includes("'@root"));
  assert.ok(row.includes("'\tpol"));
  assert.ok(row.includes("'=grp"));
  assert.ok(row.includes("'\rnotes"));
  assert.ok(row.includes('-37.787'));
});

test('macrons survive writing', () => {
  const csv = buildPlantsCsv([makePlant({ variety: 'Māori apple ē ī ō ū' })]);
  assert.ok(csv.includes('Māori apple ē ī ō ū'));
  assert.equal(csv.includes('\uFFFD'), false);
});

test('filename uses the given local date', () => {
  assert.equal(
    csvFilename('2026-12-24'),
    'orchard-plants-2026-12-24.csv',
  );
});

test('species filter matching ignores case and surrounding spaces', () => {
  assert.equal(speciesMatchesFilter('Apple', 'apple'), true);
  assert.equal(speciesMatchesFilter('  APPLE ', 'Apple'), true);
  assert.equal(speciesMatchesFilter('apple', 'Pear'), false);
  assert.equal(speciesMatchesFilter(null, 'Apple'), false);
  assert.equal(speciesMatchesFilter('', 'Apple'), false);
});
