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

test('getMatchingActivitiesForPlant returns matches only when a seasonal filter is active', () => {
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

  // No filter, category only, common name only: no brackets.
  assert.deepEqual(
    getMatchingActivitiesForPlant(plant, createExploreFilter(), NOW),
    [],
  );
  assert.deepEqual(
    getMatchingActivitiesForPlant(plant, createExploreFilter({ category: 'Fruit' }), NOW),
    [],
  );
  assert.deepEqual(
    getMatchingActivitiesForPlant(
      plant,
      createExploreFilter({ category: 'Fruit', speciesCommon: 'Apple' }),
      NOW,
    ),
    [],
  );
  // Single activity, with or without a month: the chosen activity matches.
  assert.deepEqual(
    getMatchingActivitiesForPlant(
      plant,
      createExploreFilter({ activities: ['flowering'], monthChoice: 'this' }),
      NOW,
    ),
    ['flowering'],
  );
  assert.deepEqual(
    getMatchingActivitiesForPlant(
      plant,
      createExploreFilter({ activities: ['harvest'] }),
      NOW,
    ),
    ['harvest'],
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

test('getListTitle has the three tag states: plain, (activity) and (activity, more...)', () => {
  const twoMatches = makePlant({
    species_common: 'Apple',
    activities: { ...EMPTY_ACTIVITIES, flowering: [12], harvest: [12] },
  });
  const oneMatch = makePlant({
    species_common: 'Avocado',
    activities: { ...EMPTY_ACTIVITIES, flowering: [12] },
  });
  const noMatchInMonth = makePlant({
    species_common: 'Lemon',
    activities: { ...EMPTY_ACTIVITIES, harvest: [7] },
  });

  // No seasonal filter: plain title.
  assert.equal(getListTitle(twoMatches, createExploreFilter(), NOW), 'Apple');
  assert.equal(
    getListTitle(twoMatches, createExploreFilter({ category: 'Fruit' }), NOW),
    'Apple',
  );
  assert.equal(
    getListTitle(twoMatches, createExploreFilter({ speciesCommon: 'Apple' }), NOW),
    'Apple',
  );

  // General month: one tag or the more... tag.
  const december = createExploreFilter({ monthChoice: 'this' });
  assert.equal(getListTitle(oneMatch, december, NOW), 'Avocado (flowering)');
  assert.equal(getListTitle(twoMatches, december, NOW), 'Apple (flowering, more...)');
  assert.equal(getListTitle(noMatchInMonth, december, NOW), 'Lemon');

  // Single activity, with and without a month: always the one tag.
  assert.equal(
    getListTitle(twoMatches, createExploreFilter({ activities: ['harvest'] }), NOW),
    'Apple (harvest)',
  );
  assert.equal(
    getListTitle(
      twoMatches,
      createExploreFilter({ activities: ['harvest'], monthChoice: 'this' }),
      NOW,
    ),
    'Apple (harvest)',
  );

  // Multi-activity filter uses the first activity in ACTIVITY_TYPES order.
  const multi = createExploreFilter({ activities: ['harvest', 'flowering'] });
  assert.equal(getListTitle(oneMatch, multi, NOW), 'Avocado (flowering)');
  assert.equal(getListTitle(twoMatches, multi, NOW), 'Apple (flowering, more...)');
  assert.equal(
    getListTitle(
      twoMatches,
      createExploreFilter({ activities: ['harvest', 'flowering'], monthChoice: 'next' }),
      NOW,
    ),
    'Apple',
  );

  // Category plus seasonal: the bracket still explains the seasonal part.
  assert.equal(
    getListTitle(
      twoMatches,
      createExploreFilter({ category: 'Fruit', speciesCommon: 'Apple', monthChoice: 'this' }),
      NOW,
    ),
    'Apple (flowering, more...)',
  );
});

test('getListMatchMessage counts plants when no filter is active', () => {
  const filter = createExploreFilter();
  assert.equal(getListMatchMessage(4, 4, filter, NOW), '4 plants');
  assert.equal(getListMatchMessage(1, 1, filter, NOW), '1 plant');
});

test('getListMatchMessage: every seasonal filter (rows 5-9) reads "have activities"', () => {
  // Row 5: month only, no activities.
  assert.equal(
    getListMatchMessage(3, 8, createExploreFilter({ monthChoice: 'this' }), NOW),
    '3 of 8 plants have activities in December',
  );
  assert.equal(
    getListMatchMessage(2, 5, createExploreFilter({ monthChoice: 'next' }), NOW),
    '2 of 5 plants have activities in January',
  );

  // Row 6: one activity, any month.
  const types = ['flowering', 'spray', 'fruit_thinning', 'feed', 'harvest', 'prune'];
  for (const type of types) {
    assert.equal(
      getListMatchMessage(3, 8, createExploreFilter({ activities: [type] }), NOW),
      '3 of 8 plants have activities',
      type,
    );
    // Row 7: one activity plus this month.
    assert.equal(
      getListMatchMessage(
        3,
        8,
        createExploreFilter({ activities: [type], monthChoice: 'this' }),
        NOW,
      ),
      '3 of 8 plants have activities in December',
      type,
    );
    assert.equal(
      getListMatchMessage(
        2,
        5,
        createExploreFilter({ activities: [type], monthChoice: 'next' }),
        NOW,
      ),
      '2 of 5 plants have activities in January',
      type,
    );
  }

  // Row 8: two or more activities, any month.
  assert.equal(
    getListMatchMessage(
      4,
      9,
      createExploreFilter({ activities: ['flowering', 'harvest'] }),
      NOW,
    ),
    '4 of 9 plants have activities',
  );
  // Row 9: two or more activities plus a month.
  assert.equal(
    getListMatchMessage(
      4,
      9,
      createExploreFilter({ activities: ['flowering', 'harvest'], monthChoice: 'this' }),
      NOW,
    ),
    '4 of 9 plants have activities in December',
  );
  assert.equal(
    getListMatchMessage(
      0,
      1,
      createExploreFilter({ monthChoice: 'next' }),
      NOW,
    ),
    '0 of 1 plant have activities in January',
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
  // Combined with a seasonal filter: the category part only. This is the
  // agreed precedence for the combined case outside rows 1-9: the common name
  // (or category) wins and the seasonal part stays on the filter pill.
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
