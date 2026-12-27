/**
 * Numbers as people and spreadsheets write them, read for a number editor.
 */

/** Marks that only steer the direction of the text around them. */
const DIRECTION_MARKS = /[\u061c\u200e\u200f]/g;
/** Arabic and Persian digits. */
const LOCAL_DIGITS = /[\u0660-\u0669\u06f0-\u06f9]/g;
/** Digits in groups of three, one separator throughout, and a decimal part. */
const GROUPED =
  /^([+-]?\d{1,3}(?:([ \u00a0\u202f'\u2019\u066c,.])\d{3})(?:\2\d{3})*)(?:([.,\u066b])(\d+))?$/;
/** A decimal part after a comma. */
const DECIMAL = /^([+-]?\d+)[,\u066b](\d+)$/;

/**
 * Read a number written with separators or in Arabic digits, when it can be
 * read one way only: `1,234.5`, `1.234,5`, `12,5`, `١٢٫٥`. `1,234` is a
 * thousand to one reader and a fraction to another, so it is not read.
 *
 * @param text - The trimmed text.
 * @returns The number as a number input holds it, or `undefined`.
 */
export function plainNumberText(text: string): string | undefined {
  const plain = text
    .replace(DIRECTION_MARKS, "")
    .replace("\u2212", "-")
    .replace(LOCAL_DIGITS, (digit) => String(digit.charCodeAt(0) & 0xf));
  if (/^[+-]?\d+(?:\.\d+)?$/.test(plain)) return plain;
  const grouped = GROUPED.exec(plain);
  if (grouped) {
    const [, whole = "", separator = "", decimal, fraction] = grouped;
    if (decimal === separator) return undefined;
    const digits = whole.split(separator);
    const oneWay =
      fraction !== undefined || digits.length > 2 || !",.".includes(separator);
    if (oneWay)
      return digits.join("") + (fraction === undefined ? "" : `.${fraction}`);
  }
  const [, whole, fraction = ""] = DECIMAL.exec(plain) ?? [];
  if (whole === undefined) return undefined;
  // Three digits after one to three others may as well be a group.
  const thousands =
    plain.includes(",") &&
    fraction.length === 3 &&
    /^[+-]?[1-9]\d{0,2}$/.test(whole);
  return thousands ? undefined : `${whole}.${fraction}`;
}
