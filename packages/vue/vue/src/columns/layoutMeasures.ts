import type { autoSizeColumns } from "@adapttable/core";
import type {
  columnPinInsets,
  desktopChromeMetrics,
  observeRailWidths,
  pinnedCellStyle,
} from "@adapttable/core/binding";

/** Where a live column layout keeps what measures and places its columns. */
export const LAYOUT_MEASURES = Symbol("adapttable-layout-measures");

/** The measuring and placing a live column layout brings. */
export interface ColumnMeasures {
  /** Each pinned column's side and inset, cut to the scroll box. */
  readonly pinInsets: typeof columnPinInsets;
  /** The style of a cell that sticks to an edge. */
  readonly pinnedStyle: typeof pinnedCellStyle;
  /** Follows the rails' rendered widths. */
  readonly observeRails: typeof observeRailWidths;
  /** Where the rails stick, and what they reserve. */
  readonly railMetrics: typeof desktopChromeMetrics;
  /** Sizes columns to their content. */
  readonly autoSize: typeof autoSizeColumns;
}

/** A layout that carries its measures. */
export interface MeasuredLayout {
  readonly [LAYOUT_MEASURES]?: ColumnMeasures;
}
