const test = require('node:test');
const assert = require('node:assert/strict');

const {
  WORLD_REGION,
  getInitialMapRegion,
  getStarterRegion,
} = require('../.test-build/src/domain/starterRegion.js');

const COUNTRIES = {
  NZ: [-41, 173, 14, 14],
  AU: [-27, 134, 36, 44],
  GB: [55, -3, 12, 11],
  IE: [53.4, -8, 5, 6],
  US: [38, -96, 30, 62],
  CA: [58, -96, 36, 90],
  ZA: [-28.5, 25, 15, 18],
};

test('every listed country has its own starter region', () => {
  for (const [code, expected] of Object.entries(COUNTRIES)) {
    const region = getStarterRegion(code);
    assert.deepEqual(
      [
        region.latitude,
        region.longitude,
        region.latitudeDelta,
        region.longitudeDelta,
      ],
      expected,
      code,
    );
  }
});

test('country codes ignore case and spaces', () => {
  assert.deepEqual(getStarterRegion(' nz '), getStarterRegion('NZ'));
  assert.deepEqual(getStarterRegion('au'), getStarterRegion('AU'));
  assert.deepEqual(getStarterRegion('\tgb\n'), getStarterRegion('GB'));
});

test('unlisted, empty and missing codes fall back to the world view', () => {
  const world = [
    WORLD_REGION.latitude,
    WORLD_REGION.longitude,
    WORLD_REGION.latitudeDelta,
    WORLD_REGION.longitudeDelta,
  ];
  assert.deepEqual(world, [20, 0, 100, 120]);

  for (const code of ['JP', 'FR', 'nz1', '', '   ', null, undefined]) {
    assert.deepEqual(getStarterRegion(code), WORLD_REGION, String(code));
  }
});

function plant(overrides = {}) {
  return {
    id: 'p1',
    category: 'Fruit',
    species_common: 'Apple',
    variety: 'Braeburn',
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

test('saved plants open close up on the most recently updated one', () => {
  const region = getInitialMapRegion(
    [
      plant({ id: 'a', latitude: 1, longitude: 2, updated_at: '2026-02-01T00:00:00.000Z' }),
      plant({ id: 'b', latitude: -39.6, longitude: 176.8, updated_at: '2026-05-01T00:00:00.000Z' }),
      plant({ id: 'c', latitude: 3, longitude: 4, updated_at: '2026-03-01T00:00:00.000Z' }),
    ],
    'NZ',
  );
  assert.deepEqual(region, {
    latitude: -39.6,
    longitude: 176.8,
    latitudeDelta: 0.001,
    longitudeDelta: 0.001,
  });
});

test('no saved plants open on the locale country', () => {
  assert.deepEqual(getInitialMapRegion([], 'AU'), getStarterRegion('AU'));
  assert.deepEqual(getInitialMapRegion([], 'JP'), WORLD_REGION);
  assert.deepEqual(getInitialMapRegion([], null), WORLD_REGION);
  assert.deepEqual(getInitialMapRegion([], undefined), WORLD_REGION);
});
