/**
 * The keys features hand what a table draws for them under, beside the state
 * in `FEATURE_IMPLEMENTATIONS`. The table imports only these keys, so the code
 * stays with the features that bring it.
 */
import { featureStateKey } from "@adapttable/core/binding";

import type { EDITING_VIEW_CODE } from "../editing/editingView";
import type { tableExport } from "../export/tableExport";
import type { groupHeaders } from "../grouping/groupHeaders";

/** The group header slots' props, from `grouping()` and `groupingPanel()`. */
export const GROUP_HEADERS =
  featureStateKey<typeof groupHeaders>("group-headers");

/** Runs the export over the table, from the export features. */
export const TABLE_EXPORT = featureStateKey<typeof tableExport>("table-export");

/** The editable cells, row controls and batch bar, from the editing features. */
export const EDITING_VIEW =
  featureStateKey<typeof EDITING_VIEW_CODE>("editing-view");
