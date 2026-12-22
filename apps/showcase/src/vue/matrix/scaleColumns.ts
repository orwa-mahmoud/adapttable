/**
 * The scale page's columns in Vue: the shared columns, padded to the width
 * the URL asks for, with the Person cell drawn as name over email.
 */
import type { ColumnDef } from "@adapttable/vue";
import { h } from "vue";

import { type BigPerson, scaleColumnSet } from "../../shared/scaleScenario";

/**
 * The columns for `cols` (zero keeps the shared set).
 *
 * @param cols - How many columns the page asks for.
 * @param edit - Whether Budget opens a number editor.
 * @returns The columns.
 */
export function scaleColumns(
  cols: number,
  edit = false
): ColumnDef<BigPerson>[] {
  return scaleColumnSet(cols, edit).map((column): ColumnDef<BigPerson> =>
    column.key === "name"
      ? {
          ...column,
          cell: ({ row }: { row: BigPerson }) =>
            h("div", [
              h("div", { style: { fontWeight: 600 } }, row.name),
              h(
                "div",
                { style: { fontSize: "12px", opacity: 0.7 } },
                row.email
              ),
            ]),
        }
      : { ...column }
  );
}
