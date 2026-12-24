/** The place where header filters keep the header over a table without rows. */
import { rowSlotKey } from "@adapttable/core/binding";
import type { ReactNode } from "react";

import type { DataTableShellResult } from "../shell/shellContract";
import type { KitTable, KitTableProps } from "./tableComposition";

/** The body the table is about to draw, and what it was made from. */
export interface KeptHeaderProps<TRow> {
  readonly kit: KitTable;
  readonly view: DataTableShellResult<TRow>;
  readonly props: KitTableProps<TRow>;
  readonly headerOffset: number;
  /** The table, or the skeleton or the empty view in its place. */
  readonly body: ReactNode;
}

/** The host's skeleton, or the kit's in the shape of this table. */
export function skeletonOf<TRow>(
  kit: KitTable,
  { source, table, labels, chrome, tableProps }: DataTableShellResult<TRow>,
  props: KitTableProps<TRow>,
  inTable?: boolean
): ReactNode {
  return (
    props.slots?.skeleton ??
    kit.skeleton(
      props.skeletonRows ?? source.limit,
      table.columns.length,
      labels,
      {
        mobile: chrome.isMobile,
        actions: (tableProps.rowActions?.length ?? 0) > 0,
        inTable,
      }
    )
  );
}

/** How the fill draws, for any row type. */
export type KeptHeaderDraw = <TRow>(props: KeptHeaderProps<TRow>) => ReactNode;

/** Filled by `headerFilters()`; without it the body is drawn as it is. */
export const KEPT_HEADER = rowSlotKey<KeptHeaderDraw>("kept-header", {
  single: true,
});
