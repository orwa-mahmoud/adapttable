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

import { VuetifyColumnSelect } from "./navigation/columnSelect";
import { VuetifyFillHandle } from "./navigation/fillHandle";

// Made once: a row is drawn again only when what draws it changes.
const FILL_HANDLE_DRAW = /* @__PURE__ */ slotRender(
  FILL_HANDLE_CONTROL,
  (props) => h(VuetifyFillHandle, props)
);

/** Grid state, shortcuts and host write requests remain in the Vue binding. */
export function cellNavigation<TRow = unknown>(
  options: CellNavigationOptions<TRow> = {}
): StaticTableFeature {
  return extendFeature(bindingCellNavigation(options), [FILL_HANDLE_DRAW]);
}

export function columnSelectionCheckbox(): StaticTableFeature {
  return extendFeature(bindingColumnSelectionCheckbox(), [
    slotRender(COLUMN_SELECT, (props) => h(VuetifyColumnSelect, props)),
  ]);
}

export type { CellEdit, GridCell } from "@adapttable/vue";
export type { CellRange } from "@adapttable/vue/adapter";
export type { CellNavigationOptions } from "@adapttable/vue/features";
