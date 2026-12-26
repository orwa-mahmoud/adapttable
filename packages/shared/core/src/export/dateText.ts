/**
 * A `Date` as the text a person reads — the one rule every path that writes a
 * date shares: CSV, print and PDF, the spreadsheet writer, find-in-table and
 * the screen-reader cell text.
 *
 * It is the rule `dateRange` filtering and cell editing already follow: a day
 * is read in the user's own time zone. A `Date` at local midnight is that
 * local day. A `Date` at UTC midnight that is not also a local midnight — a
 * day a host built with `Date.UTC` — is that UTC day. Anything with a clock
 * reads in local wall-clock time. `toISOString` alone would read every value
 * in UTC, which moves a local midnight to the previous day east of UTC and an
 * evening to the next day west of it.
 */

function isLocalMidnight(date: Date): boolean {
  return (
    date.getHours() === 0 &&
    date.getMinutes() === 0 &&
    date.getSeconds() === 0 &&
    date.getMilliseconds() === 0
  );
}

function isUtcMidnight(date: Date): boolean {
  return (
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMilliseconds() === 0
  );
}

/** A date with no clock is a day; anything else is a day-and-time. */
export function isDateOnly(date: Date): boolean {
  return isLocalMidnight(date) || isUtcMidnight(date);
}

/**
 * The date's wall clock — the calendar day and time a reader sees — as epoch
 * milliseconds read in UTC, so `toISOString` and day arithmetic on it give
 * that wall clock back unshifted.
 */
export function wallClockMs(date: Date): number {
  if (isUtcMidnight(date) && !isLocalMidnight(date)) return date.getTime();
  return localClockMs(date);
}

/** The local day and time, whatever the clock says, as {@link wallClockMs}. */
function localClockMs(date: Date): number {
  return Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds()
  );
}

/** The day a reader sees, as `YYYY-MM-DD`. */
export function dateDayText(date: Date): string {
  return new Date(wallClockMs(date)).toISOString().slice(0, 10);
}

/** A date in a cell: its day, and its time when it has a clock. */
export function dateCellText(date: Date): string {
  return isDateOnly(date) ? dateDayText(date) : dateTimeText(date);
}

/** The day and time a reader sees, as `YYYY-MM-DD HH:mm`. */
export function dateTimeText(date: Date): string {
  return new Date(wallClockMs(date))
    .toISOString()
    .slice(0, 16)
    .replace("T", " ");
}

/**
 * The local day and time in the `YYYY-MM-DDTHH:mm` shape of a date-and-time
 * input. A moment that is midnight in UTC is no day of its own here: the
 * reader edits its clock.
 */
export function localDateTimeInput(date: Date): string {
  return new Date(localClockMs(date)).toISOString().slice(0, 16);
}
