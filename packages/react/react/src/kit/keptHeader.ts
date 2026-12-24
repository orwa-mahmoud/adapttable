/** The place where header filters keep the header over a table without rows. */
import { rowSlotKey } from "@adapttable/core/binding";
import type { ReactNode } from "react";

import type { DataTableShellResult } from "../shell/shellContract";
import type {
  KitSkeletonShape,
  KitTable,
  KitTableProps,
} from "./tableComposition";

/** The body the table is about to draw, and the kit's parts to draw another. */
export interface KeptHeaderProps<TRow> {
  readonly kit: KitTable;
  readonly view: DataTableShellResult<TRow>;
  readonly props: KitTableProps<TRow>;
  /** The table, or the skeleton or the empty view in its place. */
  readonly body: ReactNode;
  /** The kit's table or cards for another view and other props. */
  readonly draw: (
    view: DataTableShellResult<TRow>,
    props: KitTableProps<TRow>
  ) => ReactNode;
  /** The table's placeholder, in a shape of its own. */
  readonly skeleton: (shape?: Partial<KitSkeletonShape>) => ReactNode;
}

/** How the fill draws, for any row type. */
export type KeptHeaderDraw = <TRow>(props: KeptHeaderProps<TRow>) => ReactNode;

/** Filled by `headerFilters()`; without it the body is drawn as it is. */
export const KEPT_HEADER = rowSlotKey<KeptHeaderDraw>("kept-header", {
  single: true,
});
