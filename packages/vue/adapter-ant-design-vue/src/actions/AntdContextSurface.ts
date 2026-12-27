import {
  type ContextMenuSurfaceProps,
  isComposingKey,
  scheduleTick,
  useContextMenuSession,
} from "@adapttable/vue/adapter";
import { Dropdown, Menu } from "ant-design-vue";
import { defineComponent, h, type VNodeChild } from "vue";

import { focusOnOpen, handleMenuKey } from "../controls/menuKeyboard";

/**
 * The public dropdown API synchronizes the primitive with the binding's open
 * session. The pointer position is a real, one pixel wide positioning host the dropdown
 * anchors to, so Ant Design Vue aligns, flips and closes the menu itself.
 */
export const AntdContextSurface = defineComponent(
  (
    props: ContextMenuSurfaceProps<VNodeChild> & {
      readonly dir?: "ltr" | "rtl";
    }
  ) => {
    const session = useContextMenuSession(props);
    const focusMenu = focusOnOpen(scheduleTick, session.isLatest);
    return () => {
      const ticket = session.draw();
      if (!ticket) return null;
      const { at, isCurrent, close } = ticket;
      return h(
        Dropdown,
        {
          open: session.open.value,
          trigger: ["contextmenu"],
          placement: "bottomLeft",
          destroyPopupOnHide: true,
          getPopupContainer: () =>
            props.container ??
            props.anchorRef.current?.ownerDocument.body ??
            document.body,
          overlayStyle: { maxWidth: "calc(100vw - 1rem)" },
          // Ant Design Vue reports a cached table's deactivation as a close,
          // before this scope learns it is inactive. Reading the session a
          // tick later lets that retire the request instead of sending it.
          onOpenChange: (visible: boolean) => {
            if (!visible) scheduleTick(close);
          },
        },
        {
          default: () =>
            h("span", {
              "aria-hidden": "true",
              "data-adapttable-part": "context-menu-anchor",
              style: {
                position: "fixed",
                // Pointer coordinates count from the viewport's left edge.
                left: `${at.x}px`,
                top: `${at.y}px`,
                // The dropdown skips an anchor that has no size.
                width: "1px",
                height: "1px",
                pointerEvents: "none",
              },
            }),
          overlay: () =>
            h(
              Menu,
              {
                "aria-label": props.label,
                class: props.className,
                dir: props.dir,
                selectable: false,
                "data-adapttable-part": "context-menu",
                ref: focusMenu,
                onKeydown: (event: KeyboardEvent) => {
                  if (isCurrent() && handleMenuKey(event)) return;
                  const menu = event.currentTarget;
                  const target = event.target;
                  if (
                    !isCurrent() ||
                    event.key !== "Escape" ||
                    event.defaultPrevented ||
                    isComposingKey(event) ||
                    // A submenu keeps the Escape that closes itself.
                    (target instanceof Element &&
                      target.closest('[role="menu"]') !== menu)
                  )
                    return;
                  event.preventDefault();
                  event.stopPropagation();
                  close();
                },
              },
              { default: () => props.children }
            ),
        }
      );
    };
  },
  {
    name: "AntdContextSurface",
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
