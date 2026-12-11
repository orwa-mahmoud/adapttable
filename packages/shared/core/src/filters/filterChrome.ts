/**
 * How the table presents filters — one container, never stacked.
 *
 * @public
 */
export type FilterChromeMode = "popover" | "drawer" | "header";

/**
 * Resolve the single filter chrome. `headerFilters()` selects `"header"`.
 * Header mode wins when both internal inputs are present so a host cannot
 * mount the toolbar overlay and the header row at once.
 *
 * @public
 */
export function resolveFilterMode(
  mode?: FilterChromeMode,
  headerFilters?: boolean
): FilterChromeMode {
  if (headerFilters === true || mode === "header") return "header";
  if (mode === "drawer") return "drawer";
  return "popover";
}

/**
 * Whether the toolbar still shows Filters. Header mode hides that button
 * for the simple form (the icons own those fields) but keeps it when the
 * AND/OR tree is on — the tree has no column of its own.
 *
 * @public
 */
export function toolbarShowsFilters(
  mode: FilterChromeMode,
  hasForm: boolean,
  hasFilterTree: boolean
): boolean {
  if (!hasForm) return false;
  return mode !== "header" || hasFilterTree;
}

/**
 * Whether the per-field form mounts inside Filters. By default header icons own
 * those fields; `filterFields={true}` mounts them anyway (mobile cards have no
 * header icons) and `filterFields={false}` keeps only the AND/OR tree.
 *
 * @public
 */
export function showSimpleFilterFields(
  headerFiltersOn: boolean,
  filterFields?: boolean
): boolean {
  // An explicit filterFields choice wins: a host that asks for the fields
  // (for example because header funnels do not render on mobile cards)
  // gets them even while header filters are on.
  if (filterFields !== undefined) return filterFields;
  return !headerFiltersOn;
}
