/**
 * Age calculation engine built on Temporal Plain types (location-agnostic calendar math)
 * and Temporal.ZonedDateTime for live elapsed time.
 *
 * Uses native Temporal when supported (Chrome 144+, Edge 144+, Firefox 139+),
 * dynamically loading temporal-polyfill on browsers without native support.
 */

export const WEEKDAYS = [
  '',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const MONTHS_SHORT = [
  '',
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const MONTHS_LONG = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Ensures globalThis.Temporal is available, loading temporal-polyfill on demand if needed.
 */
export async function ensureTemporal() {
  if (typeof globalThis.Temporal !== 'undefined') return globalThis.Temporal;
  const mod = await import('https://esm.sh/temporal-polyfill@0.3.0');
  globalThis.Temporal = mod.Temporal;
  if (mod.toTemporalInstant && !Date.prototype.toTemporalInstant) {
    Date.prototype.toTemporalInstant = mod.toTemporalInstant;
  }
  return globalThis.Temporal;
}

export function todayPlainDate() {
  return Temporal.Now.plainDateISO();
}

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Strictly parses an ISO YYYY-MM-DD calendar date string into Temporal.PlainDate.
 * Rejects nonexistent calendar dates (e.g. 2023-02-29) rather than clamping.
 */
export function parseISODate(str) {
  if (typeof str !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || year > 9999) return null;
  try {
    return Temporal.PlainDate.from({ year, month, day }, { overflow: 'reject' });
  } catch {
    return null;
  }
}

/**
 * Strictly parses a 24-hour HH:MM time string into Temporal.PlainTime.
 */
export function parseTime24(str) {
  if (typeof str !== 'string' || !str.trim()) return null;
  const match = /^(\d{2}):(\d{2})$/.exec(str.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  try {
    return Temporal.PlainTime.from({ hour, minute }, { overflow: 'reject' });
  } catch {
    return null;
  }
}

/**
 * Formats a Temporal.PlainDate as worded Onyx display date, e.g. "Monday, 14 December 2026".
 */
export function formatWordedDate(pd, { includeWeekday = true, shortMonth = false } = {}) {
  const month = shortMonth ? MONTHS_SHORT[pd.month] : MONTHS_LONG[pd.month];
  const base = `${pd.day} ${month} ${pd.year}`;
  return includeWeekday ? `${WEEKDAYS[pd.dayOfWeek]}, ${base}` : base;
}

/**
 * Formats a Temporal.Duration using Intl.DurationFormat when available.
 */
export function formatDurationLong(duration) {
  const parts = {
    years: duration.years || 0,
    months: duration.months || 0,
    days: duration.days || 0,
  };
  if (parts.years === 0 && parts.months === 0 && parts.days === 0) {
    return '0 days';
  }
  if (typeof Intl !== 'undefined' && typeof Intl.DurationFormat === 'function') {
    const df = new Intl.DurationFormat('en-US', { style: 'long' });
    return df.format(parts);
  }
  const out = [];
  if (parts.years) out.push(`${parts.years} ${parts.years === 1 ? 'year' : 'years'}`);
  if (parts.months) out.push(`${parts.months} ${parts.months === 1 ? 'month' : 'months'}`);
  if (parts.days) out.push(`${parts.days} ${parts.days === 1 ? 'day' : 'days'}`);
  return out.join(', ');
}

export const WORLD_LIFE_EXPECTANCY_YEARS = 73.8; // UN World Population Prospects 2024 (2026 global avg)
const AVG_YEAR_SECONDS = 365.2425 * 86400;

// Clinical resting average rates by life stage (beats/min & breaths/min)
export const HEARTBEAT_BRACKETS = [
  { minAge: 0, maxAge: 1, rate: 130 },
  { minAge: 1, maxAge: 3, rate: 110 },
  { minAge: 3, maxAge: 6, rate: 98 },
  { minAge: 6, maxAge: 12, rate: 85 },
  { minAge: 12, maxAge: 18, rate: 75 },
  { minAge: 18, maxAge: Infinity, rate: 72 },
];

export const BREATH_BRACKETS = [
  { minAge: 0, maxAge: 1, rate: 40 },
  { minAge: 1, maxAge: 3, rate: 30 },
  { minAge: 3, maxAge: 6, rate: 25 },
  { minAge: 6, maxAge: 12, rate: 21 },
  { minAge: 12, maxAge: 18, rate: 17 },
  { minAge: 18, maxAge: Infinity, rate: 16 },
];

/**
 * Integrates total count across age-stratified rate brackets for a given elapsed duration in seconds.
 */
export function integrateAgeBracketedCount(totalSeconds, brackets) {
  if (totalSeconds <= 0) {
    return { total: 0, weightedAvgPerMin: brackets[0].rate, currentRatePerMin: brackets[0].rate };
  }
  let total = 0;
  let currentRatePerMin = brackets[brackets.length - 1].rate;
  for (const b of brackets) {
    const startSec = b.minAge * AVG_YEAR_SECONDS;
    const endSec = b.maxAge === Infinity ? Infinity : b.maxAge * AVG_YEAR_SECONDS;
    if (totalSeconds <= startSec) break;
    const spanSec = Math.min(totalSeconds, endSec) - startSec;
    total += (spanSec / 60) * b.rate;
    currentRatePerMin = b.rate;
  }
  const weightedAvgPerMin = total / (totalSeconds / 60);
  return { total: Math.round(total), weightedAvgPerMin, currentRatePerMin };
}

// Sidereal orbital periods in Earth days (NASA Planetary Fact Sheet)
export const PLANETS = [
  { name: 'Mercury', orbitalDays: 87.969, orbitLabel: '88d orbit' },
  { name: 'Venus', orbitalDays: 224.701, orbitLabel: '225d orbit' },
  { name: 'Mars', orbitalDays: 686.98, orbitLabel: '687d orbit' },
  { name: 'Jupiter', orbitalDays: 4332.589, orbitLabel: '11.9y orbit' },
  { name: 'Saturn', orbitalDays: 10759.22, orbitLabel: '29.5y orbit' },
  { name: 'Uranus', orbitalDays: 30685.4, orbitLabel: '84.0y orbit' },
  { name: 'Neptune', orbitalDays: 60189, orbitLabel: '164.8y orbit' },
];

export function getGenerationInfo(year) {
  if (year >= 2025) return { name: 'Generation Beta', range: '2025–present' };
  if (year >= 2013) return { name: 'Generation Alpha', range: '2013–2024' };
  if (year >= 1997) return { name: 'Generation Z', range: '1997–2012' };
  if (year >= 1981) return { name: 'Millennial', range: '1981–1996' };
  if (year >= 1965) return { name: 'Generation X', range: '1965–1980' };
  if (year >= 1946) return { name: 'Baby Boomer', range: '1946–1964' };
  if (year >= 1928) return { name: 'Silent Generation', range: '1928–1945' };
  if (year >= 1901) return { name: 'Greatest Generation', range: '1901–1927' };
  return { name: 'Pre-1901', range: 'Before 1901' };
}

export function getGeneration(year) {
  return getGenerationInfo(year).name;
}

/**
 * Counts how many February 29 leap days occur between dob and asOf (inclusive).
 */
export function countLeapDaysLived(dob, asOf) {
  let count = 0;
  for (let y = dob.year; y <= asOf.year; y++) {
    if (!isLeapYear(y)) continue;
    const feb29 = Temporal.PlainDate.from({ year: y, month: 2, day: 29 });
    if (
      Temporal.PlainDate.compare(feb29, dob) >= 0 &&
      Temporal.PlainDate.compare(feb29, asOf) <= 0
    ) {
      count++;
    }
  }
  return count;
}

/**
 * Returns the observed birthday in a given year (constraining Feb 29 -> Feb 28 in non-leap years).
 */
export function birthdayInYear(dob, year) {
  return Temporal.PlainDate.from(
    { year, month: dob.month, day: dob.day },
    { overflow: 'constrain' }
  );
}

/**
 * Calculates full age breakdown, next-birthday countdown, milestones, and upcoming birthdays.
 */
export function calculateAge(dob, asOf, { birthTime = null, isAsOfToday = false, nowZdt = null } = {}) {
  if (Temporal.PlainDate.compare(dob, asOf) > 0) {
    return { error: 'Date of birth must be on or before the as-of date.' };
  }

  // Exact calendar age (years, months, days)
  const ageDuration = asOf.since(dob, { largestUnit: 'year' });
  const years = ageDuration.years;
  const months = ageDuration.months;
  const days = ageDuration.days;

  // Total calendar days
  const totalDays = asOf.since(dob, { largestUnit: 'day' }).days;
  const totalWeeks = Math.floor(totalDays / 7);
  const remWeekDays = totalDays % 7;
  const totalMonths = years * 12 + months;

  // Elapsed hours / minutes / seconds
  let totalSeconds;
  if (isAsOfToday && nowZdt) {
    const startTime = birthTime || Temporal.PlainTime.from({ hour: 0, minute: 0 });
    const startZdt = dob.toZonedDateTime({
      timeZone: nowZdt.timeZoneId,
      plainTime: startTime,
    });
    const diffNs = nowZdt.epochNanoseconds - startZdt.epochNanoseconds;
    totalSeconds = diffNs > 0n ? Number(diffNs / 1_000_000_000n) : 0;
  } else {
    totalSeconds = totalDays * 86400;
  }

  const totalMinutes = Math.floor(totalSeconds / 60);
  const totalHours = Math.floor(totalSeconds / 3600);

  // Next & previous birthday
  const isLeapDayBaby = dob.month === 2 && dob.day === 29;
  const thisYearBday = birthdayInYear(dob, asOf.year);
  const cmpThisYear = Temporal.PlainDate.compare(thisYearBday, asOf);
  const isBirthdayToday = cmpThisYear === 0;

  let prevBirthday;
  let nextBirthday;
  if (isBirthdayToday) {
    prevBirthday = thisYearBday;
    nextBirthday = birthdayInYear(dob, asOf.year + 1);
  } else if (cmpThisYear > 0) {
    prevBirthday = birthdayInYear(dob, asOf.year - 1);
    nextBirthday = thisYearBday;
  } else {
    prevBirthday = thisYearBday;
    nextBirthday = birthdayInYear(dob, asOf.year + 1);
  }

  const daysUntilNext = isBirthdayToday ? 0 : asOf.until(nextBirthday, { largestUnit: 'day' }).days;
  const cycleLengthDays = prevBirthday.until(nextBirthday, { largestUnit: 'day' }).days;
  const daysIntoCycle = prevBirthday.until(asOf, { largestUnit: 'day' }).days;
  const yearProgressPct = isBirthdayToday
    ? 100
    : Math.min(100, Math.max(0, (daysIntoCycle / cycleLengthDays) * 100));

  const turningAge = isBirthdayToday ? asOf.year - dob.year : nextBirthday.year - dob.year;

  // Life milestones (10 iconic dates, matching the 10-row Upcoming birthdays card)
  const baseDateTime = dob.toPlainDateTime(birthTime || Temporal.PlainTime.from({ hour: 0, minute: 0 }));
  const milestoneSpecs = [
    { label: '1,000 days', kind: 'days', date: dob.add({ days: 1000 }) },
    { label: '5,000 days', kind: 'days', date: dob.add({ days: 5000 }) },
    { label: '100,000 hours', kind: 'hours', date: baseDateTime.add({ hours: 100_000 }).toPlainDate() },
    { label: '500M seconds', kind: 'seconds', date: baseDateTime.add({ seconds: 500_000_000 }).toPlainDate() },
    { label: '10,000 days', kind: 'days', date: dob.add({ days: 10_000 }) },
    { label: '1B seconds', kind: 'seconds', date: baseDateTime.add({ seconds: 1_000_000_000 }).toPlainDate() },
    { label: '15,000 days', kind: 'days', date: dob.add({ days: 15_000 }) },
    { label: '20,000 days', kind: 'days', date: dob.add({ days: 20_000 }) },
    { label: '2B seconds', kind: 'seconds', date: baseDateTime.add({ seconds: 2_000_000_000 }).toPlainDate() },
    { label: '25,000 days', kind: 'days', date: dob.add({ days: 25_000 }) },
  ];

  const milestones = milestoneSpecs
    .map((m) => {
      const daysDelta = asOf.until(m.date, { largestUnit: 'day' }).days;
      return {
        label: m.label,
        kind: m.kind,
        date: m.date,
        isoDate: m.date.toString(),
        weekday: WEEKDAYS[m.date.dayOfWeek],
        passed: daysDelta < 0,
        isToday: daysDelta === 0,
        daysDelta,
      };
    })
    .sort((a, b) => Temporal.PlainDate.compare(a.date, b.date));

  // Next 10 birthdays (starting from nextBirthday if not today, or today's birthday + 9 more)
  const startBdayYear = isBirthdayToday ? asOf.year : nextBirthday.year;
  const upcomingBirthdays = [];
  for (let i = 0; i < 10; i++) {
    const y = startBdayYear + i;
    const bDate = birthdayInYear(dob, y);
    upcomingBirthdays.push({
      year: y,
      age: y - dob.year,
      date: bDate,
      isoDate: bDate.toString(),
      weekday: WEEKDAYS[bDate.dayOfWeek],
      isLeapObserved: isLeapDayBaby && !isLeapYear(y),
      isTrueLeapDay: isLeapDayBaby && isLeapYear(y),
      isCurrent: isBirthdayToday && i === 0,
    });
  }

  // Fun statistics (age-bracketed heartbeats & breaths, world avg life expectancy)
  const exactDays = totalSeconds / 86400;
  const heartbeatStats = integrateAgeBracketedCount(totalSeconds, HEARTBEAT_BRACKETS);
  const breathStats = integrateAgeBracketedCount(totalSeconds, BREATH_BRACKETS);
  const exactYears = exactDays / 365.2425;
  const lifespanPct = (exactYears / WORLD_LIFE_EXPECTANCY_YEARS) * 100;
  const generationInfo = getGenerationInfo(dob.year);
  const planets = PLANETS.map((p) => {
    const planetAge = exactDays / p.orbitalDays;
    const nextOrbitNumber = Math.floor(planetAge) + 1;
    const nextOrbitDays = Math.round(nextOrbitNumber * p.orbitalDays);
    const nextBirthdayDate = dob.add({ days: nextOrbitDays });
    return {
      name: p.name,
      orbitLabel: p.orbitLabel,
      age: planetAge,
      nextOrbitNumber,
      nextBirthdayISO: nextBirthdayDate.toString(),
      nextBirthdayWeekday: WEEKDAYS[nextBirthdayDate.dayOfWeek],
    };
  });

  return {
    error: null,
    dob,
    asOf,
    dobISO: dob.toString(),
    asOfISO: asOf.toString(),
    bornWeekday: WEEKDAYS[dob.dayOfWeek],
    ageDuration,
    ageLongText: formatDurationLong(ageDuration),
    years,
    months,
    days,
    totalMonths,
    totalWeeks,
    remWeekDays,
    totalDays,
    totalHours,
    totalMinutes,
    totalSeconds,
    isBirthdayToday,
    isLeapDayBaby,
    prevBirthday,
    nextBirthday,
    nextBirthdayISO: nextBirthday.toString(),
    nextBirthdayWeekday: WEEKDAYS[nextBirthday.dayOfWeek],
    daysUntilNext,
    turningAge,
    yearProgressPct,
    leapDaysLived: countLeapDaysLived(dob, asOf),
    dayOfYear: dob.dayOfYear,
    daysInBirthYear: dob.daysInYear,
    generation: generationInfo.name,
    generationInfo,
    heartbeats: heartbeatStats.total,
    heartbeatAvgBpm: heartbeatStats.weightedAvgPerMin,
    breaths: breathStats.total,
    breathAvgPerMin: breathStats.weightedAvgPerMin,
    exactYears,
    lifespanPct,
    planets,
    milestones,
    upcomingBirthdays,
  };
}

/**
 * Compares two dates of birth and computes exact age difference + 2x age milestone.
 */
export function compareAges(dobA, dobB, asOf) {
  const cmp = Temporal.PlainDate.compare(dobA, dobB);
  const sameDay = cmp === 0;
  const older = cmp <= 0 ? dobA : dobB;
  const younger = cmp <= 0 ? dobB : dobA;
  const olderLabel = cmp < 0 ? 'Person A' : cmp > 0 ? 'Person B' : 'Same day';
  const youngerLabel = cmp < 0 ? 'Person B' : cmp > 0 ? 'Person A' : 'Same day';

  const gapDuration = younger.since(older, { largestUnit: 'year' });
  const totalDaysApart = younger.since(older, { largestUnit: 'day' }).days;
  const totalWeeksApart = Math.floor(totalDaysApart / 7);
  const remWeekDaysApart = totalDaysApart % 7;

  // Date when older person is/was exactly 2x the younger person's age (in days)
  const doubleAgeDate = sameDay ? null : younger.add({ days: totalDaysApart });
  const doubleAgeDaysDelta = doubleAgeDate
    ? asOf.until(doubleAgeDate, { largestUnit: 'day' }).days
    : null;

  const ageA = Temporal.PlainDate.compare(dobA, asOf) <= 0
    ? asOf.since(dobA, { largestUnit: 'year' })
    : null;
  const ageB = Temporal.PlainDate.compare(dobB, asOf) <= 0
    ? asOf.since(dobB, { largestUnit: 'year' })
    : null;

  return {
    sameDay,
    older,
    younger,
    olderLabel,
    youngerLabel,
    gapDuration,
    gapLongText: formatDurationLong(gapDuration),
    years: gapDuration.years,
    months: gapDuration.months,
    days: gapDuration.days,
    totalDaysApart,
    totalWeeksApart,
    remWeekDaysApart,
    doubleAgeDate,
    doubleAgeISO: doubleAgeDate ? doubleAgeDate.toString() : null,
    doubleAgeWeekday: doubleAgeDate ? WEEKDAYS[doubleAgeDate.dayOfWeek] : null,
    doubleAgePassed: doubleAgeDaysDelta !== null ? doubleAgeDaysDelta < 0 : false,
    doubleAgeDaysDelta,
    ageA,
    ageB,
  };
}
