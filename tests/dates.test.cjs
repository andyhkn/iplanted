const test = require('node:test');
const assert = require('node:assert/strict');

const {
  formatDisplayDate,
  formatLocalDate,
  isValidLocalDate,
  parseLocalDate,
  todayLocalDate,
} = require('../.test-build/src/utils/dates.js');

test('formats a local calendar date with padded parts', () => {
  assert.equal(formatLocalDate(new Date(2026, 0, 5, 12, 0, 0)), '2026-01-05');
  assert.equal(formatLocalDate(new Date(2026, 11, 24, 0, 0, 0)), '2026-12-24');
});

test('keeps the local day across the NZDT UTC boundary', () => {
  // 11:30 UTC on 31 Dec is 00:30 on 1 Jan in Pacific/Auckland (UTC+13).
  assert.equal(
    formatLocalDate(new Date('2026-12-31T11:30:00.000Z')),
    '2027-01-01',
  );
  // 10:30 UTC is still 23:30 on 31 Dec in Pacific/Auckland.
  assert.equal(
    formatLocalDate(new Date('2026-12-31T10:30:00.000Z')),
    '2026-12-31',
  );
});

test('parses YYYY-MM-DD at local midnight, not UTC midnight', () => {
  const parsed = parseLocalDate('2026-12-24');
  assert.ok(parsed instanceof Date);
  assert.equal(parsed.getFullYear(), 2026);
  assert.equal(parsed.getMonth(), 11);
  assert.equal(parsed.getDate(), 24);
  assert.equal(parsed.getHours(), 0);
  assert.equal(parsed.getMinutes(), 0);
});

test('rejects impossible or badly formatted dates', () => {
  for (const value of [
    '2026-02-30',
    '2026-13-01',
    '2026-00-10',
    '24/12/2026',
    '',
    '2026-1-5',
    'not a date',
  ]) {
    assert.equal(parseLocalDate(value), null, value);
    assert.equal(isValidLocalDate(value), false, value);
  }
  assert.equal(isValidLocalDate('2026-12-24'), true);
});

test('todayLocalDate uses the injected local clock', () => {
  assert.equal(
    todayLocalDate(new Date(2026, 11, 24, 23, 59, 0)),
    '2026-12-24',
  );
});

test('formatDisplayDate reads a stored date as words', () => {
  assert.equal(formatDisplayDate('2026-12-27'), '27 Dec 2026');
  assert.equal(formatDisplayDate('2026-01-01'), '1 Jan 2026');
  assert.equal(formatDisplayDate('2026-12-31'), '31 Dec 2026');
});

test('formatDisplayDate returns an invalid value unchanged', () => {
  for (const value of ['', 'Unknown', '2026-02-30', '27/12/2026', '2026-1-5']) {
    assert.equal(formatDisplayDate(value), value);
  }
});
