import {
  type ContextMenuSlots,
  createKitContextMenu,
} from "@adapttable/vue/adapter";
import { ContextMenuItem, ContextMenuSeparator } from "reka-ui";
import { h } from "vue";

import { RekaContextSurface } from "./actions/ContextSurface";

function controls(
  names: () => Readonly<Record<string, string | undefined>>,
  dir: () => "ltr" | "rtl"
): ContextMenuSlots {
  return {
    Surface: (props) => h(RekaContextSurface, { ...props, dir: dir() }),
    Item: ({ item, onSelect }) =>
      h(
        ContextMenuItem,
        {
          class: ["at-reka-menu-item", names().contextMenuItem],
          "data-adapttable-part": "context-menu-item",
          disabled: item.disabled,
          "data-danger": item.danger ? "" : undefined,
          onSelect: (event: Event) => {
            event.preventDefault();
            onSelect();
          },
        },
        { default: () => item.label }
      ),
    Separator: () =>
      h(ContextMenuSeparator, {
        "data-adapttable-part": "context-menu-separator",
        class: ["at-reka-menu-separator", names().contextMenuSeparator],
      }),
  };
}

/** Right-click actions, drawn with this kit's menu. @public */
export const contextMenu = /* @__PURE__ */ createKitContextMenu(controls);
export type { ContextMenuItem, ContextMenuTarget } from "@adapttable/vue";
export type { ContextMenuOptions } from "@adapttable/vue/features";
