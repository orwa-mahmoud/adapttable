import {
  type ContextMenuSlots,
  createKitContextMenu,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { HeadlessContextSurface } from "./actions/ContextSurface";
import { headlessMenuItem } from "./controls/menu";
import { HeadlessPrimitive } from "./controls/primitive";

function controls(
  names: () => Readonly<Record<string, string | undefined>>,
  dir: () => "ltr" | "rtl"
): ContextMenuSlots {
  return {
    Surface: (props) => h(HeadlessContextSurface, { ...props, dir: dir() }),
    Item: ({ item, onSelect }) =>
      headlessMenuItem(
        {
          class: names().contextMenuItem,
          "data-adapttable-part": "context-menu-item",
          "data-danger": item.danger ? "" : undefined,
          onClick: () => onSelect(),
        },
        () => item.label,
        item.disabled
      ),
    Separator: () =>
      h(HeadlessPrimitive, {
        as: "div",
        role: "separator",
        "data-adapttable-part": "context-menu-separator",
        class: ["at-headless-menu-separator", names().contextMenuSeparator],
      }),
  };
}

/** Right-click actions, drawn with this kit's menu. @public */
export const contextMenu = /* @__PURE__ */ createKitContextMenu(controls);
export type { ContextMenuItem, ContextMenuTarget } from "@adapttable/vue";
export type { ContextMenuOptions } from "@adapttable/vue/features";
