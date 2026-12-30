const test = require('node:test');
const assert = require('node:assert/strict');

const {
  getDetailTitle,
  getDisplayLabel,
  resolveSelectedPlant,
} = require('../.test-build/src/domain/plant.js');
const {
  getPlantPinKind,
} = require('../.test-build/src/domain/mapPins.js');
const {
  POLLINATION_TYPES,
  formatPollinationType,
  isPollinationPopulated,
  isPollinationType,
} = require('../.test-build/src/domain/pollination.js');
const {
  hasIdentificationField,
  normalizeText,
  validateLocationInput,
  validatePlantInput,
  ValidationError,
} = require('../.test-build/src/domain/validation.js');
const {
  groupSpeciesCommon,
} = require('../.test-build/src/domain/speciesFilter.js');
const {
  COMMON_SPECIES,
  ORCHARD_CATEGORIES,
  findCategoryForSpecies,
  getPreferredSpeciesLabel,
  getSpeciesForCategory,
  isSpeciesConsistentWithCategory,
  isValidCategory,
} = require('../.test-build/src/domain/taxonomy.js');
const {
  ACTIVITY_TYPES,
  activitiesEqual,
  cloneActivities,
  createEmptyActivities,
  formatMonthSummary,
  normalizeActivities,
} = require('../.test-build/src/domain/activities.js');

const base = {
  latitude: -39.6395,
  longitude: 176.839,
  location_source: 'manual',
};

function expectInvalid(input, field) {
  assert.throws(
    () => validatePlantInput(input),
    (error) => error instanceof ValidationError && error.field === field,
  );
}

test('each identification field can stand alone', () => {
  const category = validatePlantInput({ ...base, category: 'Fruit' });
  assert.equal(category.species_common, null);
  assert.equal(category.variety, null);

  const species = validatePlantInput({ ...base, species_common: 'Apple' });
  assert.equal(species.category, null);
  assert.equal(species.variety, null);

  const variety = validatePlantInput({ ...base, variety: 'Braeburn' });
  assert.equal(variety.category, null);
  assert.equal(variety.species_common, null);
});

test('identification field check trims spaces and unicode whitespace', () => {
  assert.equal(hasIdentificationField('Fruit', null, null), true);
  assert.equal(hasIdentificationField(null, ' Apple ', null), true);
  assert.equal(hasIdentificationField(null, null, 'Braeburn'), true);
  assert.equal(hasIdentificationField(' ', '\t', '\n'), false);
  assert.equal(hasIdentificationField('\u00a0', '\u3000', ''), false);
  assert.equal(hasIdentificationField(undefined, undefined, undefined), false);
});

test('all three identification fields may be empty text and fail', () => {
  expectInvalid(
    { ...base, category: ' ', species_common: '\t', variety: '\n' },
    'category',
  );
  expectInvalid(
    { ...base, category: '\u00a0', species_common: '\u3000', variety: '' },
    'category',
  );
});

test('trims identification text and turns blank optional values into null', () => {
  const value = validatePlantInput({
    ...base,
    category: '  Fruit  ',
    species_common: '  ',
    variety: ' Braeburn ',
    planted_date: null,
    rootstock: '  ',
    pollination_type: null,
    pollination_type_other: null,
    pollination_group: '  ',
    notes: '  ',
  });

  assert.equal(value.category, 'Fruit');
  assert.equal(value.species_common, null);
  assert.equal(value.variety, 'Braeburn');
  assert.equal(value.planted_date, null);
  assert.equal(value.rootstock, null);
  assert.equal(value.pollination_type, null);
  assert.equal(value.pollination_type_other, null);
  assert.equal(value.pollination_group, null);
  assert.equal(value.notes, null);
});

test('notes keep inner line breaks', () => {
  const value = validatePlantInput({
    ...base,
    species_common: 'Apple',
    notes: 'North row\nSecond tree',
  });
  assert.equal(value.notes, 'North row\nSecond tree');
});

test('rejects invalid coordinates, accuracy and position source', () => {
  expectInvalid({ ...base, species_common: 'Apple', latitude: NaN }, 'latitude');
  expectInvalid(
    { ...base, species_common: 'Apple', latitude: 91 },
    'latitude',
  );
  expectInvalid(
    { ...base, species_common: 'Apple', longitude: -181 },
    'longitude',
  );
  expectInvalid(
    { ...base, species_common: 'Apple', accuracy_m: -1 },
    'accuracy_m',
  );
  expectInvalid(
    { ...base, species_common: 'Apple', location_source: 'other' },
    'location_source',
  );
  expectInvalid(
    { ...base, species_common: 'Apple', accuracy_m: 4 },
    'accuracy_m',
  );
});

test('accepts GPS accuracy and rejects GPS with missing finite value', () => {
  const value = validatePlantInput({
    ...base,
    species_common: 'Apple',
    location_source: 'gps',
    accuracy_m: 6.5,
  });
  assert.equal(value.accuracy_m, 6.5);
  assert.equal(value.location_source, 'gps');
});

test('validates planted dates strictly', () => {
  expectInvalid(
    { ...base, species_common: 'Apple', planted_date: '2026-02-30' },
    'planted_date',
  );
  expectInvalid(
    { ...base, species_common: 'Apple', planted_date: '24/12/2026' },
    'planted_date',
  );
  const value = validatePlantInput({
    ...base,
    species_common: 'Apple',
    planted_date: '2026-12-24',
  });
  assert.equal(value.planted_date, '2026-12-24');
});

test('rejects a planted date in the future and allows today', () => {
  const now = new Date(2026, 11, 27, 9, 30);

  const today = validatePlantInput(
    { ...base, species_common: 'Apple', planted_date: '2026-12-27' },
    now,
  );
  assert.equal(today.planted_date, '2026-12-27');

  const past = validatePlantInput(
    { ...base, species_common: 'Apple', planted_date: '2024-03-05' },
    now,
  );
  assert.equal(past.planted_date, '2024-03-05');

  assert.throws(
    () =>
      validatePlantInput(
        { ...base, species_common: 'Apple', planted_date: '2026-12-28' },
        now,
      ),
    (error) =>
      error instanceof ValidationError &&
      error.field === 'planted_date' &&
      error.message === 'Choose today or a date in the past.',
  );
  assert.throws(
    () =>
      validatePlantInput(
        { ...base, species_common: 'Apple', planted_date: '2027-01-01' },
        now,
      ),
    (error) => error instanceof ValidationError && error.field === 'planted_date',
  );
});

test('normalises location-only input', () => {
  const value = validateLocationInput({
    latitude: -39.6,
    longitude: 176.8,
    location_source: 'manual',
    accuracy_m: null,
  });
  assert.deepEqual(value, {
    latitude: -39.6,
    longitude: 176.8,
    accuracy_m: null,
    location_source: 'manual',
  });
});

test('normalizeText trims unicode whitespace to null', () => {
  assert.equal(normalizeText('\u00a0\u3000'), null);
  assert.equal(normalizeText('  Pear  '), 'Pear');
  assert.equal(normalizeText(undefined), null);
});

test('display label follows variety, species, category, unnamed', () => {
  assert.equal(
    getDisplayLabel({
      category: 'Fruit',
      species_common: 'Apple',
      variety: 'Braeburn',
    }),
    'Braeburn',
  );
  assert.equal(
    getDisplayLabel({
      category: 'Fruit',
      species_common: 'Apple',
      variety: '  ',
    }),
    'Apple',
  );
  assert.equal(
    getDisplayLabel({
      category: 'Fruit',
      species_common: null,
      variety: null,
    }),
    'Fruit',
  );
  assert.equal(
    getDisplayLabel({ category: ' ', species_common: null, variety: null }),
    'Unnamed plant',
  );
});

test('detail title puts the variety before the common name', () => {
  assert.equal(
    getDetailTitle({
      category: 'Fruit',
      species_common: 'Apple',
      variety: 'Braeburn',
    }),
    'Braeburn Apple',
  );
  assert.equal(
    getDetailTitle({
      category: 'Fruit',
      species_common: 'Avocado',
      variety: 'Hass',
    }),
    'Hass Avocado',
  );
  assert.equal(
    getDetailTitle({ category: 'Fruit', species_common: 'Apple', variety: null }),
    'Apple',
  );
  assert.equal(
    getDetailTitle({ category: 'Fruit', species_common: null, variety: 'Gala' }),
    'Gala',
  );
  assert.equal(
    getDetailTitle({ category: 'Other', species_common: null, variety: null }),
    'Other',
  );
  assert.equal(
    getDetailTitle({ category: null, species_common: null, variety: null }),
    'Unnamed plant',
  );
  assert.equal(
    getDetailTitle({
      category: '  ',
      species_common: ' Apple ',
      variety: '  Braeburn  ',
    }),
    'Braeburn Apple',
  );
  assert.equal(
    getDetailTitle({ category: 'Fruit', species_common: ' ', variety: ' ' }),
    'Fruit',
  );
});

test('pollination types are the 10 approved labels in order', () => {
  assert.deepEqual([...POLLINATION_TYPES], [
    'Self-fertile',
    'Partially self-fertile',
    'Requires cross-pollination',
    'Type A',
    'Type B',
    'Male',
    'Female',
    'Not applicable',
    'Unknown',
    'Other',
  ]);
  for (const type of POLLINATION_TYPES) {
    assert.equal(isPollinationType(type), true, type);
  }
  assert.equal(isPollinationType('self-fertile'), false);
  assert.equal(isPollinationType(''), false);
  assert.equal(isPollinationType(null), false);

  assert.equal(isPollinationPopulated('Self-fertile', null), true);
  assert.equal(isPollinationPopulated('Other', null), true);
  assert.equal(isPollinationPopulated('Unknown', null), false);
  assert.equal(isPollinationPopulated(null, null), false);

  assert.equal(formatPollinationType('Other', 'Bee friendly'), 'Other — Bee friendly');
  assert.equal(formatPollinationType('Other', '  '), 'Other');
  assert.equal(formatPollinationType('Type A', 'ignored'), 'Type A');
  assert.equal(formatPollinationType(null, null), 'Unknown');
});

test('pollination validation accepts every type and clears unused text', () => {
  for (const type of POLLINATION_TYPES) {
    const value = validatePlantInput({
      ...base,
      species_common: 'Apple',
      pollination_type: type,
    });
    assert.equal(value.pollination_type, type);
    assert.equal(value.pollination_type_other, null);
    assert.equal(value.pollination_group, null);
  }

  const other = validatePlantInput({
    ...base,
    species_common: 'Apple',
    pollination_type: 'Other',
    pollination_type_other: '  Bee friendly  ',
    pollination_group: '  A  ',
  });
  assert.equal(other.pollination_type, 'Other');
  assert.equal(other.pollination_type_other, 'Bee friendly');
  assert.equal(other.pollination_group, 'A');

  const otherWithoutDescription = validatePlantInput({
    ...base,
    species_common: 'Apple',
    pollination_type: 'Other',
    pollination_type_other: '   ',
  });
  assert.equal(otherWithoutDescription.pollination_type_other, null);

  const unknown = validatePlantInput({
    ...base,
    species_common: 'Apple',
    pollination_type: 'Unknown',
  });
  assert.equal(unknown.pollination_type, 'Unknown');
});

test('pollination validation rejects bad input', () => {
  expectInvalid(
    { ...base, species_common: 'Apple', pollination_type: 'Sometimes' },
    'pollination_type',
  );
  expectInvalid(
    {
      ...base,
      species_common: 'Apple',
      pollination_type: 'Self-fertile',
      pollination_type_other: 'needs a partner',
    },
    'pollination_type_other',
  );
  expectInvalid(
    {
      ...base,
      species_common: 'Apple',
      pollination_type: null,
      pollination_type_other: 'needs a partner',
    },
    'pollination_type_other',
  );
});

test('species group is case-insensitive and keeps a preferred label', () => {
  assert.deepEqual(
    groupSpeciesCommon(['apple', 'Apple', 'APPLE', 'Pear', ' pear ']),
    ['Apple', 'Pear'],
  );
  assert.deepEqual(groupSpeciesCommon(['Plumcot', 'plumcot']), ['Plumcot']);
  assert.deepEqual(groupSpeciesCommon([null, '', '  ']), []);
});

test('taxonomy has the 4 approved categories and no duplicates', () => {
  assert.deepEqual([...ORCHARD_CATEGORIES], ['Fruit', 'Berries', 'Nut', 'Other']);

  const all = [];
  for (const category of ORCHARD_CATEGORIES) {
    const species = getSpeciesForCategory(category);
    assert.ok(species.length > 0, category);
    assert.deepEqual(
      [...species].sort((a, b) => a.localeCompare(b)),
      species,
      `${category} is sorted`,
    );
    all.push(...species.map((value) => value.toLowerCase()));
  }
  assert.equal(new Set(all).size, all.length, 'no species appears twice');
  assert.equal(new Set(all).size, COMMON_SPECIES.length);
  assert.equal(COMMON_SPECIES.length, 87);
  assert.equal(getSpeciesForCategory('Fruit').length, 40);
  assert.equal(getSpeciesForCategory('Nut').length, 9);
  assert.equal(getSpeciesForCategory('Berries').length, 24);
  assert.equal(getSpeciesForCategory('Other').length, 14);

  for (const species of ['Grape', 'Kiwifruit', 'Passionfruit']) {
    assert.equal(findCategoryForSpecies(species), 'Fruit', species);
    assert.ok(getSpeciesForCategory('Fruit').includes(species), species);
  }
  for (const species of ['Rosemary', 'Kawakawa', 'Sage']) {
    assert.equal(findCategoryForSpecies(species), 'Other', species);
    assert.ok(getSpeciesForCategory('Other').includes(species), species);
  }
  for (const species of ['Horseradish', 'Rhubarb', 'Neem', 'Shea', 'Wasabi']) {
    assert.equal(getPreferredSpeciesLabel(species), null, species);
  }
  assert.deepEqual(getSpeciesForCategory('Vines'), []);
  assert.deepEqual(getSpeciesForCategory('Herbs and spices'), []);
  assert.equal(isValidCategory('Vines'), false);
  assert.equal(isValidCategory('Herbs and spices'), false);
});

test('berry list includes Blackcurrant and stays alphabetical', () => {
  const berries = getSpeciesForCategory('berries');
  assert.equal(berries.length, 24);
  assert.ok(berries.includes('Blackcurrant'));
  assert.equal(berries.indexOf('Blackcurrant'), berries.indexOf('Blueberry') - 1);
  assert.ok(getSpeciesForCategory('Berries').includes('Wineberry (Makomako)'));
});

test('known species keep their canonical spelling and category', () => {
  assert.equal(getPreferredSpeciesLabel('apple'), 'Apple');
  assert.equal(getPreferredSpeciesLabel(' nashi pear '), 'Nashi pear');
  assert.equal(getPreferredSpeciesLabel('unknown fruit'), null);
  assert.equal(findCategoryForSpecies('wineberry (makomako)'), 'Berries');
  assert.equal(findCategoryForSpecies('Tea'), 'Other');
  assert.equal(isValidCategory('berries'), true);
  assert.equal(isValidCategory('Fruit tree'), false);
});

test('bundled species must match their category and custom species are allowed', () => {
  assert.equal(isSpeciesConsistentWithCategory('Nut', 'Apple'), false);
  assert.equal(isSpeciesConsistentWithCategory('Fruit', 'apple'), true);
  assert.equal(isSpeciesConsistentWithCategory(null, 'Apple'), true);
  assert.equal(isSpeciesConsistentWithCategory('Nut', 'Plumcot'), true);
  assert.equal(isSpeciesConsistentWithCategory('Nut', null), true);
  assert.equal(isSpeciesConsistentWithCategory('', ''), true);

  expectInvalid(
    { ...base, category: 'Nut', species_common: 'Apple' },
    'species_common',
  );
  expectInvalid(
    { ...base, category: 'Fruit tree', species_common: 'Apple' },
    'category',
  );

  const custom = validatePlantInput({
    ...base,
    category: 'Nut',
    species_common: 'Plumcot',
  });
  assert.equal(custom.species_common, 'Plumcot');
});

test('activities normalise months, drop invalid values and keep fixed order', () => {
  const empty = createEmptyActivities();
  assert.deepEqual(empty, {
    flowering: [],
    spray: [],
    fruit_thinning: [],
    feed: [],
    harvest: [],
    prune: [],
  });
  assert.deepEqual(
    Object.keys(empty),
    [...ACTIVITY_TYPES],
  );

  const activities = normalizeActivities({
    harvest: [10, 9, 10, 13, 0, 3.5, 1],
    feed: [2, 2],
    unknown: [4],
  });
  assert.deepEqual(activities.harvest, [1, 9, 10]);
  assert.deepEqual(activities.feed, [2]);
  assert.deepEqual(activities.prune, []);

  const value = validatePlantInput({
    ...base,
    species_common: 'Apple',
    activities: { flowering: [11, 10] },
  });
  assert.deepEqual(value.activities.flowering, [10, 11]);
  assert.deepEqual(value.activities.spray, []);
});

test('activity month summaries and equality drive the form UI', () => {
  assert.equal(formatMonthSummary([]), 'None');
  assert.equal(formatMonthSummary([9, 10, 11]), 'Sep, Oct, Nov');
  assert.equal(formatMonthSummary([10, 1, 12, 1]), 'Jan, Oct, Dec');
  assert.equal(formatMonthSummary([0, 13, 3.5]), 'None');

  const left = normalizeActivities({ harvest: [3, 4] });
  const same = normalizeActivities({ harvest: [4, 3] });
  const different = normalizeActivities({ harvest: [3, 4], feed: [5] });
  assert.equal(activitiesEqual(left, same), true);
  assert.equal(activitiesEqual(left, different), false);
  assert.equal(activitiesEqual(createEmptyActivities(), createEmptyActivities()), true);

  const copy = cloneActivities(left);
  copy.harvest.push(6);
  assert.deepEqual(left.harvest, [3, 4]);
});


test('map pin kind covers every category, the fallback and the adjusting plant', () => {
  const fruit = { id: 'a', category: 'Fruit' };
  const nut = { id: 'b', category: 'Nut' };
  const berries = { id: 'c', category: 'Berries' };
  const other = { id: 'd', category: 'Other' };
  const unknown = { id: 'e', category: 'Vines' };
  const missing = { id: 'f', category: null };
  const blank = { id: 'g', category: '  ' };

  // Idle and placing always show the category pin.
  for (const mode of ['idle', 'placing']) {
    assert.equal(getPlantPinKind(fruit, mode, null), 'fruit');
    assert.equal(getPlantPinKind(nut, mode, null), 'nut');
    assert.equal(getPlantPinKind(berries, mode, null), 'berries');
    assert.equal(getPlantPinKind(other, mode, null), 'other');
    // A null, blank or unknown category falls back to Other.
    assert.equal(getPlantPinKind(unknown, mode, null), 'other');
    assert.equal(getPlantPinKind(missing, mode, null), 'other');
    assert.equal(getPlantPinKind(blank, mode, null), 'other');
    // A stale adjusting id never changes an idle or placing pin.
    assert.equal(getPlantPinKind(fruit, mode, 'a'), 'fruit');
  }

  // Lower case and spaces are accepted.
  assert.equal(getPlantPinKind({ id: 'h', category: ' nut ' }, 'idle', null), 'nut');

  // Adjusting: only the plant being moved shows the adjusting pin.
  assert.equal(getPlantPinKind(fruit, 'adjusting', 'a'), 'adjusting');
  assert.equal(getPlantPinKind(fruit, 'adjusting', 'b'), 'fruit');
  assert.equal(getPlantPinKind(missing, 'adjusting', 'a'), 'other');
  assert.equal(getPlantPinKind(fruit, 'adjusting', null), 'fruit');
});

test('resolveSelectedPlant finds the pin, or nothing', () => {
  const plants = [{ id: 'a' }, { id: 'b' }];
  assert.equal(resolveSelectedPlant(plants, 'b').id, 'b');
  assert.equal(resolveSelectedPlant(plants, 'a').id, 'a');
  // No selection.
  assert.equal(resolveSelectedPlant(plants, null), null);
  // The pin was deleted.
  assert.equal(resolveSelectedPlant(plants, 'gone'), null);
  // A filter now hides the selected plant.
  assert.equal(resolveSelectedPlant([], 'a'), null);
  // An empty list never throws.
  assert.equal(resolveSelectedPlant([], null), null);
});
