/**
 * Which of a column's values its filter may list as choices.
 *
 * A column can leave a cell empty although the row holds a value. The filter
 * reads the row, so its choices would name what the table does not show. A
 * value is a choice once the cell of one row that holds it shows something.
 */
import { type HidingColumn, showsNothing } from "../columns/columnValue";
import type { FilterDef } from "./filterDefs";

/** Where a definition keeps the column its values are shown in. */
const SHOWN_IN = Symbol.for("adapttable.shownIn");

interface ShownFilterDef<TRow> extends FilterDef<TRow> {
  readonly [SHOWN_IN]?: HidingColumn<TRow>;
}

/**
 * The definition with the column its values are shown in. One that reads its
 * own value, or belongs to a column without an accessor, stays as it is.
 *
 * @param def - The definition, as the host declared it.
 * @param column - The column it filters.
 * @param declared - Whether the host gave the filter a `getValue`.
 */
export function shownIn<TRow>(
  def: FilterDef<TRow>,
  column: HidingColumn<TRow>,
  declared: boolean
): FilterDef<TRow> {
  if (declared || !column.accessor) return def;
  const shown: ShownFilterDef<TRow> = { ...def, [SHOWN_IN]: column };
  return shown;
}

/**
 * Whether a row makes its value a choice, asked while the choices are
 * collected. A value already listed is not asked about again, so the
 * accessor runs once for most values.
 *
 * @param def - The definition.
 * @returns The question, or `undefined` when every value is a choice.
 */
export function choiceTest<TRow>(
  def: FilterDef<TRow>
): ((row: TRow) => boolean) | undefined {
  const column = (def as ShownFilterDef<TRow>)[SHOWN_IN];
  return column && ((row) => !showsNothing(column, row));
}
