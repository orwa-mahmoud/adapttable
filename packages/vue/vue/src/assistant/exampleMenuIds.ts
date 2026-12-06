/**
 * One key for the current assistant suggestion ids. A kit keys its example
 * menu on it, so an open menu closes when the suggestions change.
 *
 * @param items - The suggestions the assistant offers now.
 * @returns The ids joined into a single key.
 *
 * @public
 */
export function assistantExampleIds(
  items: readonly { readonly id: string }[]
): string {
  return items.map((item) => item.id).join("\0");
}
