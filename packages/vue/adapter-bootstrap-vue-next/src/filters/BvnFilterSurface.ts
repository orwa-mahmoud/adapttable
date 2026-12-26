import {
  anchoredPanelStyle,
  type FilterPanelSurfaceProps,
  scheduleTick,
  useFilterSurface,
  useOutsideDismiss,
} from "@adapttable/vue/adapter";
import { BCard, BOffcanvas } from "bootstrap-vue-next";
import {
  type ComponentPublicInstance,
  defineComponent,
  h,
  shallowRef,
} from "vue";

import { trapTab } from "../controls/focusTrap";
import {
  BvnAnchoredPopover,
  presentPopoverContent,
} from "../overlays/AnchoredPopover";
import { drawerPlacement } from "../overlays/drawerPlacement";
import { useKitRelease } from "../overlays/kitRelease";

/** Kit overlays retain their own positioning, motion and modal backdrop. */
export const BvnFilterSurface = defineComponent(
  (
    props: FilterPanelSurfaceProps & {
      readonly modal: boolean;
      readonly part?: string;
      /** Class for the drawer's backdrop (its modal mask). */
      readonly backdropClassName?: string;
    }
  ) => {
    const release = useKitRelease();
    const panel = shallowRef<HTMLElement | null>(null);
    // The popover remembers no opener, and the drawer's opener is the anchor.
    const surface = useFilterSurface(props, {
      panel: () => panel.value,
      trapTab,
    });
    const { close, keydown, focusPanel, container } = surface;
    const ownPanel = (element: HTMLElement | null) => {
      panel.value = element;
      if (!element) return;
      if (!props.modal) presentPopoverContent(element);
      scheduleTick(focusPanel);
    };
    /** The popover's dialog is the card the table draws inside it. */
    const setCard = (instance: unknown) => {
      const element: unknown =
        instance && typeof instance === "object" && "$el" in instance
          ? (instance as ComponentPublicInstance).$el
          : null;
      ownPanel(element instanceof HTMLElement ? element : null);
    };
    /**
     * The drawer is teleported, so its component has no element of its own to
     * hand over; the dialog is found from the body the table draws inside it.
     */
    const setDrawerBody = (element: unknown) => {
      ownPanel(
        element instanceof Element
          ? element.closest<HTMLElement>('[role="dialog"]')
          : null
      );
    };
    // The popover has no backdrop, so a press elsewhere on the page closes it.
    useOutsideDismiss(
      () => surface.opened() && !props.modal,
      () => props.anchor?.ownerDocument,
      () => [panel.value, props.anchor],
      () => close("outside")
    );
    return () => {
      if (!surface.shown()) return null;
      if (props.modal)
        return h(
          BOffcanvas,
          {
            modelValue: props.open && !release.releasing.value,
            placement: drawerPlacement(
              props.dir,
              props.anchor?.ownerDocument.defaultView
            ),
            // Relative to the viewport's layout box, which excludes a classic
            // scrollbar or a reserved gutter; 100vw does not.
            width: "min(30rem, 100%)",
            noHeader: true,
            // The table owns closing: Escape and the backdrop ask it to close
            // and the drawer follows the `open` it is given.
            noCloseOnEsc: true,
            noCloseOnBackdrop: true,
            // The table holds Tab inside the drawer itself (see `trapTab`).
            noTrap: true,
            lazy: true,
            unmountLazy: true,
            bodyClass: "p-0",
            teleportTo:
              container() ?? props.anchor?.ownerDocument.body ?? "body",
            dir: props.dir,
            "aria-label": props.label,
            "aria-labelledby": undefined,
            "data-adapttable-part": props.part ?? "filters-panel",
            class: [
              "adapttable-bootstrap-vue-next-filter-drawer",
              props.className,
            ],
            onKeydown: keydown,
            onShown: focusPanel,
            onShow: release.show,
            onHide: release.hide,
            onHidden: release.hidden,
          },
          {
            default: () =>
              h(
                "div",
                {
                  ref: setDrawerBody,
                  class: "adapttable-bootstrap-vue-next-drawer-body",
                },
                [props.children]
              ),
            // The drawer's own backdrop takes no attribute, so the table
            // draws Bootstrap's backdrop itself with its part name and class.
            backdrop: () =>
              props.open
                ? h("div", {
                    "data-adapttable-part": "filters-backdrop",
                    class: [
                      "offcanvas-backdrop fade show",
                      props.backdropClassName,
                    ],
                    onClick: () => close("outside"),
                  })
                : null,
          }
        );
      return h(
        BvnAnchoredPopover,
        {
          open: props.open,
          anchor: props.anchor,
          container: container(),
          placement: props.dir === "rtl" ? "bottom-end" : "bottom-start",
          overlayClass: "adapttable-bootstrap-vue-next-filter-popover",
          overlayStyle: {
            ...anchoredPanelStyle(props.dir, props.anchor),
          },
          afterOpen: focusPanel,
        },
        {
          default: () =>
            h(
              BCard,
              {
                ref: setCard,
                role: "dialog",
                dir: props.dir,
                tabindex: -1,
                "aria-label": props.label,
                "data-adapttable-part": props.part ?? "filters-popover",
                class: props.className,
                onKeydown: keydown,
              },
              { default: () => props.children }
            ),
        }
      );
    };
  },
  {
    name: "BvnFilterSurface",
    props: [
      "className",
      "open",
      "label",
      "dir",
      "anchor",
      "container",
      "children",
      "onClose",
      "modal",
      "part",
      "backdropClassName",
    ],
  }
);
