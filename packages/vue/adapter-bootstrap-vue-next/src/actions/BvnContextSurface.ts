import {
  type ContextMenuSurfaceProps,
  scheduleTick,
  useContextMenuSession,
} from "@adapttable/vue/adapter";
import { BDropdown } from "bootstrap-vue-next";
import {
  defineComponent,
  h,
  onScopeDispose,
  useId,
  type VNodeChild,
} from "vue";

import {
  focusFirstItem,
  menuElement,
  menuKeys,
} from "../controls/menuKeyboard";
import { MENU_BOUNDARY } from "../overlays/menuBoundary";

interface HideRequest {
  readonly trigger?: string | null;
  preventDefault(): void;
}

/**
 * The dropdown's own toggle stands in for the pointer position: an empty,
 * inert button fixed where the pointer was, which the menu anchors to. So
 * BootstrapVue Next aligns, flips and shifts the menu and closes it on a
 * press outside, while the binding's open session decides whether it closes.
 */
export const BvnContextSurface = defineComponent(
  (
    props: ContextMenuSurfaceProps<VNodeChild> & {
      readonly dir?: "ltr" | "rtl";
    }
  ) => {
    const id = useId();
    const session = useContextMenuSession(props);
    const keys = menuKeys();
    onScopeDispose(keys.release);
    const owner = () => props.anchorRef.current?.ownerDocument ?? document;
    return () => {
      const ticket = session.draw();
      if (!ticket) return null;
      const { at, close } = ticket;
      // One key press can reach both the dropdown's own Escape handling and
      // the menu's keys; together they make one close request.
      let requested = false;
      const requestClose = () => {
        if (requested) return;
        requested = true;
        scheduleTick(() => {
          requested = false;
          close();
        });
      };
      const ownMenu = (): HTMLElement | null => {
        const menu = menuElement(owner(), id);
        if (!menu || !session.isLatest()) return null;
        menu.setAttribute("aria-label", props.label);
        menu.dataset.adapttablePart = "context-menu";
        if (props.dir) menu.setAttribute("dir", props.dir);
        keys.take(menu, () => {
          if (session.isLatest()) requestClose();
        });
        return menu;
      };
      return h(
        BDropdown,
        {
          id,
          // A new pointer position is a new menu, anchored afresh.
          key: `${at.x}:${at.y}`,
          modelValue: session.open.value,
          noCaret: true,
          noWrapper: true,
          lazy: true,
          unmountLazy: true,
          placement: props.dir === "rtl" ? "bottom-end" : "bottom-start",
          strategy: "fixed",
          boundary: MENU_BOUNDARY,
          teleportTo: props.container ?? owner().body,
          menuClass: props.className,
          toggleClass: "adapttable-bootstrap-vue-next-context-anchor",
          toggleAttrs: {
            "aria-hidden": "true",
            "aria-haspopup": undefined,
            "aria-expanded": undefined,
            "data-adapttable-part": "context-menu-anchor",
            tabindex: -1,
            inert: true,
            style: {
              position: "fixed",
              // Pointer coordinates count from the viewport's left edge.
              left: `${at.x}px`,
              top: `${at.y}px`,
              inlineSize: 0,
              blockSize: 0,
              padding: 0,
              border: 0,
              pointerEvents: "none",
            },
          },
          // The dropdown asks to close on a press outside or on an item; the
          // binding's session answers. A cached table's deactivation reaches
          // this scope a tick later, which retires the request instead.
          onHide: (event: HideRequest) => {
            if (event.trigger === "modelValue") return;
            event.preventDefault();
            // Once the list's keys are held, the table decides Escape where it
            // was pressed; the kit's own hiding on that key is not a request.
            if (
              keys.decidingEscape() ||
              (event.trigger === "esc" && keys.holding())
            )
              return;
            requestClose();
          },
          // The list may first exist at `shown`, so both moments prepare it
          // and take its keys, once.
          onShow: () =>
            scheduleTick(() => {
              ownMenu();
            }),
          onShown: () => {
            const menu = ownMenu();
            if (menu) focusFirstItem(menu);
          },
        },
        { default: () => props.children }
      );
    };
  },
  {
    name: "BvnContextSurface",
    props: [
      "at",
      "anchorRef",
      "label",
      "onClose",
      "container",
      "children",
      "className",
      "dir",
    ],
  }
);
