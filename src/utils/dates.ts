const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const MONTH_SHORT = [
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
] as const;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Build a YYYY-MM-DD string from the local calendar date.
 * Never use toISOString() here: it converts to UTC and can move the day.
 */
export function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Parse YYYY-MM-DD as a local calendar date at local midnight.
 * Returns null for bad formats and impossible dates such as 2026-02-30.
 */
export function parseLocalDate(value: string): Date | null {
  const match = DATE_PATTERN.exec(value);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

export function isValidLocalDate(value: string): boolean {
  return parseLocalDate(value) !== null;
}

export function todayLocalDate(now: Date = new Date()): string {
  return formatLocalDate(now);
}

/**
 * Read a stored YYYY-MM-DD date as words, for example '27 Dec 2026'.
 * Storage stays YYYY-MM-DD. An invalid value is returned unchanged.
 */
export function formatDisplayDate(value: string): string {
  const match = DATE_PATTERN.exec(value);
  if (!match) {
    return value;
  }

  const parsed = parseLocalDate(value);
  if (parsed === null) {
    return value;
  }

  const day = Number(match[3]);
  const month = MONTH_SHORT[parsed.getMonth()];
  return `${day} ${month} ${parsed.getFullYear()}`;
}
