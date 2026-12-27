/** Where `selection()` and `bulkActions()` hand antd its selection column. */
import {
  featureStateKey,
  type SelectionState,
  type TableLabels,
} from "@adapttable/react/adapter";
import type { TableProps } from "antd";
import type { Key } from "react";

import type { GroupedDataRecord } from "./components/grouping";

/** The array antd proposed on the last checkbox click. */
export interface ProposedKeys {
  keys?: readonly Key[];
}

/** Builds antd's `rowSelection` from the headless selection state. */
export type BuildRowSelection = <TRow>(
  selection: SelectionState | null | undefined,
  proposed: ProposedKeys,
  getRowId: (row: TRow) => string,
  labels: Required<TableLabels>,
  fixedLeft: boolean,
  pinnedSummaryTop: readonly TRow[],
  pinnedSummaryBottom: readonly TRow[]
) => TableProps<GroupedDataRecord<TRow>>["rowSelection"];

/** The builder, published while a selection feature is composed. */
export const ANTD_ROW_SELECTION =
  /* @__PURE__ */ featureStateKey<BuildRowSelection>("antd-row-selection");
