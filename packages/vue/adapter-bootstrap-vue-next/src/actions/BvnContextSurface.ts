import {
  type ContextMenuSurfaceProps,
  scheduleTick,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { BDropdown } from "bootstrap-vue-next";
import {
  defineComponent,
  h,
  onScopeDispose,
  type PropType,
  shallowRef,
  useId,
  type VNodeChild,
  watch,
} from "vue";

import {
  focusFirstItem,
  menuElement,
  menuKeys,
} from "../controls/menuKeyboard";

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
    const active = useScopeActivity();
    const id = useId();
    let live = true;
    let generation = 0;
    const keys = menuKeys();
    onScopeDispose(() => {
      live = false;
      generation++;
      keys.release();
    });
    const open = shallowRef(true);
    let latest: () => boolean = () => false;
    watch(
      [active, () => props.at],
      () => {
        generation++;
        open.value = true;
      },
      { flush: "sync", immediate: true }
    );
    const owner = () => props.anchorRef.current?.ownerDocument ?? document;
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
        if (!menu || !latest()) return null;
        menu.setAttribute("aria-label", props.label);
        menu.dataset.adapttablePart = "context-menu";
        if (props.dir) menu.setAttribute("dir", props.dir);
        keys.take(menu, () => {
          if (latest()) requestClose();
        });
        return menu;
      };
      return h(
        BDropdown,
        {
          id,
          // A new pointer position is a new menu, anchored afresh.
          key: `${at.x}:${at.y}`,
          modelValue: open.value,
          noCaret: true,
          noWrapper: true,
          lazy: true,
          unmountLazy: true,
          placement: props.dir === "rtl" ? "bottom-end" : "bottom-start",
          strategy: "fixed",
          boundary: "viewport",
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
    props: {
      at: {
        type: Object as PropType<
          (ContextMenuSurfaceProps<VNodeChild> & {
            readonly dir?: "ltr" | "rtl";
          })["at"]
        >,
      },
      anchorRef: {
        type: Object as PropType<
          (ContextMenuSurfaceProps<VNodeChild> & {
            readonly dir?: "ltr" | "rtl";
          })["anchorRef"]
        >,
      },
      label: {
        type: String as PropType<
          (ContextMenuSurfaceProps<VNodeChild> & {
            readonly dir?: "ltr" | "rtl";
          })["label"]
        >,
      },
      onClose: {
        type: Function as PropType<
          (ContextMenuSurfaceProps<VNodeChild> & {
            readonly dir?: "ltr" | "rtl";
          })["onClose"]
        >,
      },
      container: {
        type: Object as PropType<
          (ContextMenuSurfaceProps<VNodeChild> & {
            readonly dir?: "ltr" | "rtl";
          })["container"]
        >,
      },
      children: {
        type: [String, Number, Boolean, Array, Object] as PropType<
          (ContextMenuSurfaceProps<VNodeChild> & {
            readonly dir?: "ltr" | "rtl";
          })["children"]
        >,
        default: undefined,
      },
      className: {
        type: String as PropType<
          (ContextMenuSurfaceProps<VNodeChild> & {
            readonly dir?: "ltr" | "rtl";
          })["className"]
        >,
      },
      dir: {
        type: String as PropType<
          (ContextMenuSurfaceProps<VNodeChild> & {
            readonly dir?: "ltr" | "rtl";
          })["dir"]
        >,
      },
    },
  }
);
