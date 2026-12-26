const test = require('node:test');
const assert = require('node:assert/strict');

const {
  cloneExploreFilter,
  createExploreFilter,
  exploreFiltersEqual,
  filterPlants,
  getExploreSpeciesOptions,
  getNextMonth,
  getThisMonth,
  isExploreFilterActive,
  plantMatchesExploreFilter,
  resolveFilterMonth,
} = require('../.test-build/src/domain/exploreFilter.js');
const {
  COMMON_SPECIES,
  getSpeciesForCategory,
} = require('../.test-build/src/domain/taxonomy.js');

const DECEMBER = new Date(2026, 11, 15, 9, 0, 0);
const JANUARY = new Date(2027, 0, 5, 9, 0, 0);

function makePlant(overrides = {}) {
  return {
    id: 'plant-1',
    category: null,
    species_common: null,
    variety: null,
    planted_date: null,
    latitude: -41.2865,
    longitude: 174.7762,
    accuracy_m: null,
    location_source: 'manual',
    rootstock: null,
    pollination_type: null,
    pollination_type_other: null,
    pollination_group: null,
    notes: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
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

test('explore filter defaults and copies are independent', () => {
  const filter = createExploreFilter();
  assert.deepEqual(filter, {
    category: null,
    speciesCommon: null,
    monthChoice: null,
    activities: [],
  });
  assert.equal(isExploreFilterActive(filter), false);

  const copy = cloneExploreFilter({ ...filter, category: 'Fruit' });
  copy.activities.push('harvest');
  assert.equal(filter.category, null);
  assert.deepEqual(filter.activities, []);

  assert.equal(
    createExploreFilter({ monthChoice: 'later' }).monthChoice,
    null,
  );
  assert.equal(createExploreFilter({ monthChoice: 'this' }).monthChoice, 'this');
  assert.equal(createExploreFilter({ monthChoice: 'next' }).monthChoice, 'next');
  assert.deepEqual(
    createExploreFilter({ activities: ['prune', 'harvest', 'prune', 'bogus'] })
      .activities,
    ['harvest', 'prune'],
  );
  assert.equal(createExploreFilter({ category: '  ' }).category, null);
});

test('December rolls into January, never month 13', () => {
  assert.equal(getThisMonth(DECEMBER), 12);
  assert.equal(getNextMonth(DECEMBER), 1);
  assert.equal(getThisMonth(JANUARY), 1);
  assert.equal(getNextMonth(JANUARY), 2);
  assert.equal(getNextMonth(new Date(2026, 6, 1)), 8);

  assert.equal(
    resolveFilterMonth(createExploreFilter({ monthChoice: 'next' }), DECEMBER),
    1,
  );
  assert.equal(
    resolveFilterMonth(createExploreFilter({ monthChoice: 'this' }), DECEMBER),
    12,
  );
  assert.equal(
    resolveFilterMonth(createExploreFilter({ monthChoice: null }), DECEMBER),
    12,
  );
});

test('category AND common name AND activity must all match', () => {
  const apple = makePlant({
    id: 'apple',
    category: 'Fruit',
    species_common: 'Apple',
    activities: {
      flowering: [10],
      spray: [9],
      fruit_thinning: [11],
      feed: [8],
      harvest: [1],
      prune: [7],
    },
  });
  const pear = makePlant({ id: 'pear', category: 'Fruit', species_common: 'Pear' });
  const nut = makePlant({ id: 'nut', category: 'Nut', species_common: 'Hazelnut' });

  const filter = createExploreFilter({
    category: 'Fruit',
    speciesCommon: 'Apple',
    monthChoice: 'this',
    activities: ['harvest'],
  });

  assert.equal(plantMatchesExploreFilter(apple, filter, JANUARY), true);
  assert.equal(plantMatchesExploreFilter(pear, filter, JANUARY), false);
  assert.equal(plantMatchesExploreFilter(nut, filter, JANUARY), false);

  // February is not January, so the harvest month no longer matches.
  assert.equal(plantMatchesExploreFilter(apple, filter, new Date(2027, 1, 3)), false);

  // Next month in December is January, so the same plant matches again.
  const nextFromDecember = createExploreFilter({
    category: 'Fruit',
    speciesCommon: 'Apple',
    monthChoice: 'next',
    activities: ['harvest'],
  });
  assert.equal(plantMatchesExploreFilter(apple, nextFromDecember, DECEMBER), true);
});

test('activities use OR logic for the chosen month', () => {
  const plant = makePlant({
    id: 'mixed',
    activities: {
      flowering: [1],
      spray: [],
      fruit_thinning: [2],
      feed: [2],
      harvest: [],
      prune: [5],
    },
  });

  const either = createExploreFilter({ monthChoice: 'next', activities: ['feed', 'harvest'] });
  assert.equal(plantMatchesExploreFilter(plant, either, JANUARY), true);

  const missing = createExploreFilter({ monthChoice: 'next', activities: ['harvest', 'prune'] });
  assert.equal(plantMatchesExploreFilter(plant, missing, JANUARY), false);

  const thisMonth = createExploreFilter({ monthChoice: 'this', activities: ['flowering'] });
  assert.equal(plantMatchesExploreFilter(plant, thisMonth, JANUARY), true);
});

test('every row of the seasonal truth table behaves as specified', () => {
  const noActivity = makePlant({ id: 'none' });
  const decemberHarvest = makePlant({
    id: 'december',
    activities: {
      flowering: [],
      spray: [],
      fruit_thinning: [],
      feed: [],
      harvest: [12],
      prune: [],
    },
  });
  const julyPrune = makePlant({
    id: 'july',
    activities: {
      flowering: [],
      spray: [],
      fruit_thinning: [],
      feed: [],
      harvest: [],
      prune: [7],
    },
  });
  const plants = [noActivity, decemberHarvest, julyPrune];
  const ids = (filter) =>
    filterPlants(plants, filter, DECEMBER).map((plant) => plant.id);

  // null + []: no seasonal filter at all.
  assert.deepEqual(ids(createExploreFilter()), ['none', 'december', 'july']);
  assert.equal(isExploreFilterActive(createExploreFilter()), false);

  // 'this' + []: any recorded activity this month (December).
  const thisAny = createExploreFilter({ monthChoice: 'this' });
  assert.deepEqual(ids(thisAny), ['december']);
  assert.equal(isExploreFilterActive(thisAny), true);

  // 'next' + []: any recorded activity next month (January).
  const nextAny = createExploreFilter({ monthChoice: 'next' });
  assert.deepEqual(ids(nextAny), []);

  // null + [A]: any chosen activity in any month.
  const anyMonth = createExploreFilter({ activities: ['harvest', 'prune'] });
  assert.deepEqual(ids(anyMonth), ['december', 'july']);

  // 'this' + [A]: any chosen activity this month.
  const thisHarvest = createExploreFilter({
    monthChoice: 'this',
    activities: ['harvest'],
  });
  assert.deepEqual(ids(thisHarvest), ['december']);

  // 'next' + [A]: any chosen activity next month.
  const nextHarvest = createExploreFilter({
    monthChoice: 'next',
    activities: ['harvest', 'prune'],
  });
  assert.deepEqual(ids(nextHarvest), []);
});

test('a chosen month is enough to make the filter active', () => {
  const plant = makePlant();
  const thisChoice = createExploreFilter({ monthChoice: 'this' });
  assert.equal(isExploreFilterActive(thisChoice), true);
  assert.equal(plantMatchesExploreFilter(plant, thisChoice, DECEMBER), false);
});

test('category, common name, month and activity combine', () => {
  const apple = makePlant({
    id: 'apple',
    category: 'Fruit',
    species_common: 'Apple',
    activities: {
      flowering: [],
      spray: [],
      fruit_thinning: [],
      feed: [],
      harvest: [],
      prune: [7],
    },
  });
  const pear = makePlant({
    id: 'pear',
    category: 'Fruit',
    species_common: 'Pear',
    activities: {
      flowering: [],
      spray: [],
      fruit_thinning: [],
      feed: [],
      harvest: [],
      prune: [7],
    },
  });

  const fruitPruneJuly = createExploreFilter({
    category: 'Fruit',
    activities: ['prune'],
  });
  assert.deepEqual(
    filterPlants([apple, pear], fruitPruneJuly, DECEMBER).map((p) => p.id),
    ['apple', 'pear'],
  );

  const applePruneJuly = createExploreFilter({
    category: 'Fruit',
    speciesCommon: 'Apple',
    activities: ['prune'],
  });
  assert.deepEqual(
    filterPlants([apple, pear], applePruneJuly, DECEMBER).map((p) => p.id),
    ['apple'],
  );

  const applePruneThisMonth = createExploreFilter({
    category: 'Fruit',
    speciesCommon: 'Apple',
    monthChoice: 'this',
    activities: ['prune'],
  });
  assert.deepEqual(
    filterPlants([apple, pear], applePruneThisMonth, DECEMBER),
    [],
  );
});

test('matching ignores case and extra spaces', () => {
  const plant = makePlant({ category: 'herbs AND spices', species_common: '  Mint ' });
  const filter = createExploreFilter({
    category: 'Herbs and spices',
    speciesCommon: 'mint   ',
  });
  assert.equal(plantMatchesExploreFilter(plant, filter, DECEMBER), true);
});

test('a category filter hides plants with no category', () => {
  const unknown = makePlant({ species_common: 'Mystery tree' });
  const filter = createExploreFilter({ category: 'Fruit' });
  assert.equal(plantMatchesExploreFilter(unknown, filter, DECEMBER), false);
});

test('filterPlants keeps every plant when nothing is set and can return none', () => {
  const plants = [
    makePlant({ id: 'a', category: 'Fruit', species_common: 'Apple' }),
    makePlant({ id: 'b', category: 'Nut', species_common: 'Hazelnut' }),
  ];

  assert.equal(filterPlants(plants, createExploreFilter()).length, 2);

  const none = filterPlants(
    plants,
    createExploreFilter({ category: 'Vines', activities: ['prune'] }),
    DECEMBER,
  );
  assert.equal(none.length, 0);
});

test('species options follow the category and include custom saved species', () => {
  const plants = [
    makePlant({ id: 'custom-fruit', category: 'Fruit', species_common: 'Plumcot' }),
    makePlant({ id: 'custom-herb', category: 'Herbs and spices', species_common: 'Kawakawa' }),
  ];

  const all = getExploreSpeciesOptions(null, plants);
  assert.ok(all.includes('Plumcot'));
  assert.ok(all.includes('Kawakawa'));
  assert.ok(all.includes('Apple'));
  assert.equal(new Set(all.map((value) => value.toLowerCase())).size, all.length);

  const fruit = getExploreSpeciesOptions('Fruit', plants);
  assert.ok(fruit.includes('Plumcot'));
  assert.ok(fruit.includes('Apple'));
  assert.equal(fruit.includes('Kawakawa'), false);
  assert.deepEqual(
    fruit.filter((value) => value.toLowerCase().includes('apple')).slice(0, 1),
    ['Apple'],
  );

  const berries = getExploreSpeciesOptions('Berries', plants);
  assert.equal(berries.includes('Plumcot'), false);
  assert.ok(getSpeciesForCategory('Berries').every((value) => berries.includes(value)));
  assert.ok(berries.length >= getSpeciesForCategory('Berries').length);
});

test('filters compare by value and copy safe', () => {
  const left = createExploreFilter({
    category: 'Fruit',
    speciesCommon: 'Apple',
    monthChoice: 'next',
    activities: ['harvest', 'feed'],
  });
  const right = cloneExploreFilter(left);
  assert.equal(exploreFiltersEqual(left, right), true);
  right.activities = ['feed'];
  assert.equal(exploreFiltersEqual(left, right), false);
  assert.equal(left.activities.length, 2);
  assert.equal(isExploreFilterActive(left), true);
  assert.equal(COMMON_SPECIES.length > 100, true);
});
