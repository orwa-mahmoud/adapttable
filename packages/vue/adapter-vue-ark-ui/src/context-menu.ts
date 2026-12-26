import {
  type ContextMenuSlots,
  createKitContextMenu,
} from "@adapttable/vue/adapter";
import { MenuSeparator } from "@ark-ui/vue";
import { h } from "vue";

import { ArkContextSurface } from "./actions/ContextSurface";
import { arkMenuItem } from "./controls/menu";

function controls(
  names: () => Readonly<Record<string, string | undefined>>,
  dir: () => "ltr" | "rtl"
): ContextMenuSlots {
  return {
    Surface: (props) => h(ArkContextSurface, { ...props, dir: dir() }),
    Item: ({ item, onSelect }) =>
      arkMenuItem(
        {
          value: item.key,
          class: names().contextMenuItem,
          "data-adapttable-part": "context-menu-item",
          disabled: item.disabled === true,
          "data-danger": item.danger ? "" : undefined,
          onSelect,
        },
        () => item.label
      ),
    Separator: () =>
      h(MenuSeparator, {
        "data-adapttable-part": "context-menu-separator",
        class: [
          "adapttable-ark-ui-menu-separator",
          names().contextMenuSeparator,
        ],
      }),
  };
}

/** Right-click actions, drawn with this kit's menu. @public */
export const contextMenu = /* @__PURE__ */ createKitContextMenu(controls);
export type { ContextMenuItem, ContextMenuTarget } from "@adapttable/vue";
export type { ContextMenuOptions } from "@adapttable/vue/features";
