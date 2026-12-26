// The age arithmetic. Every expected value was worked out from a calendar, not
// copied from the program's own answer.
//   node --harmony-temporal --test "tests/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HEARTBEAT_BRACKETS,
  calculateAge,
  compareAges,
  countLeapDaysLived,
  formatDurationLong,
  getGeneration,
  integrateAgeBracketedCount,
  parseISODate,
  parseTime24,
} from '../age.js';

const d = parseISODate;
const age = (dob, asOf, options) => calculateAge(d(dob), d(asOf), options);

test('a date that does not exist is refused, never moved to one that does', () => {
  for (const bad of ['2023-02-29', '2023-13-01', '2023-04-31', '23-01-01', '0000-01-01', '', null]) assert.equal(d(bad), null);
  assert.equal(d(' 2024-02-29 ').toString(), '2024-02-29');
  assert.equal(parseTime24('24:00'), null);
  assert.equal(parseTime24('9:30'), null);
  assert.equal(parseTime24('23:59').toString(), '23:59:00');
});

test('age is whole years, months and days, and the same span in days', () => {
  const r = age('1998-09-09', '2026-12-14');
  assert.deepEqual([r.years, r.months, r.days, r.totalDays, r.totalMonths], [28, 3, 5, 10323, 339]);
  assert.deepEqual([r.totalWeeks, r.remWeekDays], [1474, 5]);
  assert.equal(r.bornWeekday, 'Wednesday');
});

test('the day before a birthday is still the year before', () => {
  const eve = age('2000-06-15', '2026-06-14');
  assert.deepEqual([eve.years, eve.isBirthdayToday, eve.daysUntilNext, eve.turningAge], [25, false, 1, 26]);
  const day = age('2000-06-15', '2026-06-15');
  assert.deepEqual([day.years, day.isBirthdayToday, day.daysUntilNext, day.turningAge], [26, true, 0, 26]);
  assert.equal(day.nextBirthdayISO, '2027-06-15');
});

test('a birthday early next year is counted across the new year', () => {
  const r = age('2000-01-02', '2026-12-31');
  assert.deepEqual([r.nextBirthdayISO, r.daysUntilNext, r.turningAge], ['2027-01-02', 2, 27]);
});

test('someone born on 29 February has a birthday every year: the 28th when there is no 29th', () => {
  assert.equal(age('2000-02-29', '2026-02-28').isBirthdayToday, true);
  const leap = age('2000-02-29', '2028-02-28');
  assert.deepEqual([leap.isBirthdayToday, leap.nextBirthdayISO], [false, '2028-02-29']);
  const next = age('2000-02-29', '2027-03-01').upcomingBirthdays;
  assert.deepEqual(next.slice(0, 2).map((b) => [b.isoDate, b.isTrueLeapDay, b.isLeapObserved]), [['2028-02-29', true, false], ['2029-02-28', false, true]]);
});

test('leap days lived count both ends and skip the century that has none', () => {
  assert.equal(countLeapDaysLived(d('2000-02-29'), d('2004-02-29')), 2);
  assert.equal(countLeapDaysLived(d('2000-03-01'), d('2004-02-28')), 0);
  assert.equal(countLeapDaysLived(d('1896-01-01'), d('1904-12-31')), 2); // 1896 and 1904, not 1900
});

test('milestones fall on the day the count is reached', () => {
  const at = (r, label) => r.milestones.find((m) => m.label === label);
  assert.equal(at(age('2000-01-01', '2002-09-27'), '1,000 days').isoDate, '2002-09-27');
  assert.equal(at(age('2000-01-01', '2002-09-27'), '1,000 days').isToday, true);
  // The Unix clock passed 1,000,000,000 seconds on 2001-09-09 at 01:46:40.
  assert.equal(at(age('1970-01-01', '2020-01-01'), '1B seconds').isoDate, '2001-09-09');
  // Born late in the evening, the same count is reached a day later.
  assert.equal(at(age('1970-01-01', '2020-01-01', { birthTime: parseTime24('23:00') }), '1B seconds').isoDate, '2001-09-10');
});

test('a date of birth after the chosen day is refused, and the day itself is age zero', () => {
  assert.match(age('2026-01-02', '2026-01-01').error, /on or before/);
  const born = age('2026-01-01', '2026-01-01');
  assert.deepEqual([born.years, born.totalDays, born.ageLongText], [0, 0, '0 days']);
});

test('heartbeats use the rate of each stage of life, not the last one for all of it', () => {
  const year = 365.2425 * 86400;
  assert.equal(integrateAgeBracketedCount(year, HEARTBEAT_BRACKETS).total, 68_373_396); // 525,949.2 min at 130
  assert.equal(integrateAgeBracketedCount(2 * year, HEARTBEAT_BRACKETS).total, 126_227_808); // and as many at 110
  assert.equal(integrateAgeBracketedCount(0, HEARTBEAT_BRACKETS).total, 0);
});

test('a generation begins on its first year', () => {
  assert.deepEqual([1945, 1946, 1964, 1965, 1996, 1997, 2012, 2013].map(getGeneration), ['Silent Generation', 'Baby Boomer', 'Baby Boomer', 'Generation X', 'Millennial', 'Generation Z', 'Generation Z', 'Generation Alpha']);
});

test('two people: the gap, who is older, and when one was twice the other', () => {
  const r = compareAges(d('1995-05-10'), d('1999-11-22'), d('2026-12-14'));
  assert.deepEqual([r.olderLabel, r.years, r.months, r.days, r.totalDaysApart], ['Person A', 4, 6, 12, 1657]);
  assert.deepEqual([r.doubleAgeISO, r.doubleAgePassed], ['2004-06-05', true]);
  const swapped = compareAges(d('1999-11-22'), d('1995-05-10'), d('2026-12-14'));
  assert.deepEqual([swapped.olderLabel, swapped.totalDaysApart], ['Person B', 1657]);
  const same = compareAges(d('2000-01-01'), d('2000-01-01'), d('2026-12-14'));
  assert.deepEqual([same.sameDay, same.doubleAgeISO], [true, null]);
});

test('a length of time leaves out the parts that are zero', () => {
  assert.equal(formatDurationLong({ years: 1, months: 0, days: 2 }), '1 year, 2 days');
});
