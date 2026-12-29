const test = require('node:test');
const assert = require('node:assert/strict');

const {
  getListBaseTitle,
  getMatchingActivitiesForPlant,
  getListTitle,
  getListSubtitle,
  getListMatchMessage,
  sortPlantsForList,
} = require('../.test-build/src/domain/plantList.js');
const {
  createExploreFilter,
} = require('../.test-build/src/domain/exploreFilter.js');

const EMPTY_ACTIVITIES = {
  flowering: [],
  spray: [],
  fruit_thinning: [],
  feed: [],
  harvest: [],
  prune: [],
};

// December 2026, so "this month" is 12 and "next month" is 1.
const NOW = new Date(2026, 11, 15, 12, 0, 0);

function makePlant(overrides = {}) {
  return {
    id: 'plant-1',
    category: null,
    species_common: null,
    variety: null,
    planted_date: null,
    latitude: -41.27,
    longitude: 173.28,
    accuracy_m: null,
    location_source: 'manual',
    rootstock: null,
    pollination_type: null,
    pollination_type_other: null,
    pollination_group: null,
    notes: null,
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
    activities: { ...EMPTY_ACTIVITIES },
    ...overrides,
  };
}

test('getListBaseTitle follows species, category, variety, then Unnamed plant', () => {
  const cases = [
    [{ species_common: 'Apple', category: 'Fruit', variety: 'Granny' }, 'Apple'],
    [{ species_common: 'Apple', category: 'Fruit' }, 'Apple'],
    [{ species_common: 'Apple', variety: 'Granny' }, 'Apple'],
    [{ species_common: 'Apple' }, 'Apple'],
    [{ category: 'Fruit', variety: 'Granny' }, 'Fruit'],
    [{ category: 'Fruit' }, 'Fruit'],
    [{ variety: 'Granny' }, 'Granny'],
    [{}, 'Unnamed plant'],
  ];
  for (const [fields, expected] of cases) {
    assert.equal(
      getListBaseTitle(makePlant(fields)),
      expected,
      JSON.stringify(fields),
    );
  }
  // Values are trimmed before the empty check.
  assert.equal(
    getListBaseTitle(makePlant({ species_common: '  ', category: ' Fruit ' })),
    'Fruit',
  );
});

test('getListSubtitle joins variety and planted date, and never repeats variety', () => {
  assert.equal(
    getListSubtitle(
      makePlant({
        species_common: 'Apple',
        variety: 'Granny Smith',
        planted_date: '2026-09-01',
      }),
    ),
    'Granny Smith · Planted 1 Sep 2026',
  );
  assert.equal(
    getListSubtitle(makePlant({ species_common: 'Apple', planted_date: '2026-09-01' })),
    'Planted 1 Sep 2026',
  );
  assert.equal(
    getListSubtitle(makePlant({ species_common: 'Apple', variety: 'Granny Smith' })),
    'Granny Smith',
  );
  assert.equal(getListSubtitle(makePlant({})), null);
  // Variety already used as Line 1 is left out.
  assert.equal(
    getListSubtitle(makePlant({ variety: 'Granny Smith', planted_date: '2026-09-01' })),
    'Planted 1 Sep 2026',
  );
  // Variety equal to the common name, in any case, is left out.
  assert.equal(
    getListSubtitle(
      makePlant({ species_common: 'Apple', variety: ' apple ', planted_date: '2026-09-01' }),
    ),
    'Planted 1 Sep 2026',
  );
});

test('getMatchingActivitiesForPlant only explains general-month and multi-activity filters', () => {
  const plant = makePlant({
    activities: {
      flowering: [11, 12],
      spray: [],
      fruit_thinning: [],
      feed: [12],
      harvest: [3, 12],
      prune: [],
    },
  });

  // Single category filter: no brackets.
  assert.deepEqual(
    getMatchingActivitiesForPlant(plant, createExploreFilter({ category: 'Fruit' }), NOW),
    [],
  );
  // Single activity, with or without a month: no brackets.
  assert.deepEqual(
    getMatchingActivitiesForPlant(
      plant,
      createExploreFilter({ activities: ['flowering'], monthChoice: 'this' }),
      NOW,
    ),
    [],
  );
  // General month: matching activities in ACTIVITY_TYPES order.
  assert.deepEqual(
    getMatchingActivitiesForPlant(plant, createExploreFilter({ monthChoice: 'this' }), NOW),
    ['flowering', 'feed', 'harvest'],
  );
  // General month with no match in that month.
  assert.deepEqual(
    getMatchingActivitiesForPlant(plant, createExploreFilter({ monthChoice: 'next' }), NOW),
    [],
  );
  // Two activities without a month: plants with any saved month for them.
  assert.deepEqual(
    getMatchingActivitiesForPlant(
      plant,
      createExploreFilter({ activities: ['harvest', 'prune'] }),
      NOW,
    ),
    ['harvest'],
  );
  // Two activities with a month: only the month that matches.
  assert.deepEqual(
    getMatchingActivitiesForPlant(
      plant,
      createExploreFilter({ activities: ['harvest', 'spray'], monthChoice: 'this' }),
      NOW,
    ),
    ['harvest'],
  );
});

test('getListTitle adds (activity) or (activity, more...) brackets', () => {
  const twoMatches = makePlant({
    species_common: 'Apple',
    activities: { ...EMPTY_ACTIVITIES, flowering: [12], harvest: [12] },
  });
  const oneMatch = makePlant({
    species_common: 'Avocado',
    activities: { ...EMPTY_ACTIVITIES, flowering: [12] },
  });
  const noMatch = makePlant({
    species_common: 'Lemon',
    activities: { ...EMPTY_ACTIVITIES, harvest: [7] },
  });

  const december = createExploreFilter({ monthChoice: 'this' });
  assert.equal(getListTitle(oneMatch, december, NOW), 'Avocado (flowering)');
  assert.equal(getListTitle(twoMatches, december, NOW), 'Apple (flowering, more...)');
  assert.equal(getListTitle(noMatch, december, NOW), 'Lemon');

  // Multi-activity filter uses the first activity in ACTIVITY_TYPES order.
  const multi = createExploreFilter({ activities: ['harvest', 'flowering'] });
  assert.equal(getListTitle(oneMatch, multi, NOW), 'Avocado (flowering)');
  assert.equal(getListTitle(twoMatches, multi, NOW), 'Apple (flowering, more...)');

  // A single activity filter never adds a bracket.
  const single = createExploreFilter({ activities: ['harvest'], monthChoice: 'this' });
  assert.equal(getListTitle(twoMatches, single, NOW), 'Apple');
});

test('getListMatchMessage counts plants when no filter is active', () => {
  const filter = createExploreFilter();
  assert.equal(getListMatchMessage(4, 4, filter, NOW), '4 plants');
  assert.equal(getListMatchMessage(1, 1, filter, NOW), '1 plant');
});

test('getListMatchMessage uses each single-activity phrase, with and without a month', () => {
  const phrases = {
    flowering: 'are flowering',
    spray: 'need spraying',
    fruit_thinning: 'need thinning',
    feed: 'need feeding',
    harvest: 'need harvesting',
    prune: 'need pruning',
  };
  for (const [type, phrase] of Object.entries(phrases)) {
    const withMonth = createExploreFilter({ activities: [type], monthChoice: 'this' });
    assert.equal(
      getListMatchMessage(3, 8, withMonth, NOW),
      `3 of 8 plants ${phrase} in December`,
      type,
    );
    const withoutMonth = createExploreFilter({ activities: [type] });
    assert.equal(
      getListMatchMessage(3, 8, withoutMonth, NOW),
      `3 of 8 plants ${phrase}`,
      type,
    );
  }
  // Next month uses the long January name.
  assert.equal(
    getListMatchMessage(
      2,
      5,
      createExploreFilter({ activities: ['harvest'], monthChoice: 'next' }),
      NOW,
    ),
    '2 of 5 plants need harvesting in January',
  );
  // Singular total.
  assert.equal(
    getListMatchMessage(
      1,
      1,
      createExploreFilter({ activities: ['flowering'], monthChoice: 'this' }),
      NOW,
    ),
    '1 of 1 plant are flowering in December',
  );
});

test('getListMatchMessage counts matching plants for general and multi-activity filters', () => {
  assert.equal(
    getListMatchMessage(3, 8, createExploreFilter({ monthChoice: 'this' }), NOW),
    '3 of 8 plants match activities in December',
  );
  assert.equal(
    getListMatchMessage(2, 5, createExploreFilter({ monthChoice: 'next' }), NOW),
    '2 of 5 plants match activities in January',
  );
  assert.equal(
    getListMatchMessage(
      4,
      9,
      createExploreFilter({ activities: ['flowering', 'harvest'] }),
      NOW,
    ),
    '4 of 9 plants match activities',
  );
  assert.equal(
    getListMatchMessage(
      4,
      9,
      createExploreFilter({ activities: ['flowering', 'harvest'], monthChoice: 'this' }),
      NOW,
    ),
    '4 of 9 plants match activities in December',
  );
});

test('getListMatchMessage uses category or common name wording, alone and combined', () => {
  assert.equal(
    getListMatchMessage(4, 8, createExploreFilter({ category: 'Fruit' }), NOW),
    '4 of 8 plants match fruit',
  );
  assert.equal(
    getListMatchMessage(
      2,
      4,
      createExploreFilter({ category: 'Berries', speciesCommon: 'Blueberry' }),
      NOW,
    ),
    '2 of 4 plants match blueberry',
  );
  // Combined with a seasonal filter: the category part only.
  assert.equal(
    getListMatchMessage(
      2,
      4,
      createExploreFilter({
        category: 'Berries',
        speciesCommon: 'Blueberry',
        monthChoice: 'this',
        activities: ['harvest'],
      }),
      NOW,
    ),
    '2 of 4 plants match blueberry',
  );
  assert.equal(
    getListMatchMessage(
      1,
      1,
      createExploreFilter({ category: 'Fruit', speciesCommon: 'Apple' }),
      NOW,
    ),
    '1 of 1 plant match apple',
  );
});

test('sortPlantsForList alpha orders by base title, then variety, then newest, then id', () => {
  const meyer = makePlant({ id: 'c', species_common: 'Meyer', created_at: '2026-12-03T00:00:00.000Z' });
  const lemon = makePlant({ id: 'b', species_common: 'lemon', created_at: '2026-12-02T00:00:00.000Z' });
  const fruit = makePlant({ id: 'a', category: 'Fruit', created_at: '2026-12-01T00:00:00.000Z' });

  const input = [meyer, lemon, fruit];
  const sorted = sortPlantsForList(input, 'alpha');
  assert.deepEqual(sorted.map((plant) => plant.id), ['a', 'b', 'c']);
  // The source array is not changed.
  assert.deepEqual(input.map((plant) => plant.id), ['c', 'b', 'a']);

  // Same base title: variety decides.
  const granny = makePlant({ id: 'g', species_common: 'Apple', variety: 'Granny Smith' });
  const braeburn = makePlant({ id: 'br', species_common: 'Apple', variety: 'Braeburn' });
  assert.deepEqual(
    sortPlantsForList([granny, braeburn], 'alpha').map((plant) => plant.id),
    ['br', 'g'],
  );

  // Same title and variety: newest created first, then id ascending.
  const older = makePlant({ id: 'old', species_common: 'Apple', created_at: '2026-11-01T00:00:00.000Z' });
  const newer = makePlant({ id: 'new', species_common: 'Apple', created_at: '2026-12-20T00:00:00.000Z' });
  const tieA = makePlant({ id: 'aa', species_common: 'Apple', created_at: '2026-12-05T00:00:00.000Z' });
  const tieB = makePlant({ id: 'ab', species_common: 'Apple', created_at: '2026-12-05T00:00:00.000Z' });
  assert.deepEqual(
    sortPlantsForList([older, tieB, newer, tieA], 'alpha').map((plant) => plant.id),
    ['new', 'aa', 'ab', 'old'],
  );

  // The default sort is alpha.
  assert.deepEqual(
    sortPlantsForList([meyer, lemon, fruit]).map((plant) => plant.id),
    ['a', 'b', 'c'],
  );
});

test('sortPlantsForList recent orders by created_at, newest first, then alpha', () => {
  const older = makePlant({ id: 'old', species_common: 'Apple', created_at: '2026-11-01T00:00:00.000Z' });
  const newer = makePlant({ id: 'new', species_common: 'Apple', created_at: '2026-12-20T00:00:00.000Z' });
  const tieA = makePlant({ id: 'aa', species_common: 'Apple', created_at: '2026-12-05T00:00:00.000Z' });
  const tieZ = makePlant({ id: 'zz', species_common: 'Meyer', created_at: '2026-12-05T00:00:00.000Z' });
  assert.deepEqual(
    sortPlantsForList([older, tieZ, newer, tieA], 'recent').map((plant) => plant.id),
    ['new', 'aa', 'zz', 'old'],
  );
});

test('sortPlantsForList planted orders newest planted first, unknown dates last, then alpha', () => {
  const unknownA = makePlant({ id: 'u1', species_common: 'Apple', planted_date: null });
  const unknownB = makePlant({ id: 'u2', species_common: 'Meyer', planted_date: null });
  const oldest = makePlant({ id: 'o', species_common: 'Lemon', planted_date: '2024-03-01' });
  const newest = makePlant({ id: 'n', species_common: 'Meyer', planted_date: '2026-10-01' });
  const tieB = makePlant({ id: 'tb', species_common: 'Pear', planted_date: '2025-05-01' });
  const tieA = makePlant({ id: 'ta', species_common: 'Apple', planted_date: '2025-05-01' });

  assert.deepEqual(
    sortPlantsForList([unknownA, oldest, tieB, unknownB, tieA, newest], 'planted').map(
      (plant) => plant.id,
    ),
    ['n', 'ta', 'tb', 'o', 'u1', 'u2'],
  );
});
