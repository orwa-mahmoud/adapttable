/** Shortcut ids for retiring open menus when the suggestion list changes. @internal */
export function assistantExampleIds(
  items: ReadonlyArray<{ readonly id: string }>
): string {
  return items.map((item) => item.id).join("\0");
}
