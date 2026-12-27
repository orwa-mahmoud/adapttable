/**
 * A table drawn inside another table's row repeats its cells, addresses and
 * column keys, so a search by any of them stops at the table it is for.
 */

/** A table's root element. */
export const TABLE_ROOT = '[data-adapttable-part="root"]';

/**
 * The elements of one table, without those of a table nested in it.
 *
 * @param scope - The table, an element inside it or one around it.
 * @param selector - What to find under `scope`.
 * @returns The table's own matches, in document order.
 *
 * @internal
 */
export function ownElements<T extends Element = HTMLElement>(
  scope: Element | null | undefined,
  selector: string
): readonly T[] {
  if (!scope) return [];
  const found = [...scope.querySelectorAll<T>(selector)];
  const table =
    scope.closest(TABLE_ROOT) ?? found[0]?.closest(TABLE_ROOT) ?? null;
  return found.filter((element) => element.closest(TABLE_ROOT) === table);
}
