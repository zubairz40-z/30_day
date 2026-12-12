// All calendar logic uses plain "YYYY-MM-DD" strings in Asia/Dhaka time.
// Arithmetic is done in UTC on those strings, so device timezone never matters.

export const TIME_ZONE = 'Asia/Dhaka';

const ymdFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Today's date in Dhaka as YYYY-MM-DD. */
export function todayDhaka(now: Date = new Date()): string {
  const parts = ymdFormatter.formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Current Dhaka time as "HH:MM" (24h). */
export function timeDhaka(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
}

function toUTC(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUTC(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function isValidYmd(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return fromUTC(toUTC(s)) === s;
}

export function addDays(ymd: string, n: number): string {
  return fromUTC(toUTC(ymd) + n * 86_400_000);
}

/** Whole days from a to b (b - a). */
export function diffDays(a: string, b: string): number {
  return Math.round((toUTC(b) - toUTC(a)) / 86_400_000);
}

/** Programme day number (1-based) for a date. Can be < 1 or > 30. */
export function programmeDay(startDate: string, date: string): number {
  return diffDays(startDate, date) + 1;
}

/** Calendar date of a programme day. */
export function dateForDay(startDate: string, day: number): string {
  return addDays(startDate, day - 1);
}

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const WEEKDAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

export function weekdayIndex(ymd: string): number {
  return new Date(toUTC(ymd)).getUTCDay();
}

/** "Saturday, 12 December 2026" */
export function formatLong(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  return `${WEEKDAYS[weekdayIndex(ymd)]}, ${d} ${MONTHS[m - 1]} ${y}`;
}

/** "12 Dec" */
export function formatShort(ymd: string): string {
  const [, m, d] = ymd.split('-').map(Number);
  return `${d} ${MONTHS[m - 1].slice(0, 3)}`;
}

export function monthLabel(year: number, month0: number): string {
  return `${MONTHS[month0]} ${year}`;
}

/** Days of a month grid (Monday-first), with nulls for leading blanks. */
export function monthGrid(year: number, month0: number): (string | null)[] {
  const first = fromUTC(Date.UTC(year, month0, 1));
  const daysInMonth = new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();
  const lead = (weekdayIndex(first) + 6) % 7;
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(addDays(first, d - 1));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
