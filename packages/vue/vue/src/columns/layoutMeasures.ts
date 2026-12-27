import type { autoSizeColumns } from "@adapttable/core";
import type { columnPinInsets } from "@adapttable/core/binding";

import type { useColumnPins } from "./columnPins";

/** Where a live column layout keeps what measures and places its columns. */
export const LAYOUT_MEASURES = Symbol("adapttable-layout-measures");

/** The measuring and placing a live column layout brings. */
export interface ColumnMeasures {
  /** Each pinned column's side and inset, cut to the scroll box. */
  readonly pinInsets: typeof columnPinInsets;
  /** Places what sticks: the pinned columns and the rails beside them. */
  readonly usePins: typeof useColumnPins;
  /** Sizes columns to their content. */
  readonly autoSize: typeof autoSizeColumns;
}

/** A layout that carries its measures. */
export interface MeasuredLayout {
  readonly [LAYOUT_MEASURES]?: ColumnMeasures;
}
