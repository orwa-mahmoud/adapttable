import type { Attrs } from "@adapttable/vue";
import { MenuContent, MenuItem, MenuPositioner } from "@ark-ui/vue";
import { h, mergeProps, type VNodeChild } from "vue";

import { arkPortal } from "./portal";
import { arkTarget } from "./target";

/** Shared placement for every menu the kit opens under a trigger. */
export const MENU_POSITIONING = {
  placement: "bottom-end",
  gutter: 5,
  overflowPadding: 8,
} as const;

export { OVERLAY_PRESENCE as MENU_PRESENCE } from "./dialog";

/** The portalled positioner and content every Ark menu draws its items in. */
export function arkMenuContent(
  attrs: Attrs,
  items: () => VNodeChild,
  to?: HTMLElement | string
) {
  return arkPortal(
    () =>
      h(
        MenuPositioner,
        { class: "adapttable-ark-ui-menu-positioner" },
        {
          default: () =>
            h(
              MenuContent,
              mergeProps({ class: "adapttable-ark-ui-menu" }, attrs),
              {
                default: items,
              }
            ),
        }
      ),
    to
  );
}

/** One Ark menu item. Ark activates it by pointer, Enter and Space alike. */
export function arkMenuItem(
  attrs: Attrs & { readonly value: string; readonly disabled?: boolean },
  children: () => VNodeChild
) {
  return arkTarget(
    MenuItem,
    mergeProps({ class: "adapttable-ark-ui-menu-item" }, attrs),
    {
      default: children,
    }
  );
}
