// Dates here are local calendar days as "YYYY-MM-DD", the format <input type="date"> uses.
// Never derive one from toISOString(): that is the UTC day, which is off by one for part of
// the day anywhere east or west of UTC.

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function toDateString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parse(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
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

export function formatLocalDate(date: string): string {
  return parse(date).toLocaleDateString();
}
