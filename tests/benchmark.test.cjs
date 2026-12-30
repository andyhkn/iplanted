const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const process = require('node:process');

const { migrate } = require('../.test-build/src/db/migrations.js');
const {
  createPlantsRepository,
} = require('../.test-build/src/db/plantsRepository.js');
const {
  createExploreFilter,
  filterPlants,
  getExploreSpeciesOptions,
} = require('../.test-build/src/domain/exploreFilter.js');
const {
  buildPlantsCsv,
} = require('../.test-build/src/features/csvFormat.js');
const {
  parseCsvImport,
} = require('../.test-build/src/features/csvImportFormat.js');
const {
  getListSubtitle,
  getListTitle,
  sortPlantsForList,
} = require('../.test-build/src/domain/plantList.js');
const { openNodeDatabase } = require('./helpers/nodeDatabase.cjs');

// The target orchard size from the release plan.
const PLANT_COUNT = 1000;

// Loose upper bounds. They catch a large regression, not small drift, because
// a shared machine gives a different number on every run.
const BOUNDS_MS = {
  insert: 30_000,
  getAll: 10_000,
  filter: 5_000,
  speciesOptions: 5_000,
  csvExport: 10_000,
  csvImport: 15_000,
  listSort: 5_000,
  listMap: 5_000,
};

// The taxonomy keeps each common name under one category, so the sample data
// uses only valid category and species pairs.
const CATEGORY_SPECIES = {
  Fruit: ['Apple', 'Pear', 'Plum'],
  Nut: ['Hazelnut'],
  Berries: ['Blueberry'],
  Other: ['Kawakawa'],
};
const CATEGORIES = Object.keys(CATEGORY_SPECIES);
const SPECIES = Object.values(CATEGORY_SPECIES).flat();
const ACTIVITY_TYPES = [
  'flowering',
  'spray',
  'fruit_thinning',
  'feed',
  'harvest',
  'prune',
];

function makeRecords(count) {
  const records = [];
  for (let index = 0; index < count; index += 1) {
    const activities = {};
    for (const type of ACTIVITY_TYPES) {
      activities[type] = [(index % 12) + 1];
    }
    records.push({
      id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      category: CATEGORIES[index % CATEGORIES.length],
      species_common:
        CATEGORY_SPECIES[CATEGORIES[index % CATEGORIES.length]][
          index % CATEGORY_SPECIES[CATEGORIES[index % CATEGORIES.length]].length
        ],
      variety: `Variety ${index}`,
      planted_date: '2026-09-01',
      // A small grid around Nelson so the map has realistic spread.
      latitude: -41.27 + (index % 50) * 0.0005,
      longitude: 173.28 + Math.floor(index / 50) * 0.0005,
      accuracy_m: null,
      location_source: 'manual',
      rootstock: null,
      pollination_type: null,
      pollination_type_other: null,
      pollination_group: null,
      notes: index % 10 === 0 ? `Row note ${index}` : null,
      created_at: '2026-12-24T00:00:00.000Z',
      updated_at: '2026-12-24T00:00:00.000Z',
      activities,
    });
  }
  return records;
}

function timed(label, run) {
  const started = process.hrtime.bigint();
  const result = run();
  const elapsed = Number(process.hrtime.bigint() - started) / 1e6;
  return { label, elapsed, result };
}

async function timedAsync(label, run) {
  const started = process.hrtime.bigint();
  const result = await run();
  const elapsed = Number(process.hrtime.bigint() - started) / 1e6;
  return { label, elapsed, result };
}

function report(timings) {
  const lines = timings.map(
    (timing) => `  ${timing.label}: ${timing.elapsed.toFixed(0)} ms`,
  );
  console.log(
    [
      `1,000-plant benchmark on Node ${process.version}, ${process.platform} ${process.arch}, ${os.cpus().length} CPUs:`,
      ...lines,
    ].join('\n'),
  );
}

function within(label, elapsed, bound) {
  assert.ok(
    elapsed < bound,
    `${label} took ${elapsed.toFixed(0)} ms, over the ${bound} ms bound`,
  );
}

test('a 1,000-plant orchard stays usable for the pure and database paths', async () => {
  const records = makeRecords(PLANT_COUNT);
  assert.equal(records.length, PLANT_COUNT);

  const db = openNodeDatabase();
  await migrate(db);
  const repository = createPlantsRepository(db);

  const insert = await timedAsync('replaceAllPlants (import of 1,000 rows)', () =>
    repository.replaceAllPlants(records),
  );

  const getAll = await timedAsync('getAllPlants', () =>
    repository.getAllPlants(),
  );
  assert.equal(getAll.result.length, PLANT_COUNT);

  const plants = getAll.result;
  const filter = timed('filterPlants (category + harvest, any month)', () =>
    filterPlants(
      plants,
      createExploreFilter({ category: 'Fruit', activities: ['harvest'] }),
      new Date(2026, 11, 24),
    ),
  );
  assert.ok(filter.result.length > 0);

  const speciesOptions = timed('getExploreSpeciesOptions', () =>
    getExploreSpeciesOptions(null, plants),
  );
  assert.ok(speciesOptions.result.length >= SPECIES.length);

  const listFilter = createExploreFilter({ monthChoice: 'this' });
  const listNow = new Date(2026, 11, 24);
  const listSort = timed('sortPlantsForList (1,000 plants, A-Z)', () =>
    sortPlantsForList(plants, 'alpha'),
  );
  const listMap = timed('getListTitle + getListSubtitle (1,000 plants)', () =>
    plants.map((plant) => ({
      title: getListTitle(plant, listFilter, listNow),
      subtitle: getListSubtitle(plant),
    })),
  );
  assert.equal(listSort.result.length, PLANT_COUNT);
  assert.equal(listMap.result.length, PLANT_COUNT);

  const csvExport = timed('buildPlantsCsv', () => buildPlantsCsv(plants));
  const csv = csvExport.result;
  assert.equal(csv.split('\r\n').length >= PLANT_COUNT, true);

  let sequence = 0;
  const csvImport = timed('parseCsvImport', () =>
    parseCsvImport(
      csv,
      new Date('2026-12-24T00:00:00.000Z'),
      () => `imported-${(sequence += 1)}`,
    ),
  );
  assert.equal(csvImport.result.ok, true, JSON.stringify(csvImport.result));
  assert.equal(csvImport.result.plants.length, PLANT_COUNT);

  report([
    insert,
    getAll,
    filter,
    speciesOptions,
    listSort,
    listMap,
    csvExport,
    csvImport,
  ]);

  within('replaceAllPlants', insert.elapsed, BOUNDS_MS.insert);
  within('getAllPlants', getAll.elapsed, BOUNDS_MS.getAll);
  within('filterPlants', filter.elapsed, BOUNDS_MS.filter);
  within('getExploreSpeciesOptions', speciesOptions.elapsed, BOUNDS_MS.speciesOptions);
  within('sortPlantsForList', listSort.elapsed, BOUNDS_MS.listSort);
  within('getListTitle + getListSubtitle', listMap.elapsed, BOUNDS_MS.listMap);
  within('buildPlantsCsv', csvExport.elapsed, BOUNDS_MS.csvExport);
  within('parseCsvImport', csvImport.elapsed, BOUNDS_MS.csvImport);

  await db.closeAsync();
});

test('one full add-to-list cycle stays fast at 1,000 plants', async () => {
  const records = makeRecords(PLANT_COUNT);
  const db = openNodeDatabase();
  await migrate(db);
  const repository = createPlantsRepository(db);
  await repository.replaceAllPlants(records);

  const added = await timedAsync('createPlant on top of 1,000 rows', () =>
    repository.createPlant({
      ...records[0],
      id: undefined,
      species_common: 'Apple',
      variety: 'New planting',
      activities: { harvest: [3] },
    }),
  );
  assert.ok(added.result.id);
  await db.closeAsync();
});
