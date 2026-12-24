const test = require('node:test');
const assert = require('node:assert/strict');

const {
  getDisplayLabel,
} = require('../.test-build/src/domain/plant.js');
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
  getPreferredSpeciesLabel,
} = require('../.test-build/src/domain/taxonomy.js');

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
  const category = validatePlantInput({ ...base, category: 'Fruit tree' });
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
  assert.equal(hasIdentificationField('Fruit tree', null, null), true);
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
    category: '  Fruit tree  ',
    species_common: '  ',
    variety: ' Braeburn ',
    planted_date: null,
    rootstock: '  ',
    pollination: null,
    notes: '  ',
  });

  assert.equal(value.category, 'Fruit tree');
  assert.equal(value.species_common, null);
  assert.equal(value.variety, 'Braeburn');
  assert.equal(value.planted_date, null);
  assert.equal(value.rootstock, null);
  assert.equal(value.pollination, null);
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
      category: 'Fruit tree',
      species_common: 'Apple',
      variety: 'Braeburn',
    }),
    'Braeburn',
  );
  assert.equal(
    getDisplayLabel({
      category: 'Fruit tree',
      species_common: 'Apple',
      variety: '  ',
    }),
    'Apple',
  );
  assert.equal(
    getDisplayLabel({
      category: 'Fruit tree',
      species_common: null,
      variety: null,
    }),
    'Fruit tree',
  );
  assert.equal(
    getDisplayLabel({ category: ' ', species_common: null, variety: null }),
    'Unnamed plant',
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

test('bundled taxonomy is sorted and known values get title case', () => {
  assert.ok(ORCHARD_CATEGORIES.includes('Fruit tree'));
  assert.ok(ORCHARD_CATEGORIES.includes('Other orchard plant'));
  assert.ok(COMMON_SPECIES.includes('Apple'));
  assert.ok(COMMON_SPECIES.includes('Walnut'));
  assert.deepEqual(
    [...COMMON_SPECIES].sort((a, b) => a.localeCompare(b)),
    [...COMMON_SPECIES],
  );
  assert.equal(getPreferredSpeciesLabel('apple'), 'Apple');
  assert.equal(getPreferredSpeciesLabel('unknown fruit'), null);
});
