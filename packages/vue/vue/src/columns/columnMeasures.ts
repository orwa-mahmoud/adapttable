/**
 * What only a table with a live column layout measures and places: the pinned
 * columns' insets, the rails beside them, and columns sized to their content.
 *
 * `useColumnLayout` hands this over with the layout. A table without a layout
 * feature pins and resizes nothing, and never loads it.
 */
import { autoSizeColumns } from "@adapttable/core";
import { columnPinInsets } from "@adapttable/core/binding";

import { useColumnPins } from "./columnPins";
import type { ColumnMeasures } from "./layoutMeasures";

export const COLUMN_MEASURES: ColumnMeasures = {
  pinInsets: columnPinInsets,
  usePins: useColumnPins,
  autoSize: autoSizeColumns,
};
