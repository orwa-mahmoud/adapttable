/**
 * The list with an item taken out when it is there, or added at the end when
 * it is not.
 *
 * @param items - The list, left as it is.
 * @param item - The item to switch.
 * @returns The next list.
 *
 * @public
 */
export function toggledItem<T>(items: readonly T[], item: T): T[] {
  return items.includes(item)
    ? items.filter((held) => held !== item)
    : [...items, item];
}
