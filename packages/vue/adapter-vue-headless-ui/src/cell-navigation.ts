import type { StaticTableFeature } from "@adapttable/vue";
import { extendFeature, fillHandleDraw } from "@adapttable/vue/adapter";
import {
  cellNavigation as bindingNavigation,
  type CellNavigationOptions,
} from "@adapttable/vue/features";
import { h } from "vue";

import { HeadlessPrimitive } from "./controls/primitive";

// Made once: a row is drawn again only when what draws it changes.
const FILL_HANDLE_DRAW = /* @__PURE__ */ fillHandleDraw(
  (attrs) => h(HeadlessPrimitive, { ...attrs, as: "span" }),
  "at-headless-fill-handle"
);

export function cellNavigation<TRow = unknown>(
  options: CellNavigationOptions<TRow> = {}
): StaticTableFeature {
  return extendFeature(bindingNavigation(options), [FILL_HANDLE_DRAW]);
}
export { columnSelectionCheckbox } from "./column-selection";
export type { CellEdit, GridCell, GridFocusState } from "@adapttable/vue";
export type { CellRange } from "@adapttable/vue/adapter";
export type { CellNavigationOptions } from "@adapttable/vue/features";
