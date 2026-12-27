import {
  type ContextMenuSlots,
  createKitContextMenu,
} from "@adapttable/vue/adapter";
import { h } from "vue";
import { VDivider } from "vuetify/components/VDivider";
import { VListItem } from "vuetify/components/VList";

import { VuetifyContextSurface } from "./actions/VuetifyContextSurface";

function controls(
  names: () => Readonly<Record<string, string | undefined>>,
  dir: () => "ltr" | "rtl"
): ContextMenuSlots {
  return {
    Surface: (control) => h(VuetifyContextSurface, { control, dir: dir() }),
    Item: ({ item, onSelect }) =>
      h(
        VListItem,
        {
          link: true,
          disabled: item.disabled,
          role: "menuitem",
          "aria-disabled": item.disabled,
          class: [
            names().contextMenuItem,
            item.danger ? "text-error" : undefined,
          ],
          "data-adapttable-part": "context-menu-item",
          "data-danger": item.danger ? "" : undefined,
          onClick: onSelect,
        },
        () => item.label
      ),
    Separator: () =>
      h(VDivider, {
        "data-adapttable-part": "context-menu-separator",
        class: names().contextMenuSeparator,
      }),
  };
}

/** Right-click actions, drawn with this kit's menu. @public */
export const contextMenu = /* @__PURE__ */ createKitContextMenu(controls);
export type { ContextMenuItem, ContextMenuTarget } from "@adapttable/vue";
export type { ContextMenuOptions } from "@adapttable/vue/features";
