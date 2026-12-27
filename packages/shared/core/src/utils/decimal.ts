/** Digits a double holds of any decimal number. */
const SIGNIFICANT_DIGITS = 15;

/** How many characters shorter a number gets when what it loses is noise. */
const NOISE_LENGTH = 3;

/**
 * A computed number without the noise binary arithmetic leaves past its
 * fifteenth digit: 0.1 + 0.2 is 0.3, not 0.30000000000000004. A number that
 * needs its digits, such as a third or 12345678.12345678, keeps them all: it
 * gets hardly shorter at fifteen.
 *
 * @param value - The result of an addition, a product or a quotient.
 * @returns The number a reader expects to see.
 */
export function decimal(value: number): number {
  if (Number.isInteger(value)) return value;
  const rounded = Number(value.toPrecision(SIGNIFICANT_DIGITS));
  return String(value).length - String(rounded).length >= NOISE_LENGTH
    ? rounded
    : value;
}
