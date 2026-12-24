import {
  type ContextMenuSurfaceProps,
  isComposingKey,
  scheduleTick,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import {
  defineComponent,
  h,
  onScopeDispose,
  shallowRef,
  type VNodeChild,
  watch,
} from "vue";
import { VaDropdownContent } from "vuestic-ui";

import { vuesticMenuList } from "../controls/menu";
import { focusOnOpen, handleMenuKey } from "../controls/menuKeyboard";
import { VuesticAnchoredPopover } from "../overlays/AnchoredPopover";
import { handledInside } from "../overlays/escape";

/**
 * The binding's open session drives a Vuestic UI dropdown anchored to the
 * binding's empty positioning host at the pointer, so the kit aligns and flips
 * the menu, and an outside press closes the session.
 */
export const VuesticContextSurface = defineComponent(
  (
    props: ContextMenuSurfaceProps<VNodeChild> & {
      readonly dir?: "ltr" | "rtl";
    }
  ) => {
    const active = useScopeActivity();
    let live = true;
    let generation = 0;
    onScopeDispose(() => {
      live = false;
      generation++;
    });
    const open = shallowRef(true);
    let latest: () => boolean = () => false;
    const focusMenu = focusOnOpen(scheduleTick, () => latest());
    watch(
      [active, () => props.at],
      () => {
        generation++;
        open.value = true;
      },
      { flush: "sync", immediate: true }
    );
    return () => {
      if (!active.value) return null;
      const at = props.at;
      const ticket = generation;
      const onClose = props.onClose;
      const isCurrent = () =>
        live &&
        active.value &&
        ticket === generation &&
        props.at === at &&
        props.onClose === onClose;
      latest = isCurrent;
      const close = () => {
        if (!isCurrent()) return;
        onClose();
        // A rejected controlled close keeps the same session open.
        open.value = true;
      };
      const menuKeydown = (event: KeyboardEvent) => {
        if (isCurrent() && handleMenuKey(event)) return;
        const menu = event.currentTarget;
        const target = event.target;
        if (
          !isCurrent() ||
          event.key !== "Escape" ||
          handledInside(event) ||
          isComposingKey(event) ||
          // A submenu keeps the Escape that closes itself.
          (target instanceof Element &&
            target.closest('[role="menu"]') !== menu)
        )
          return;
        event.preventDefault();
        event.stopPropagation();
        close();
      };
      return h(
        VuesticAnchoredPopover,
        {
          open: open.value,
          anchor: undefined,
          point: { x: at.x, y: at.y },
          container:
            props.container ??
            props.anchorRef.current?.ownerDocument.body ??
            undefined,
          placement: "bottom-start",
          offset: 0,
          // A cached table's deactivation can arrive as an outside press
          // before this scope learns it is inactive. Reading the session a
          // tick later lets that retire the request instead of sending it.
          onOutside: () => scheduleTick(close),
        },
        {
          default: () =>
            h(
              VaDropdownContent,
              {
                class: "adapttable-vuestic-ui-menu",
                dir: props.dir,
                style: { maxWidth: "calc(100vw - 1rem)" },
              },
              {
                default: () =>
                  vuesticMenuList(
                    {
                      "aria-label": props.label,
                      class: props.className,
                      dir: props.dir,
                      "data-adapttable-part": "context-menu",
                      ref: focusMenu,
                      onKeydown: menuKeydown,
                    },
                    props.children
                  ),
              }
            ),
        }
      );
    };
  },
  {
    name: "VuesticContextSurface",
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
