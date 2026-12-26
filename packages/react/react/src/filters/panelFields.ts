import { resolveFilterMode } from "@adapttable/core";
import { showSimpleFilterFields } from "@adapttable/core/binding";

/**
 * Whether the Filters panel draws the per-field form. Header filters own the
 * fields while the table draws header cells to hold them; as cards the panel
 * shows the fields, and `fields: true` shows them in both.
 *
 * @param props - The table's filter options.
 * @param cards - Whether the rows are drawn as cards.
 * @returns `true` when the fields belong in the panel.
 */
export function panelDrawsFields(
  props: {
    readonly filtersMode?: "popover" | "drawer" | "header";
    readonly headerFilters?: boolean;
    readonly filterFields?: boolean;
  },
  cards: boolean
): boolean {
  const headersOwn =
    resolveFilterMode(props.filtersMode, props.headerFilters) === "header";
  return showSimpleFilterFields(headersOwn && !cards, props.filterFields);
}
