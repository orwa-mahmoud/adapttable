import type { Attrs } from "../attrs";
import type { TableRowModel } from "../layout/tableModels";
import type { RowSelection } from "../selection/selection";
import { withRowFields } from "./liveRowState";

/** Which element a row is drawn as, and the attribute that marks it selected. */
export type RowElement = "row" | "card";

/** The attributes that say a row is selected, for each element. */
function selectedAttrs(
  element: RowElement,
  selected: boolean
): Readonly<Record<string, unknown>> {
  return element === "row"
    ? { "aria-selected": selected }
    : { "data-selected": selected ? "" : undefined };
}

/**
 * The row with its selected state read when its attributes are read.
 *
 * The body model is built without reading the selection, so a selection
 * change leaves it, and every row model in it, as they were. The row that is
 * drawn reads its own state here, and only that row follows the change.
 * Every other property, the lazily built cells among them, stays as the row
 * defines it.
 */
export function withLiveSelection<TRow>(
  row: TableRowModel<TRow>,
  selection: () => RowSelection | undefined,
  element: RowElement
): TableRowModel<TRow> {
  if (row.summary) return row;
  const base: Attrs = row.attrs;
  const attrs = (): Attrs => {
    const current = selection();
    return current
      ? { ...base, ...selectedAttrs(element, current.isSelected(row.key)) }
      : base;
  };
  return withRowFields(row, {}, { attrs });
}
