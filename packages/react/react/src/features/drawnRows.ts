/**
 * The rows a table draws, in the order it draws them.
 *
 * A cell's row number counts these. Groups reorder the source's rows and a
 * tree lists rows the source does not hold, so whatever turns a row number
 * back into a row reads this list.
 */

import type { TableSource } from "@adapttable/core";
import { renderedRowsOf } from "@adapttable/core/binding";
import { useMemo } from "react";

import type { DataTableShellResult } from "../useDataTableShell";

/** The table's source, holding the rows as drawn. The source itself when flat. */
export function useDrawnSource<TRow>(
  shell: Pick<DataTableShellResult<TRow>, "chrome" | "tableProps">
): TableSource<TRow> {
  const { source } = shell.chrome;
  const { grouping, tree } = shell.tableProps;
  return useMemo(() => {
    const rows = renderedRowsOf({ source, grouping, tree });
    return rows === source.rows ? source : { ...source, rows };
  }, [source, grouping, tree]);
}
