/**
 * Date helpers. Days are handled as YYYY-MM-DD strings in the user's IANA
 * timezone (the same convention the API uses), via Intl so we don't need a
 * date library.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export function deviceTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

/** Today's date (YYYY-MM-DD) in the given IANA timezone. */
export function todayIso(timezone: string): string {
  return isoInZone(new Date(), timezone);
}

/** The calendar date an instant falls on in the given timezone. */
export function isoInZone(instant: Date, timezone: string): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}

/** Pure calendar arithmetic on YYYY-MM-DD strings (no timezone involved). */
export function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d) + days * DAY_MS);
  return utc.toISOString().slice(0, 10);
}

export function daysBetweenIso(fromIso: string, toIso: string): number {
  const [y1, m1, d1] = fromIso.split('-').map(Number);
  const [y2, m2, d2] = toIso.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / DAY_MS);
}

/**
 * An instant to stamp a new entry with when the user is logging for `dateIso`.
 * Today: now. Another day: the same clock time on that day, so the entry lands
 * on the day the user picked.
 */
export function instantForDate(dateIso: string, timezone: string): Date {
  const now = new Date();
  const offsetDays = daysBetweenIso(todayIso(timezone), dateIso);
  return new Date(now.getTime() + offsetDays * DAY_MS);
}

/** "Today", "Yesterday", or e.g. "Mon, 3 Nov". */
export function formatDayLabel(dateIso: string, timezone: string): string {
  const diff = daysBetweenIso(todayIso(timezone), dateIso);
  if (diff === 0) return 'Today';
  if (diff === -1) return 'Yesterday';
  if (diff === 1) return 'Tomorrow';
  const [y, m, d] = dateIso.split('-').map(Number);
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatShortDate(instantIso: string, timezone: string): string {
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    timeZone: timezone,
  }).format(new Date(instantIso));
}

export function formatTime(instantIso: string, timezone: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timezone,
  }).format(new Date(instantIso));
}

/** 455 -> "7h 35m" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function zonedParts(instant: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour') % 24, min: get('minute') };
}

/** Minutes since midnight of `instant` on the wall clock in `timezone`. */
export function minutesOfDayInZone(instant: Date, timezone: string): number {
  const p = zonedParts(instant, timezone);
  return p.h * 60 + p.min;
}

/**
 * The instant at which the wall clock in `timezone` reads `dateIso` +
 * `minutesOfDay`. Corrects for the zone offset (twice, to settle DST edges).
 */
export function zonedTimeToInstant(dateIso: string, minutesOfDay: number, timezone: string): Date {
  const [y, m, d] = dateIso.split('-').map(Number);
  const target = Date.UTC(y, m - 1, d, 0, minutesOfDay);
  let guess = target;
  for (let i = 0; i < 2; i++) {
    const p = zonedParts(new Date(guess), timezone);
    const wall = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min);
    guess += target - wall;
  }
  return new Date(guess);
}

/** 1410 -> "11:30 PM" (locale-formatted wall time, no timezone involved). */
export function formatMinutesOfDay(minutes: number): string {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(
    new Date(Date.UTC(2000, 0, 1, 0, normalized)),
  );
}

/** Canonical id per the JS engine, so aliases like Asia/Calcutta and Asia/Kolkata compare equal. */
function canonicalZone(tz: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: tz }).resolvedOptions().timeZone;
  } catch {
    return tz;
  }
}

export function sameTimezone(a: string, b: string): boolean {
  return a === b || canonicalZone(a) === canonicalZone(b);
}

export function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
