/**
 * What only a table with a live column layout measures and places: the pinned
 * columns' insets, the rails beside them, and columns sized to their content.
 *
 * `useColumnLayout` hands this over with the layout. A table without a layout
 * feature pins and resizes nothing, and never loads it.
 */
import { autoSizeColumns } from "@adapttable/core";
import {
  columnPinInsets,
  desktopChromeMetrics,
  observeRailWidths,
  pinnedCellStyle,
} from "@adapttable/core/binding";

import type { ColumnMeasures } from "./layoutMeasures";

export const COLUMN_MEASURES: ColumnMeasures = {
  pinInsets: columnPinInsets,
  pinnedStyle: pinnedCellStyle,
  observeRails: observeRailWidths,
  railMetrics: desktopChromeMetrics,
  autoSize: autoSizeColumns,
};
