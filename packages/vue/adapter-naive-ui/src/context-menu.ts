import {
  type ContextMenuSlots,
  createKitContextMenu,
} from "@adapttable/vue/adapter";
import { NDivider } from "naive-ui";
import { h } from "vue";

import { NaiveContextMenuSurface } from "./actions/NaiveContextMenuSurface";
import { naiveButton } from "./controls/button";
function contextSlots(
  names: () => Readonly<Record<string, string | undefined>>
): ContextMenuSlots {
  return {
    Surface: (props) => h(NaiveContextMenuSurface, props),
    Item: ({ item, onSelect }) =>
      naiveButton(
        {
          role: "menuitem",
          tabindex: -1,
          disabled: item.disabled,
          "aria-disabled": item.disabled,
          "data-danger": item.danger ? "" : undefined,
          "data-adapttable-part": "context-menu-item",
          class: names().contextMenuItem,
          onClick: onSelect,
        },
        item.label,
        item.danger ? { type: "error" } : {}
      ),
    Separator: () =>
      h(NDivider, {
        role: "separator",
        "data-adapttable-part": "context-menu-separator",
        class: names().contextMenuSeparator,
      }),
  };
}

/** Right-click actions, drawn with this kit's menu. @public */
export const contextMenu = /* @__PURE__ */ createKitContextMenu(contextSlots);
export type { ContextMenuOptions } from "@adapttable/vue/features";
