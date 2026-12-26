/**
 * A name stripped of what never distinguishes two choices: surrounding space
 * and letter case. Columns, filters, options and operators are all matched on
 * it, so a caller's spelling of a published name finds that name.
 *
 * The reader's language has no say in it: a Turkish browser lowercases `I` to
 * a dotless `ı`, and `CONTAINS` would name no operator. Every `i`, dotted or
 * not, folds to one letter, so a Turkish label is still found in any case.
 */
export function fold(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replaceAll(/ı|i\u0307/g, "i");
}
