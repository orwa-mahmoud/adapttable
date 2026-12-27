import {
  ACTION_LABELS,
  BASE_LABELS,
  COLUMN_MENU_LABELS,
  EDITING_LABELS,
  EXPORT_LABELS,
  FILTER_LABELS,
  FIND_LABELS,
  GRID_LABELS,
  GROUPING_LABELS,
  PIVOT_LABELS,
  ROW_LABELS,
  SAVED_VIEW_LABELS,
  VIEW_CONTROL_LABELS,
  VIEW_MODE_LABELS,
  VIRTUALIZE_LABELS,
} from "@adapttable/core/binding";

import type { TableLocaleLabels } from "../halves";

/**
 * English (`en`): every string but the assistant's. The type names every
 * key, so a label group core adds fails to compile until it is listed.
 */
export const enTable: TableLocaleLabels = {
  ...BASE_LABELS,
  ...FILTER_LABELS,
  ...SAVED_VIEW_LABELS,
  ...EXPORT_LABELS,
  ...EDITING_LABELS,
  ...ROW_LABELS,
  ...GRID_LABELS,
  ...FIND_LABELS,
  ...PIVOT_LABELS,
  ...GROUPING_LABELS,
  ...COLUMN_MENU_LABELS,
  ...ACTION_LABELS,
  ...VIEW_CONTROL_LABELS,
  ...VIRTUALIZE_LABELS,
  ...VIEW_MODE_LABELS,
};
