/**
 * A filter and a cell editor hold a calendar day as plain `YYYY-MM-DD` text,
 * which is what saved views and the URL carry. A day still being typed is
 * not one yet.
 */
const DAY_TEXT = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Whether the text is a complete `YYYY-MM-DD` day that exists. */
export function isCalendarDay(text: string): boolean {
  const match = DAY_TEXT.exec(text);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const date = Number(match[3]);
  // `setFullYear` keeps a year below 100 as written; the constructor would
  // read it as 19xx.
  const day = new Date(2000, 0, 1);
  day.setFullYear(year, month, date);
  // A day that does not exist, such as 02-31, rolls into the next month.
  return (
    day.getFullYear() === year &&
    day.getMonth() === month &&
    day.getDate() === date
  );
}
