/** Where antd's table finds the code that nests its columns under groups. */
import {
  featureStateKey,
  type HeaderGroupCell,
  type TableLabels,
} from "@adapttable/react/adapter";
import type { TableColumnsType } from "antd";

/**
 * Fold leaf columns under the group rows above them.
 *
 * @param rows - The group rows, outermost first.
 * @param leaves - The columns, in order.
 * @param labels - The table's labels.
 * @param onToggle - Collapses or expands a group, when groups collapse.
 * @returns antd's column tree.
 */
export type NestColumnGroups = <TRow>(
  rows: HeaderGroupCell[][],
  leaves: TableColumnsType<TRow>,
  labels: Required<TableLabels>,
  onToggle: ((id: string) => void) | undefined
) => TableColumnsType<TRow>;

/** Published by antd's column-group features. */
export const ANTD_COLUMN_GROUPS =
  /* @__PURE__ */ featureStateKey<NestColumnGroups>("antd-column-groups");
