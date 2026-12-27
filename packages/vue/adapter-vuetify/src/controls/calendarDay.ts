/**
 * A filter and a cell editor hold a calendar day as plain `YYYY-MM-DD` text,
 * which is what saved views and the URL carry. Vuetify's date field works
 * with dates, so the day crosses here, always as the reader's own calendar
 * day and never through UTC.
 */
const DAY_TEXT = /^(\d{4})-(\d{2})-(\d{2})$/;

/** The local calendar day the text names, or null when it names none. */
export function dayFromText(text: string): Date | null {
  const match = DAY_TEXT.exec(text);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const date = Number(match[3]);
  // `setFullYear` keeps a year below 100 as written; the constructor would
  // read it as 19xx.
  const day = new Date(2000, 0, 1);
  day.setFullYear(year, month, date);
  // A day that does not exist, such as 02-31, rolls into the next month.
  return day.getFullYear() === year &&
    day.getMonth() === month &&
    day.getDate() === date
    ? day
    : null;
}

/** The `YYYY-MM-DD` text of a date's local calendar day. */
export function textFromDay(day: Date): string {
  const year = String(day.getFullYear()).padStart(4, "0");
  const month = String(day.getMonth() + 1).padStart(2, "0");
  const date = String(day.getDate()).padStart(2, "0");
  return `${year}-${month}-${date}`;
}
