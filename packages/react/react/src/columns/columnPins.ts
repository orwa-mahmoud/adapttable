/**
 * What pins columns in the desktop table: where each pinned column and rail
 * sticks, and the rails' rendered widths they stand past. A column is pinned
 * through the column layout alone, so the features that own a layout bring
 * these and a plain table holds none of them.
 */

import {
  desktopEdgeBodyStyle,
  desktopEdgeHeadStyle,
  desktopHasPinned,
  desktopHeadCellStyle,
  desktopPinEdges,
  fittedPinOffset,
  observeRailWidths,
} from "@adapttable/core/binding";

/** The pin geometry a layout feature hands the desktop table. */
export const COLUMN_PINS = {
  edgeBodyStyle: desktopEdgeBodyStyle,
  edgeHeadStyle: desktopEdgeHeadStyle,
  edges: desktopPinEdges,
  fitted: fittedPinOffset,
  hasPinned: desktopHasPinned,
  headStyle: desktopHeadCellStyle,
  observeRails: observeRailWidths,
};

/** The pin geometry, as the table reads it. */
export type ColumnPins = typeof COLUMN_PINS;
