import type { StaticTableFeature } from "@adapttable/vue";
import {
  COLUMN_SELECT,
  extendFeature,
  FILL_HANDLE_CONTROL,
  slotRender,
} from "@adapttable/vue/adapter";
import {
  cellNavigation as bindingCellNavigation,
  type CellNavigationOptions,
  columnSelectionCheckbox as bindingColumnSelectionCheckbox,
} from "@adapttable/vue/features";
import { h } from "vue";

import { BvnColumnSelect } from "./navigation/BvnColumnSelect";
import { BvnFillHandle } from "./navigation/BvnFillHandle";

export function cellNavigation<TRow = unknown>(
  options: CellNavigationOptions<TRow> = {}
): StaticTableFeature {
  return extendFeature(bindingCellNavigation(options), [
    slotRender(FILL_HANDLE_CONTROL, (props) => h(BvnFillHandle, props)),
  ]);
}
export function columnSelectionCheckbox(): StaticTableFeature {
  return extendFeature(bindingColumnSelectionCheckbox(), [
    slotRender(COLUMN_SELECT, (props) => h(BvnColumnSelect, props)),
  ]);
}
export type { CellEdit, GridCell } from "@adapttable/vue";
export type { CellRange } from "@adapttable/vue/adapter";
export type { CellNavigationOptions } from "@adapttable/vue/features";
