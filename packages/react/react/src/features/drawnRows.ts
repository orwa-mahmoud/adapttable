/**
 * The rows a table draws, in the order it draws them.
 *
 * A cell's row number counts these. Groups reorder the source's rows and a
 * tree lists rows the source does not hold, so whatever turns a row number
 * back into a row reads this list. It is the whole list: a table that draws a
 * window of its rows numbers them all.
 */

import type { TableSource } from "@adapttable/core";
import { renderedRowsOf } from "@adapttable/core/binding";
import { useMemo } from "react";

import type { DataTableShellResult } from "../useDataTableShell";
import { useFeatureState } from "./featureState";
import {
  GROUPING_STATE,
  type GroupingState,
  TREE_STATE,
  type TreeState,
} from "./stateKeys";

/**
 * The groups and the tree with every entry they show. The finished table props
 * hold the entries of the window alone; the stages that group the rows and open
 * the branches publish them all.
 */
export function useEveryEntry<TRow>(
  tableProps: Pick<
    DataTableShellResult<TRow>["tableProps"],
    "grouping" | "tree"
  >
): typeof tableProps {
  const grouping = useFeatureState(GROUPING_STATE) as
    GroupingState<TRow> | undefined;
  const tree = useFeatureState(TREE_STATE) as TreeState<TRow> | undefined;
  return {
    grouping: tableProps.grouping && (grouping ?? tableProps.grouping),
    tree: tableProps.tree && (tree ?? tableProps.tree),
  };
}

/** The table's source, holding the rows as drawn. The source itself when flat. */
export function useDrawnSource<TRow>(
  shell: Pick<DataTableShellResult<TRow>, "chrome" | "tableProps">
): TableSource<TRow> {
  const { source } = shell.chrome;
  const { grouping, tree } = useEveryEntry(shell.tableProps);
  return useMemo(() => {
    const rows = renderedRowsOf({ source, grouping, tree });
    return rows === source.rows ? source : { ...source, rows };
  }, [source, grouping, tree]);
}
