// Dates here are local calendar days as "YYYY-MM-DD", the format <input type="date"> uses.
// Never derive one from toISOString(): that is the UTC day, which is off by one for part of
// the day anywhere east or west of UTC.

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0');
}

function toDateString(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// setFullYear, not new Date(y, m, d): the constructor maps years 0-99 to 1900-1999,
// and a date input passes through years like 0020 while one is being typed.
function parse(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const result = new Date(0);
  result.setFullYear(year, month - 1, day);
  result.setHours(0, 0, 0, 0);
  return result;
}

// A real calendar day in "YYYY-MM-DD" form; rejects "2026-11", "abc" and "2026-02-30".
export function isValidLocalDate(date: string): boolean {
  return DATE_PATTERN.test(date) && toDateString(parse(date)) === date;
}

export function todayLocal(): string {
  return toDateString(new Date());
}

export function addDays(date: string, days: number): string {
  const result = parse(date);
  result.setDate(result.getDate() + days);
  return toDateString(result);
}

// The UTC instant of local midnight at the start of that day, for the API.
export function localMidnightIso(date: string): string {
  return parse(date).toISOString();
}

// One format everywhere, whatever the browser's language: "10 Dec 2026, 20:27" and
// "10 Dec 2026". A spelled-out month can't be read as the wrong day, and seconds are noise.
const DATE_TIME = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const DATE_ONLY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// An instant from the API (ISO 8601), in the user's time zone.
export function formatDateTime(iso: string): string {
  return DATE_TIME.format(new Date(iso));
}

export function formatDate(iso: string): string {
  return DATE_ONLY.format(new Date(iso));
}

// A local calendar day in "YYYY-MM-DD" form.
export function formatLocalDate(date: string): string {
  return DATE_ONLY.format(parse(date));
}

// English like the rest of the app, not the browser's language.
const RELATIVE = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' });

// "just now", "5 minutes ago", "3 hours ago", "yesterday"; a week or older shows the date.
export function formatTimeAgo(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const minutes = Math.round((now.getTime() - then.getTime()) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return RELATIVE.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return RELATIVE.format(-hours, 'hour');
  const days = Math.round(hours / 24);
  if (days < 7) return RELATIVE.format(-days, 'day');
  return DATE_ONLY.format(then);
}
