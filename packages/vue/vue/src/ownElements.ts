/** A table can hold another one in an open row, and their rows can share ids. */
const TABLE = '[data-adapttable-part="root"]';

/**
 * The elements a selector finds in a table, without those of a table inside
 * one of its rows.
 *
 * @param table - The table, or a part of it.
 * @param selector - What to look for.
 */
export function ownElements<T extends Element = Element>(
  table: Element | null | undefined,
  selector: string
): readonly T[] {
  const own = table?.closest(TABLE);
  return [...(table?.querySelectorAll<T>(selector) ?? [])].filter(
    (element) => element.closest(TABLE) === own
  );
}
