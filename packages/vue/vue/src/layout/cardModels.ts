/** The phone cards' models, made from the desktop rows'. */
import { computed, type ComputedRef } from "vue";

import { keptAttrs } from "../attrs";
import { keptByRow } from "../rows/keptByRow";
import type { UseDataTableResult } from "../useDataTable";
import {
  type DesktopTableModel,
  lazily,
  lazyRow,
  type MobileCardsModel,
  type TableCellModel,
  type TableRowModel,
} from "./tableModels";

/** A card's cells: the desktop row's, addressed by column key. */
function cardCells<TRow>(
  row: TableRowModel<TRow>
): readonly TableCellModel<TRow>[] {
  return row.cells.map((cell) => ({
    ...cell,
    attrs: {
      "data-column-key": cell.key,
      "data-flash": cell.attrs["data-flash"],
    },
  }));
}
/**
 * A card's model, kept with the desktop row's it is made from: a card redraws
 * for its own row, as the row does.
 */
function keptCardModels<TRow>(
  table: UseDataTableResult<TRow>
): (row: TableRowModel<TRow>, index?: number) => TableRowModel<TRow> {
  return keptByRow((row, index) =>
    lazyRow(
      row.key,
      row.row,
      index,
      keptAttrs(() => ({
        ...table.cardAttrs(row.row, index, {}),
        role: "listitem",
      })),
      () => row.checkboxAttrs,
      lazily(() => cardCells(row))
    )
  );
}
export function useMobileCardsModel<TRow>(
  table: UseDataTableResult<TRow>,
  desktop: ComputedRef<DesktopTableModel<TRow>>
): ComputedRef<MobileCardsModel<TRow>> {
  const cardModel = keptCardModels(table);
  return computed(() => ({
    attrs: {
      ...table.tableAttrs(),
      role: "list",
      "aria-rowcount": undefined,
      "aria-colcount": undefined,
      "data-adapttable-part": "cards",
    },
    rows: desktop.value.rows.map((row, index) => cardModel(row, index)),
  }));
}
