/**
 * A name stripped of what never distinguishes two choices: surrounding space
 * and letter case. Columns, filters, options and operators are all matched on
 * it, so a caller's spelling of a published name finds that name.
 */
export function fold(value: string): string {
  return value.trim().toLocaleLowerCase();
}
