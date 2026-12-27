import {
  type ContextMenuSlots,
  createKitContextMenu,
} from "@adapttable/vue/adapter";
import { QItem, QItemSection, QSeparator } from "quasar";
import { h } from "vue";

import { QuasarContextSurface } from "./actions/QuasarContextSurface";

function controls(
  names: () => Readonly<Record<string, string | undefined>>,
  dir: () => "ltr" | "rtl"
): ContextMenuSlots {
  return {
    Surface: (control) => h(QuasarContextSurface, { control, dir: dir() }),
    Item: ({ item, onSelect }) =>
      h(
        QItem,
        {
          clickable: true,
          disable: item.disabled,
          tabindex: -1,
          role: "menuitem",
          "aria-disabled": item.disabled,
          class: [
            names().contextMenuItem,
            item.danger ? "text-negative" : undefined,
          ],
          "data-adapttable-part": "context-menu-item",
          "data-danger": item.danger ? "" : undefined,
          onClick: onSelect,
        },
        () => h(QItemSection, {}, () => item.label)
      ),
    Separator: () =>
      h(QSeparator, {
        "data-adapttable-part": "context-menu-separator",
        class: names().contextMenuSeparator,
      }),
  };
}

/** Right-click actions, drawn with this kit's menu. @public */
export const contextMenu = /* @__PURE__ */ createKitContextMenu(controls);
export type { ContextMenuItem, ContextMenuTarget } from "@adapttable/vue";
export type { ContextMenuOptions } from "@adapttable/vue/features";
