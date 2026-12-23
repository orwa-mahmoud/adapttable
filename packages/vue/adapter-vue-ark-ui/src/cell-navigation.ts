import type { StaticTableFeature } from "@adapttable/vue";
import {
  extendFeature,
  FILL_HANDLE_CONTROL,
  FillHandleChrome,
  slotRender,
} from "@adapttable/vue/adapter";
import {
  cellNavigation as bindingNavigation,
  type CellNavigationOptions,
} from "@adapttable/vue/features";
import { ark } from "@ark-ui/vue/factory";
import { h } from "vue";

// Made once: a row is drawn again only when what draws it changes.
const FILL_HANDLE_DRAW = /* @__PURE__ */ slotRender(
  FILL_HANDLE_CONTROL,
  (props) =>
    FillHandleChrome({
      ...props,
      slots: {
        Handle: (control) =>
          h(
            "span",
            {
              "data-adapttable-part": "fill-handle-anchor",
              style: { position: "relative", display: "block", height: 0 },
            },
            [
              h(ark.span, {
                ...control.handleProps,
                title: control.label,
                "data-adapttable-part": "fill-handle",
                class: ["adapttable-ark-ui-fill-handle", control.className],
              }),
            ]
          ),
      },
    })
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
