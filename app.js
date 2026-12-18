import {
  ensureTemporal,
  todayPlainDate,
  parseISODate,
  parseTime24,
  formatWordedDate,
  formatDurationLong,
  calculateAge,
  compareAges,
  WEEKDAYS,
  WORLD_LIFE_EXPECTANCY_YEARS,
  HEARTBEAT_BRACKETS,
  BREATH_BRACKETS,
  integrateAgeBracketedCount,
} from './age.js';
import { renderShareCard, canvasToBlob } from './card.js';

const STORAGE_DOB = 'onyx.agecalc.dob.v1';
const STORAGE_CMP_A = 'onyx.agecalc.cmpA.v1';
const STORAGE_CMP_B = 'onyx.agecalc.cmpB.v1';

// DOM Elements — Topbar & Tabs
const tabButtons = [...document.querySelectorAll('.tab-btn')];
const panelAge = document.getElementById('panel-age');
const panelCompare = document.getElementById('panel-compare');
const btnCopy = document.getElementById('btn-copy');
const btnTheme = document.getElementById('btn-theme');

// DOM Elements — Age Tab
const dobInput = document.getElementById('dob-input');
const asOfInput = document.getElementById('asof-input');
const birthTimeField = document.getElementById('birthtime-field');
const birthTimeInput = document.getElementById('birthtime-input');
const btnToday = document.getElementById('btn-today');
const btnToggleTime = document.getElementById('btn-toggle-time');
const ageError = document.getElementById('age-error');

const heroDobHeading = document.getElementById('hero-dob-heading');
const bornWeekdayBadge = document.getElementById('born-weekday-badge');
const birthdayTodayBadge = document.getElementById('birthday-today-badge');
const leapBabyBadge = document.getElementById('leap-baby-badge');
const heroSummary = document.getElementById('hero-summary');
const heroYears = document.getElementById('hero-years');
const heroMonthsDays = document.getElementById('hero-months-days');
const meterPrevLabel = document.getElementById('meter-prev-label');
const meterCenterLabel = document.getElementById('meter-center-label');
const meterNextLabel = document.getElementById('meter-next-label');
const yearProgress = document.getElementById('year-progress');
const yearProgressFill = document.getElementById('year-progress-fill');
const heroMeta = document.getElementById('hero-meta');
const heroLiveStatus = document.getElementById('hero-live-status');
const heroLiveDot = document.getElementById('hero-live-dot');
const sampleDobPill = document.getElementById('sample-dob-pill');
const ageHeroCard = panelAge.querySelector('.hero-card');

const statDays = document.getElementById('stat-days');
const statDaysSub = document.getElementById('stat-days-sub');
const statHours = document.getElementById('stat-hours');
const statHoursSub = document.getElementById('stat-hours-sub');
const statNextDays = document.getElementById('stat-next-days');
const statNextUnit = document.getElementById('stat-next-unit');
const statNextSub = document.getElementById('stat-next-sub');

const milestonesList = document.getElementById('milestones-list');
const milestonesStat = document.getElementById('milestones-stat');
const upcomingList = document.getElementById('upcoming-list');

// DOM Elements — Fun Statistics
const statHeartbeats = document.getElementById('stat-heartbeats');
const statHeartbeatsSub = document.getElementById('stat-heartbeats-sub');
const statBreaths = document.getElementById('stat-breaths');
const statBreathsSub = document.getElementById('stat-breaths-sub');
const statLifespanPct = document.getElementById('stat-lifespan-pct');
const lifespanProgress = document.getElementById('lifespan-progress');
const lifespanProgressFill = document.getElementById('lifespan-progress-fill');
const statLifespanSub = document.getElementById('stat-lifespan-sub');
const statGenName = document.getElementById('stat-gen-name');
const statGenRange = document.getElementById('stat-gen-range');
const planetsList = document.getElementById('planets-list');

// DOM Elements — Compare Tab
const cmpAInput = document.getElementById('cmp-a-input');
const cmpBInput = document.getElementById('cmp-b-input');
const btnSwapCompare = document.getElementById('btn-swap-compare');
const compareError = document.getElementById('compare-error');
const compareResultHeading = document.getElementById('compare-result-heading');
const compareOlderBadge = document.getElementById('compare-older-badge');
const compareSummary = document.getElementById('compare-summary');
const compareHeroNum = document.getElementById('compare-hero-num');
const compareHeroSub = document.getElementById('compare-hero-sub');
const compareDoubleMeta = document.getElementById('compare-double-meta');
const compareTimeline = document.getElementById('compare-timeline');
const compareTimelineTrack = document.getElementById('compare-timeline-track');
const compareTimelineSpan = document.getElementById('compare-timeline-span');
const compareTimelineLegend = document.getElementById('compare-timeline-legend');
const cmpStatDays = document.getElementById('cmp-stat-days');
const cmpStatDaysSub = document.getElementById('cmp-stat-days-sub');
const cmpStatA = document.getElementById('cmp-stat-a');
const cmpStatASub = document.getElementById('cmp-stat-a-sub');
const cmpStatB = document.getElementById('cmp-stat-b');
const cmpStatBSub = document.getElementById('cmp-stat-b-sub');

// Shared UI & Share Dialog
const footerYear = document.getElementById('footer-year');
const toastEl = document.getElementById('toast');
const liveAnnouncer = document.getElementById('live-announcer');

const btnOpenCard = document.getElementById('btn-open-card');
const shareDialog = document.getElementById('share-dialog');
const btnCloseCard = document.getElementById('btn-close-card');
const shareCanvas = document.getElementById('share-card-canvas');
const cardNameInput = document.getElementById('card-name-input');
const cardFormatGroup = document.getElementById('card-format-group');
const cardThemeGroup = document.getElementById('card-theme-group');
const btnCardCopy = document.getElementById('btn-card-copy');
const btnCardDownload = document.getElementById('btn-card-download');
const btnCardShare = document.getElementById('btn-card-share');

let activeTab = 'age';
let showBirthTime = false;
let lastAgeResult = null;
let lastCompareResult = null;
let liveTimer = null;
let toastTimer = null;
let cardFormat = 'square';
let cardTheme = 'light';
let cardDirty = false;
let isSampleDob = false;

/* ==========================================================================
   Toast & Clipboard
   ========================================================================== */
function showToast(message) {
  if (toastTimer) clearTimeout(toastTimer);
  toastEl.textContent = message;
  if (typeof toastEl.showPopover === 'function') {
    try {
      toastEl.hidePopover();
    } catch {
      // Not open yet
    }
    toastEl.showPopover();
  } else {
    toastEl.hidden = false;
  }
  toastTimer = setTimeout(() => {
    if (typeof toastEl.hidePopover === 'function') {
      try {
        toastEl.hidePopover();
      } catch {
        // Already hidden
      }
    } else {
      toastEl.hidden = true;
    }
  }, 2400);
}

async function copyText(text, toastMessage) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(toastMessage);
  } catch {
    showToast('Could not copy to clipboard');
  }
}

/* ==========================================================================
   Onyx Theme Toggle
   ========================================================================== */
function updateThemeButton() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  btnTheme.setAttribute('aria-label', `Switch to ${next} theme`);
  btnTheme.setAttribute('title', `Switch to ${next} theme`);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem('onyx.theme.v1', next);
  } catch {
    // Ignore storage restriction
  }
  document.documentElement.setAttribute('data-theme', next);
  document.documentElement.style.colorScheme = next;
  if (typeof window.__onyxTheme === 'function') {
    window.__onyxTheme();
  }
  updateThemeButton();
}

/* ==========================================================================
   Onyx ISO Date & 24h Time Input Helpers
   Digits-only, auto-hyphens / auto-colon, whole-segment select on click.
   ========================================================================== */
function formatDateDigits(raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

function formatTimeDigits(raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

function sanitizeSegmentedDate(raw, caretPos) {
  // If user is editing an existing hyphenated date (e.g. 1998-1-09), preserve segments & caret
  if (raw.includes('-')) {
    const parts = raw.split('-').slice(0, 3);
    const maxLens = [4, 2, 2];
    let newCaret = caretPos;
    let cursor = 0;
    const cleanedParts = parts.map((part, idx) => {
      const digits = part.replace(/\D/g, '').slice(0, maxLens[idx]);
      const partStart = cursor;
      const partEnd = partStart + part.length;
      if (caretPos > partStart && caretPos <= partEnd) {
        const beforeCaret = part.slice(0, caretPos - partStart).replace(/\D/g, '');
        const clampedOffset = Math.min(beforeCaret.length, maxLens[idx]);
        newCaret = cleanedPartsLen(parts, maxLens, idx) + clampedOffset;
      }
      cursor = partEnd + 1;
      return digits;
    });
    const value = cleanedParts.join('-');
    // Recalculate caret safely within bounds
    return { value, caret: Math.min(Math.max(0, newCaret), value.length) };
  }
  const value = formatDateDigits(raw);
  return { value, caret: value.length };
}

function cleanedPartsLen(parts, maxLens, uptoIdx) {
  let len = 0;
  for (let i = 0; i < uptoIdx; i++) {
    len += parts[i].replace(/\D/g, '').slice(0, maxLens[i]).length + 1; // +1 for separator
  }
  return len;
}

function sanitizeSegmentedTime(raw, caretPos) {
  if (raw.includes(':')) {
    const parts = raw.split(':').slice(0, 2);
    const maxLens = [2, 2];
    let newCaret = caretPos;
    let cursor = 0;
    const cleanedParts = parts.map((part, idx) => {
      const digits = part.replace(/\D/g, '').slice(0, maxLens[idx]);
      const partStart = cursor;
      const partEnd = partStart + part.length;
      if (caretPos > partStart && caretPos <= partEnd) {
        const beforeCaret = part.slice(0, caretPos - partStart).replace(/\D/g, '');
        const clampedOffset = Math.min(beforeCaret.length, maxLens[idx]);
        newCaret = cleanedPartsLen(parts, maxLens, idx) + clampedOffset;
      }
      cursor = partEnd + 1;
      return digits;
    });
    const value = cleanedParts.join(':');
    return { value, caret: Math.min(Math.max(0, newCaret), value.length) };
  }
  const value = formatTimeDigits(raw);
  return { value, caret: value.length };
}

function wireIsoDateInput(input, onChange) {
  input.addEventListener('input', (e) => {
    const isInsert = !e.inputType || e.inputType.startsWith('insert');
    const pos = input.selectionStart ?? input.value.length;
    const { value, caret } = sanitizeSegmentedDate(input.value, pos);
    let nextValue = value;
    let selStart = caret;
    let selEnd = caret;

    if (isInsert) {
      const parts = nextValue.split('-');
      if (parts[0].length === 4 && caret === 4) {
        if (parts.length >= 2) {
          selStart = 5;
          selEnd = 5 + parts[1].length;
        } else {
          nextValue = `${parts[0]}-`;
          selStart = 5;
          selEnd = 5;
        }
      } else if (parts.length >= 2 && parts[0].length === 4 && parts[1].length === 2 && caret === 7) {
        if (parts.length >= 3) {
          selStart = 8;
          selEnd = 8 + parts[2].length;
        } else {
          nextValue = `${parts[0]}-${parts[1]}-`;
          selStart = 8;
          selEnd = 8;
        }
      }
    }

    if (input.value !== nextValue) {
      input.value = nextValue;
    }
    if (selStart !== pos || selEnd !== pos) {
      input.setSelectionRange(selStart, selEnd);
    }
    onChange();
  });

  input.addEventListener('blur', () => {
    const parts = input.value.split('-');
    if (parts.length === 3 && parts[0].length === 4 && parts[1].length >= 1 && parts[2].length >= 1) {
      const padded = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
      if (input.value !== padded) {
        input.value = padded;
        onChange();
      }
    }
  });

  input.addEventListener('click', () => {
    if (input.selectionStart !== input.selectionEnd) return;
    const parts = input.value.split('-');
    if (parts.length !== 3) return;
    const pos = input.selectionStart ?? 0;
    const p0End = parts[0].length;
    const p1Start = p0End + 1;
    const p1End = p1Start + parts[1].length;
    const p2Start = p1End + 1;
    if (pos <= p0End) {
      input.setSelectionRange(0, p0End);
    } else if (pos <= p1End) {
      input.setSelectionRange(p1Start, p1End);
    } else {
      input.setSelectionRange(p2Start, input.value.length);
    }
  });
}

function wireTimeInput(input, onChange) {
  input.addEventListener('input', (e) => {
    const isInsert = !e.inputType || e.inputType.startsWith('insert');
    const pos = input.selectionStart ?? input.value.length;
    const { value, caret } = sanitizeSegmentedTime(input.value, pos);
    let nextValue = value;
    let selStart = caret;
    let selEnd = caret;

    if (isInsert) {
      const parts = nextValue.split(':');
      if (parts[0].length === 2 && caret === 2) {
        if (parts.length >= 2) {
          selStart = 3;
          selEnd = 3 + parts[1].length;
        } else {
          nextValue = `${parts[0]}:`;
          selStart = 3;
          selEnd = 3;
        }
      }
    }

    if (input.value !== nextValue) {
      input.value = nextValue;
    }
    if (selStart !== pos || selEnd !== pos) {
      input.setSelectionRange(selStart, selEnd);
    }
    onChange();
  });

  input.addEventListener('blur', () => {
    const parts = input.value.split(':');
    if (parts.length === 2 && parts[0].length >= 1 && parts[1].length >= 1) {
      const padded = `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`;
      if (input.value !== padded) {
        input.value = padded;
        onChange();
      }
    }
  });

  input.addEventListener('click', () => {
    if (input.selectionStart !== input.selectionEnd) return;
    const parts = input.value.split(':');
    if (parts.length !== 2) return;
    const pos = input.selectionStart ?? 0;
    const p0End = parts[0].length;
    if (pos <= p0End) {
      input.setSelectionRange(0, p0End);
    } else {
      input.setSelectionRange(p0End + 1, input.value.length);
    }
  });
}

/* ==========================================================================
   Native Calendar Picker Proxy Wiring
   ========================================================================== */
function wireCalendarPickers() {
  document.querySelectorAll('.date-picker-btn').forEach((btn) => {
    const targetId = btn.dataset.for;
    const textInput = document.getElementById(targetId);
    const proxy = document.querySelector(`.native-date-proxy[data-for="${targetId}"]`);
    if (!textInput || !proxy) return;

    btn.addEventListener('click', () => {
      if (parseISODate(textInput.value)) {
        proxy.value = textInput.value;
      }
      if (typeof proxy.showPicker === 'function') {
        try {
          proxy.showPicker();
          return;
        } catch {
          // Fallback below
        }
      }
      proxy.focus();
      proxy.click();
    });

    proxy.addEventListener('change', () => {
      if (!proxy.value) return;
      textInput.value = proxy.value;
      if (targetId === 'dob-input') {
        isSampleDob = false;
        sampleDobPill.hidden = true;
      }
      if (targetId === 'dob-input' || targetId === 'asof-input') {
        renderAge({ announce: true });
      } else {
        renderCompare({ announce: true });
      }
    });
  });
}

/* ==========================================================================
   URL Sync
   ========================================================================== */
function syncUrl() {
  const params = new URLSearchParams();
  if (activeTab === 'compare') {
    params.set('tab', 'compare');
    if (parseISODate(cmpAInput.value)) params.set('a', cmpAInput.value);
    if (parseISODate(cmpBInput.value)) params.set('b', cmpBInput.value);
  } else {
    if (parseISODate(dobInput.value)) params.set('dob', dobInput.value);
    const todayIso = todayPlainDate().toString();
    if (parseISODate(asOfInput.value) && asOfInput.value !== todayIso) {
      params.set('asof', asOfInput.value);
    }
    if (showBirthTime && parseTime24(birthTimeInput.value)) {
      params.set('time', birthTimeInput.value);
    }
  }
  const query = params.toString();
  const nextUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname;
  window.history.replaceState(null, '', nextUrl);
}

/* ==========================================================================
   Age Tab Rendering
   ========================================================================== */
function setAgeError(msg, invalidInput = null) {
  dobInput.removeAttribute('aria-invalid');
  asOfInput.removeAttribute('aria-invalid');
  birthTimeInput.removeAttribute('aria-invalid');
  if (msg) {
    ageError.textContent = msg;
    ageError.hidden = false;
    if (invalidInput) invalidInput.setAttribute('aria-invalid', 'true');
  } else {
    ageError.textContent = '';
    ageError.hidden = true;
  }
}

function formatDeltaPill(daysDelta, isAsOfToday) {
  if (daysDelta === 0) return { text: isAsOfToday ? 'Today' : 'On date', cls: 'is-today' };
  const abs = Math.abs(daysDelta);
  const label = abs >= 365 ? `${(abs / 365.2425).toFixed(1)}y` : `${abs.toLocaleString()}d`;
  if (daysDelta < 0) return { text: `${label} ago`, cls: 'is-passed' };
  return { text: `In ${label}`, cls: 'is-upcoming' };
}

function renderAge({ announce = false } = {}) {
  const dob = parseISODate(dobInput.value);
  const asOf = parseISODate(asOfInput.value);

  if (!dob) {
    if (dobInput.value.length === 10) {
      setAgeError('Enter a valid date of birth as YYYY-MM-DD (for example, 1998-09-09).', dobInput);
    }
    return;
  }

  if (!asOf) {
    if (asOfInput.value.length === 10) {
      setAgeError('Enter a valid as-of date as YYYY-MM-DD.', asOfInput);
    }
    return;
  }

  let birthTime = null;
  if (showBirthTime && birthTimeInput.value.trim()) {
    birthTime = parseTime24(birthTimeInput.value);
    if (!birthTime) {
      if (birthTimeInput.value.length === 5) {
        setAgeError('Enter a valid 24-hour birth time as HH:MM (00:00 to 23:59).', birthTimeInput);
      }
      return;
    }
  }

  const today = todayPlainDate();
  const isAsOfToday = asOf.equals(today);
  const nowZdt = isAsOfToday ? Temporal.Now.zonedDateTimeISO() : null;

  const result = calculateAge(dob, asOf, { birthTime, isAsOfToday, nowZdt });
  if (result.error) {
    setAgeError(result.error, dobInput);
    return;
  }

  setAgeError(null);
  lastAgeResult = result;

  try {
    localStorage.setItem(STORAGE_DOB, result.dobISO);
  } catch {
    // Ignore
  }

  // Hero card
  heroDobHeading.textContent = formatWordedDate(dob, { includeWeekday: false });
  bornWeekdayBadge.textContent = `Born ${result.bornWeekday}`;
  birthdayTodayBadge.hidden = !result.isBirthdayToday;
  leapBabyBadge.hidden = !result.isLeapDayBaby;

  const asOfLabel = isAsOfToday ? 'today' : formatWordedDate(asOf);
  heroSummary.textContent = `${result.ageLongText} old as of ${asOfLabel}`;

  heroYears.textContent = result.years.toLocaleString();
  const mLabel = result.months === 1 ? 'month' : 'months';
  const dLabel = result.days === 1 ? 'day' : 'days';
  const yLabel = result.years === 1 ? 'year' : 'years';
  heroMonthsDays.textContent = `${yLabel} · ${result.months} ${mLabel}, ${result.days} ${dLabel}`;

  // Progress meter (focused on Year Progress so Next Birthday card isn't duplicated)
  meterPrevLabel.textContent = `Last birthday · ${result.prevBirthday.toString()}`;
  meterNextLabel.textContent = `Next birthday · ${result.nextBirthdayISO}`;
  if (result.isBirthdayToday) {
    meterCenterLabel.textContent = result.isLeapDayBaby && !Temporal.PlainDate.from({ year: asOf.year, month: 2, day: 1 }).inLeapYear
      ? `Turns ${result.turningAge} today (observed on 28 Feb)`
      : `Turns ${result.turningAge} today`;
  } else {
    meterCenterLabel.textContent = `${Math.round(result.yearProgressPct)}% through age ${result.years}`;
  }

  const pct = Math.round(result.yearProgressPct);
  yearProgress.setAttribute('aria-valuenow', String(pct));
  yearProgressFill.style.width = `${result.yearProgressPct.toFixed(1)}%`;

  heroMeta.textContent = `${result.leapDaysLived} leap ${result.leapDaysLived === 1 ? 'day' : 'days'} lived · Day ${result.dayOfYear} of ${result.daysInBirthYear}`;
  heroLiveDot.hidden = !isAsOfToday;
  heroLiveStatus.textContent = isAsOfToday
    ? `Live · ${nowZdt.toPlainTime().toString({ smallestUnit: 'second' })}`
    : `Snapshot · ${result.asOfISO}`;

  // Score cards
  statDays.textContent = result.totalDays.toLocaleString();
  statDaysSub.textContent = `${result.totalWeeks.toLocaleString()} weeks, ${result.remWeekDays} ${result.remWeekDays === 1 ? 'day' : 'days'} · ${result.totalMonths.toLocaleString()} months`;

  statHours.textContent = result.totalHours.toLocaleString();
  statHoursSub.textContent = `${result.totalMinutes.toLocaleString()} min · ${result.totalSeconds.toLocaleString()} sec`;

  if (result.isBirthdayToday) {
    statNextDays.textContent = 'Today';
    statNextUnit.textContent = '';
    statNextSub.textContent = `Turns ${result.turningAge} on ${formatWordedDate(asOf, { shortMonth: true })}`;
  } else {
    statNextDays.textContent = result.daysUntilNext.toLocaleString();
    statNextUnit.textContent = result.daysUntilNext === 1 ? 'day' : 'days';
    if (isAsOfToday && nowZdt) {
      const remClock = formatCountdownClock(result.nextBirthday, nowZdt);
      statNextSub.textContent = `${remClock} · Turns ${result.turningAge} (${formatWordedDate(result.nextBirthday, { shortMonth: true, includeWeekday: false })})`;
    } else {
      statNextSub.textContent = `Turns ${result.turningAge} on ${formatWordedDate(result.nextBirthday, { shortMonth: true })}`;
    }
  }

  // Today chip active state
  btnToday.classList.toggle('is-active', isAsOfToday);

  // Milestones & Upcoming birthdays
  renderMilestones(result, isAsOfToday);
  renderUpcomingBirthdays(result);
  renderFunStats(result);

  document.title = `${result.years}y ${result.months}m ${result.days}d | Age Calculator`;
  syncUrl();
  updateLiveTimer(isAsOfToday);

  if (announce) {
    liveAnnouncer.textContent = `Age calculated: ${result.ageLongText}.`;
  }
}

function formatCountdownClock(nextBirthdayDate, nowZdt) {
  const targetZdt = nextBirthdayDate.toZonedDateTime({
    timeZone: nowZdt.timeZoneId,
    plainTime: Temporal.PlainTime.from({ hour: 0, minute: 0 }),
  });
  const diffNs = targetZdt.epochNanoseconds - nowZdt.epochNanoseconds;
  const totalSec = diffNs > 0n ? Number(diffNs / 1_000_000_000n) : 0;
  const remSec = totalSec % 86400;
  const hh = String(Math.floor(remSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((remSec % 3600) / 60)).padStart(2, '0');
  const ss = String(remSec % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function previewSnapshotDate(isoDate, label) {
  asOfInput.value = isoDate;
  renderAge({ announce: true });
  if (ageHeroCard) {
    ageHeroCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  showToast(`Previewing ${isoDate} (${label}) · Tap Today to reset`);
}

function renderMilestones(result, isAsOfToday) {
  milestonesList.innerHTML = '';
  const passedCount = result.milestones.filter((m) => m.passed || m.isToday).length;
  milestonesStat.textContent = `${passedCount} of ${result.milestones.length} reached`;

  let nextMarked = false;
  const frag = document.createDocumentFragment();
  for (const m of result.milestones) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'list-row-btn';
    if (m.passed) btn.classList.add('is-passed');
    if (!m.passed && !m.isToday && !nextMarked) {
      btn.classList.add('is-next');
      nextMarked = true;
    }
    if (m.isoDate === result.asOfISO) btn.classList.add('is-active');

    const pill = formatDeltaPill(m.daysDelta, isAsOfToday);
    btn.innerHTML = `
      <span class="row-primary">${m.label}</span>
      <span class="row-date">${m.isoDate}</span>
      <span class="row-tag ${pill.cls}">${pill.text}</span>
    `;
    btn.title = `Preview age on ${m.isoDate} (${m.weekday})`;
    btn.addEventListener('click', () => {
      previewSnapshotDate(m.isoDate, m.label);
    });
    li.appendChild(btn);
    frag.appendChild(li);
  }
  milestonesList.appendChild(frag);
}

function renderUpcomingBirthdays(result) {
  upcomingList.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (const b of result.upcomingBirthdays) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'list-row-btn';
    if (b.isoDate === result.asOfISO) btn.classList.add('is-active');

    const suffix = b.isLeapObserved ? ' (obs.)' : b.isTrueLeapDay ? ' (leap)' : '';
    btn.innerHTML = `
      <span class="row-primary">Age ${b.age}${suffix}</span>
      <span class="row-date">${b.isoDate}</span>
      <span class="row-weekday">${b.weekday}</span>
    `;
    btn.title = `Preview age on ${b.isoDate} (${b.weekday})`;
    btn.addEventListener('click', () => {
      previewSnapshotDate(b.isoDate, `Age ${b.age}`);
    });
    li.appendChild(btn);
    frag.appendChild(li);
  }
  upcomingList.appendChild(frag);
}

const PLANET_GLYPHS = {
  Mercury: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="4.5" fill="var(--series-other)"/></svg>',
  Venus: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="var(--series-2)"/></svg>',
  Mars: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5" fill="var(--series-6)"/></svg>',
  Jupiter: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="var(--series-2)" opacity="0.85"/><line x1="2.2" y1="6.8" x2="13.8" y2="6.8" stroke="var(--surface)" stroke-width="1.2"/><line x1="2.5" y1="9.6" x2="13.5" y2="9.6" stroke="var(--surface)" stroke-width="1.1"/></svg>',
  Saturn: '<svg width="18" height="16" viewBox="0 0 18 16" aria-hidden="true"><ellipse cx="9" cy="8.5" rx="8" ry="2.6" fill="none" stroke="var(--series-2)" stroke-width="1.35" transform="rotate(-18 9 8.5)"/><circle cx="9" cy="8.5" r="4.2" fill="var(--series-2)"/></svg>',
  Uranus: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.2" fill="var(--series-5)"/></svg>',
  Neptune: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.2" fill="var(--series-1)"/></svg>',
};

function formatCompactBig(n) {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  return n.toLocaleString();
}

function renderFunStats(result) {
  statHeartbeats.textContent = formatCompactBig(result.heartbeats);
  statHeartbeatsSub.innerHTML = `<span class="mobile-hide">${result.heartbeats.toLocaleString()} beats · </span>avg ${result.heartbeatAvgBpm.toFixed(1)} bpm`;

  statBreaths.textContent = formatCompactBig(result.breaths);
  statBreathsSub.innerHTML = `<span class="mobile-hide">${result.breaths.toLocaleString()} breaths · </span>avg ${result.breathAvgPerMin.toFixed(1)}/min`;

  const clampedPct = Math.min(100, Math.max(0, result.lifespanPct));
  statLifespanPct.textContent = `${result.lifespanPct.toFixed(1)}%`;
  lifespanProgress.setAttribute('aria-valuenow', String(Math.round(clampedPct)));
  lifespanProgressFill.style.width = `${clampedPct.toFixed(1)}%`;
  const yearsRemaining = Math.max(0, WORLD_LIFE_EXPECTANCY_YEARS - result.exactYears);
  statLifespanSub.textContent = result.lifespanPct >= 100
    ? `Passed the ${WORLD_LIFE_EXPECTANCY_YEARS}y world average (${result.exactYears.toFixed(1)} years)`
    : `${yearsRemaining.toFixed(1)} years remaining to ${WORLD_LIFE_EXPECTANCY_YEARS}y world avg`;

  statGenName.textContent = result.generationInfo.name;
  statGenRange.textContent = result.generationInfo.range;

  planetsList.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (const p of result.planets) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'list-row-btn planet-row-btn';
    if (p.nextBirthdayISO === result.asOfISO) btn.classList.add('is-active');

    const ageStr = p.age >= 10 ? p.age.toFixed(1) : p.age.toFixed(2);
    const glyph = PLANET_GLYPHS[p.name] || '';
    btn.innerHTML = `
      <span class="planet-name-group">
        <span class="planet-glyph">${glyph}</span>
        <span class="row-primary">${p.name}</span>
        <span class="planet-orbit">${p.orbitLabel}</span>
      </span>
      <span class="row-date">${p.nextBirthdayISO}</span>
      <span class="planet-age">${ageStr} yr</span>
    `;
    btn.title = `Next ${p.name} birthday (#${p.nextOrbitNumber}): ${p.nextBirthdayISO} (${p.nextBirthdayWeekday}). Click to preview.`;
    btn.addEventListener('click', () => {
      previewSnapshotDate(p.nextBirthdayISO, `${p.name} birthday #${p.nextOrbitNumber}`);
    });
    li.appendChild(btn);
    frag.appendChild(li);
  }
  planetsList.appendChild(frag);
}

function updateLiveTimer(shouldTick) {
  if (liveTimer) {
    clearInterval(liveTimer);
    liveTimer = null;
  }
  if (!shouldTick || activeTab !== 'age') return;
  liveTimer = setInterval(() => {
    if (document.hidden || activeTab !== 'age' || !lastAgeResult) return;
    const dob = parseISODate(dobInput.value);
    const asOf = parseISODate(asOfInput.value);
    if (!dob || !asOf || !asOf.equals(todayPlainDate())) {
      clearInterval(liveTimer);
      liveTimer = null;
      return;
    }
    const birthTime = showBirthTime ? parseTime24(birthTimeInput.value) : null;
    const nowZdt = Temporal.Now.zonedDateTimeISO();
    const startTime = birthTime || Temporal.PlainTime.from({ hour: 0, minute: 0 });
    const startZdt = dob.toZonedDateTime({
      timeZone: nowZdt.timeZoneId,
      plainTime: startTime,
    });
    const diffNs = nowZdt.epochNanoseconds - startZdt.epochNanoseconds;
    const sec = diffNs > 0n ? Number(diffNs / 1_000_000_000n) : 0;
    const min = Math.floor(sec / 60);
    const hrs = Math.floor(sec / 3600);
    statHours.textContent = hrs.toLocaleString();
    statHoursSub.textContent = `${min.toLocaleString()} min · ${sec.toLocaleString()} sec`;
    heroLiveStatus.textContent = `Live · ${nowZdt.toPlainTime().toString({ smallestUnit: 'second' })}`;
    const hb = integrateAgeBracketedCount(sec, HEARTBEAT_BRACKETS);
    const br = integrateAgeBracketedCount(sec, BREATH_BRACKETS);
    statHeartbeats.textContent = formatCompactBig(hb.total);
    statHeartbeatsSub.innerHTML = `<span class="mobile-hide">${hb.total.toLocaleString()} beats · </span>avg ${hb.weightedAvgPerMin.toFixed(1)} bpm`;
    statBreaths.textContent = formatCompactBig(br.total);
    statBreathsSub.innerHTML = `<span class="mobile-hide">${br.total.toLocaleString()} breaths · </span>avg ${br.weightedAvgPerMin.toFixed(1)}/min`;
    if (!lastAgeResult.isBirthdayToday) {
      const remClock = formatCountdownClock(lastAgeResult.nextBirthday, nowZdt);
      statNextSub.textContent = `${remClock} · Turns ${lastAgeResult.turningAge} (${formatWordedDate(lastAgeResult.nextBirthday, { shortMonth: true, includeWeekday: false })})`;
    }
  }, 1000);
}

/* ==========================================================================
   Compare Tab Rendering
   ========================================================================== */
function setCompareError(msg, invalidInput = null) {
  cmpAInput.removeAttribute('aria-invalid');
  cmpBInput.removeAttribute('aria-invalid');
  if (msg) {
    compareError.textContent = msg;
    compareError.hidden = false;
    if (invalidInput) invalidInput.setAttribute('aria-invalid', 'true');
  } else {
    compareError.textContent = '';
    compareError.hidden = true;
  }
}

function renderCompare({ announce = false } = {}) {
  const dobA = parseISODate(cmpAInput.value);
  const dobB = parseISODate(cmpBInput.value);

  if (!dobA) {
    if (cmpAInput.value.length === 10) {
      setCompareError('Enter a valid date for Person A as YYYY-MM-DD.', cmpAInput);
    }
    return;
  }
  if (!dobB) {
    if (cmpBInput.value.length === 10) {
      setCompareError('Enter a valid date for Person B as YYYY-MM-DD.', cmpBInput);
    }
    return;
  }

  setCompareError(null);
  const today = todayPlainDate();
  const cmp = compareAges(dobA, dobB, today);
  lastCompareResult = { ...cmp, dobA, dobB };

  try {
    localStorage.setItem(STORAGE_CMP_A, dobA.toString());
    localStorage.setItem(STORAGE_CMP_B, dobB.toString());
  } catch {
    // Ignore
  }

  compareResultHeading.textContent = cmp.sameDay ? 'Same day' : cmp.gapLongText;
  compareOlderBadge.textContent = cmp.sameDay ? 'Exact same age' : `${cmp.olderLabel} is older`;

  if (cmp.sameDay) {
    compareSummary.textContent = `Both dates fall on ${formatWordedDate(dobA)} with zero days between them.`;
    compareHeroNum.textContent = '0';
    compareHeroSub.textContent = 'days apart';
    compareDoubleMeta.textContent = 'Both people are the exact same age on every date.';
  } else {
    compareSummary.textContent = `${cmp.olderLabel} (${cmp.older.toString()}) is ${cmp.gapLongText} older than ${cmp.youngerLabel} (${cmp.younger.toString()}).`;
    compareHeroNum.textContent = cmp.years.toLocaleString();
    const yWord = cmp.years === 1 ? 'year' : 'years';
    const mWord = cmp.months === 1 ? 'month' : 'months';
    const dWord = cmp.days === 1 ? 'day' : 'days';
    compareHeroSub.textContent = `${yWord} · ${cmp.months} ${mWord}, ${cmp.days} ${dWord} apart`;

    const verb = cmp.doubleAgePassed ? 'was' : 'will be';
    compareDoubleMeta.textContent = `2× age milestone: ${cmp.olderLabel} ${verb} twice ${cmp.youngerLabel}’s age on ${formatWordedDate(cmp.doubleAgeDate)} (${cmp.doubleAgeISO}).`;
  }

  renderCompareTimeline(cmp, today);

  cmpStatDays.textContent = cmp.totalDaysApart.toLocaleString();
  cmpStatDaysSub.textContent = `${cmp.totalWeeksApart.toLocaleString()} weeks, ${cmp.remWeekDaysApart} ${cmp.remWeekDaysApart === 1 ? 'day' : 'days'}`;

  if (cmp.ageA) {
    cmpStatA.textContent = cmp.ageA.years.toLocaleString();
    cmpStatASub.textContent = `${formatDurationLong(cmp.ageA)} · Born ${WEEKDAYS[dobA.dayOfWeek]}`;
  } else {
    cmpStatA.textContent = 'Future';
    cmpStatASub.textContent = `Date ${dobA.toString()} is after today`;
  }

  if (cmp.ageB) {
    cmpStatB.textContent = cmp.ageB.years.toLocaleString();
    cmpStatBSub.textContent = `${formatDurationLong(cmp.ageB)} · Born ${WEEKDAYS[dobB.dayOfWeek]}`;
  } else {
    cmpStatB.textContent = 'Future';
    cmpStatBSub.textContent = `Date ${dobB.toString()} is after today`;
  }

  if (activeTab === 'compare') {
    document.title = `Compare: ${cmp.gapLongText} | Age Calculator`;
    syncUrl();
  }

  if (announce) {
    liveAnnouncer.textContent = `Age difference: ${cmp.gapLongText}.`;
  }
}

function renderCompareTimeline(cmp, today) {
  if (cmp.sameDay || !cmp.doubleAgeDate) {
    compareTimeline.hidden = true;
    return;
  }
  compareTimeline.hidden = false;

  const points = [
    { label: cmp.olderLabel, date: cmp.older, kind: 'birth' },
    { label: cmp.youngerLabel, date: cmp.younger, kind: 'birth' },
    { label: '2× age', date: cmp.doubleAgeDate, kind: 'double' },
    { label: 'Today', date: today, kind: 'today' },
  ].sort((a, b) => Temporal.PlainDate.compare(a.date, b.date));

  const minDate = points[0].date;
  const maxDate = points[points.length - 1].date;
  const totalSpan = Math.max(1, minDate.until(maxDate, { largestUnit: 'day' }).days);
  const pctOf = (d) => (minDate.until(d, { largestUnit: 'day' }).days / totalSpan) * 100;

  const olderPct = pctOf(cmp.older);
  const youngerPct = pctOf(cmp.younger);
  compareTimelineSpan.style.left = `${olderPct.toFixed(2)}%`;
  compareTimelineSpan.style.width = `${Math.max(1.5, youngerPct - olderPct).toFixed(2)}%`;

  // Clear old dots
  compareTimelineTrack.querySelectorAll('.cmp-timeline-dot').forEach((n) => n.remove());
  for (const pt of points) {
    const dot = document.createElement('span');
    dot.className = `cmp-timeline-dot${pt.kind === 'today' ? ' is-today' : pt.kind === 'double' ? ' is-double' : ''}`;
    dot.style.left = `${pctOf(pt.date).toFixed(2)}%`;
    dot.title = `${pt.label}: ${pt.date.toString()}`;
    compareTimelineTrack.appendChild(dot);
  }

  compareTimelineLegend.innerHTML = points
    .map((pt) => {
      const swatchCls = pt.kind === 'today' ? ' is-today' : pt.kind === 'double' ? ' is-double' : '';
      return `<span class="cmp-legend-item"><span class="cmp-legend-swatch${swatchCls}" aria-hidden="true"></span><span>${pt.label} · ${pt.date.toString()}</span></span>`;
    })
    .join('');
}

/* ==========================================================================
   Tabs
   ========================================================================== */
function switchTab(nextTab) {
  activeTab = nextTab === 'compare' ? 'compare' : 'age';
  for (const btn of tabButtons) {
    const isSelected = btn.dataset.tab === activeTab;
    btn.classList.toggle('is-active', isSelected);
    btn.setAttribute('aria-selected', String(isSelected));
    btn.tabIndex = isSelected ? 0 : -1;
  }
  panelAge.hidden = activeTab !== 'age';
  panelCompare.hidden = activeTab !== 'compare';

  if (activeTab === 'age') {
    renderAge();
  } else {
    updateLiveTimer(false);
    renderCompare();
  }
}

/* ==========================================================================
   Share Photo Card Dialog
   ========================================================================== */
function updateShareCardPreview() {
  if (!lastAgeResult) return;
  renderShareCard(shareCanvas, {
    result: lastAgeResult,
    name: cardNameInput.value,
    format: cardFormat,
    theme: cardTheme,
  });
}

function getCardFilename() {
  const slugName = cardNameInput.value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const base = slugName ? `age-card-${slugName}-${lastAgeResult.dobISO}` : `age-card-${lastAgeResult.dobISO}`;
  return `${base}.png`;
}

function setCardThemeSelection(nextTheme) {
  cardTheme = nextTheme === 'light' ? 'light' : 'dark';
  for (const btn of cardThemeGroup.querySelectorAll('.chip-btn')) {
    const active = btn.dataset.cardTheme === cardTheme;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  }
}

function openShareDialog() {
  if (!lastAgeResult) return;
  cardDirty = false;
  const pageTheme = document.documentElement.getAttribute('data-theme') || 'light';
  setCardThemeSelection(pageTheme);
  updateShareCardPreview();
  if (typeof shareDialog.showModal === 'function') {
    shareDialog.showModal();
  } else {
    shareDialog.setAttribute('open', '');
  }
  cardNameInput.focus();
}

function closeShareDialog() {
  if (typeof shareDialog.close === 'function') {
    shareDialog.close();
  } else {
    shareDialog.removeAttribute('open');
  }
}

async function downloadCardPng() {
  if (!lastAgeResult) return;
  const blob = await canvasToBlob(shareCanvas);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = getCardFilename();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Photo card downloaded');
}

async function copyCardImage() {
  if (!lastAgeResult) return;
  if (!navigator.clipboard || typeof window.ClipboardItem === 'undefined') {
    showToast('Clipboard image copy is not supported in this browser');
    return;
  }
  try {
    const blob = await canvasToBlob(shareCanvas);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    showToast('Photo card copied to clipboard');
  } catch {
    showToast('Could not copy image to clipboard');
  }
}

async function shareCardNative() {
  if (!lastAgeResult) return;
  try {
    const blob = await canvasToBlob(shareCanvas);
    const file = new File([blob], getCardFilename(), { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: 'Age Calculator',
        text: `Born ${lastAgeResult.dobISO} — ${lastAgeResult.ageLongText} old (${lastAgeResult.totalDays.toLocaleString()} days).`,
        files: [file],
      });
      return;
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }
  await downloadCardPng();
}

/* ==========================================================================
   Init
   ========================================================================== */
async function init() {
  await ensureTemporal();

  const today = todayPlainDate();
  const todayIso = today.toString();
  footerYear.textContent = String(today.year);
  updateThemeButton();

  // Read URL params or saved defaults
  const params = new URLSearchParams(window.location.search);
  const urlTab = params.get('tab');
  const urlDob = params.get('dob');
  const urlAsOf = params.get('asof');
  const urlTime = params.get('time');
  const urlA = params.get('a');
  const urlB = params.get('b');

  let savedDob = null;
  let savedA = null;
  let savedB = null;
  try {
    savedDob = localStorage.getItem(STORAGE_DOB);
    savedA = localStorage.getItem(STORAGE_CMP_A);
    savedB = localStorage.getItem(STORAGE_CMP_B);
  } catch {
    // Ignore
  }

  const hasSavedOrUrlDob = Boolean(parseISODate(urlDob) || parseISODate(savedDob));
  isSampleDob = !hasSavedOrUrlDob;
  sampleDobPill.hidden = !isSampleDob;

  dobInput.value = parseISODate(urlDob) ? urlDob : parseISODate(savedDob) ? savedDob : '1998-09-09';
  asOfInput.value = parseISODate(urlAsOf) ? urlAsOf : todayIso;

  if (parseTime24(urlTime)) {
    showBirthTime = true;
    birthTimeField.hidden = false;
    birthTimeInput.value = urlTime;
    btnToggleTime.classList.add('is-active');
    btnToggleTime.setAttribute('aria-pressed', 'true');
  }

  cmpAInput.value = parseISODate(urlA) ? urlA : parseISODate(savedA) ? savedA : '1995-05-10';
  cmpBInput.value = parseISODate(urlB) ? urlB : parseISODate(savedB) ? savedB : '1999-11-22';

  // Wire inputs & native calendar picker buttons
  wireIsoDateInput(dobInput, () => {
    if (isSampleDob) {
      isSampleDob = false;
      sampleDobPill.hidden = true;
    }
    renderAge();
  });
  wireIsoDateInput(asOfInput, () => renderAge());
  wireTimeInput(birthTimeInput, () => renderAge());
  wireIsoDateInput(cmpAInput, () => renderCompare());
  wireIsoDateInput(cmpBInput, () => renderCompare());
  wireCalendarPickers();

  // Register lightweight PWA service worker
  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Ignore registration failure in restricted contexts
    });
  }

  btnToday.addEventListener('click', () => {
    asOfInput.value = todayPlainDate().toString();
    renderAge({ announce: true });
  });

  btnToggleTime.addEventListener('click', () => {
    showBirthTime = !showBirthTime;
    birthTimeField.hidden = !showBirthTime;
    btnToggleTime.classList.toggle('is-active', showBirthTime);
    btnToggleTime.setAttribute('aria-pressed', String(showBirthTime));
    if (showBirthTime && !birthTimeInput.value) {
      birthTimeInput.value = '09:00';
    }
    if (showBirthTime) {
      birthTimeInput.focus();
    }
    renderAge();
  });

  btnSwapCompare.addEventListener('click', () => {
    const tmp = cmpAInput.value;
    cmpAInput.value = cmpBInput.value;
    cmpBInput.value = tmp;
    renderCompare({ announce: true });
  });

  // Tab switching + arrow key support
  for (const btn of tabButtons) {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const idx = tabButtons.indexOf(btn);
        const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + tabButtons.length) % tabButtons.length;
        tabButtons[nextIdx].focus();
        switchTab(tabButtons[nextIdx].dataset.tab);
      }
    });
  }

  // Copy result
  btnCopy.addEventListener('click', () => {
    if (activeTab === 'compare' && lastCompareResult) {
      const text = lastCompareResult.sameDay
        ? `Both dates fall on ${lastCompareResult.older.toString()} (0 days apart).`
        : `Age gap between ${lastCompareResult.dobA.toString()} and ${lastCompareResult.dobB.toString()}: ${lastCompareResult.gapLongText} (${lastCompareResult.totalDaysApart.toLocaleString()} days).`;
      copyText(text, 'Copied age comparison');
    } else if (lastAgeResult) {
      const text = `Born ${lastAgeResult.dobISO} (${lastAgeResult.bornWeekday}): ${lastAgeResult.ageLongText} old (${lastAgeResult.totalDays.toLocaleString()} days) as of ${lastAgeResult.asOfISO}.`;
      copyText(text, 'Copied age result');
    }
  });

  btnTheme.addEventListener('click', toggleTheme);

  // Share Card Dialog wiring
  btnOpenCard.addEventListener('click', openShareDialog);
  btnCloseCard.addEventListener('click', closeShareDialog);
  shareDialog.addEventListener('click', (e) => {
    // Onyx rule 6.1: close on backdrop click only while nothing has been changed
    if (e.target === shareDialog && !cardDirty) {
      closeShareDialog();
    }
  });
  cardNameInput.addEventListener('input', () => {
    cardDirty = cardNameInput.value.trim().length > 0;
    updateShareCardPreview();
  });
  cardFormatGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip-btn');
    if (!btn) return;
    cardFormat = btn.dataset.format;
    for (const b of cardFormatGroup.querySelectorAll('.chip-btn')) {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    }
    updateShareCardPreview();
  });
  cardThemeGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip-btn');
    if (!btn) return;
    setCardThemeSelection(btn.dataset.cardTheme);
    updateShareCardPreview();
  });
  btnCardDownload.addEventListener('click', downloadCardPng);
  btnCardCopy.addEventListener('click', copyCardImage);
  btnCardShare.addEventListener('click', shareCardNative);

  // Initial render
  renderAge();
  renderCompare();
  if (urlTab === 'compare') {
    switchTab('compare');
  }
}

init();
