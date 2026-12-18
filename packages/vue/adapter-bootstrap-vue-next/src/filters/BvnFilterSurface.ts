import {
  type FilterPanelSurfaceProps,
  FULLSCREEN_MODEL,
  scheduleTick,
  useFeatureState,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { BCard, BOffcanvas } from "bootstrap-vue-next";
import {
  type ComponentPublicInstance,
  defineComponent,
  h,
  onMounted,
  type PropType,
  shallowRef,
  watch,
} from "vue";

import { trapTab } from "../controls/focusTrap";
import {
  BvnAnchoredPopover,
  presentPopoverContent,
} from "../overlays/AnchoredPopover";
import { drawerPlacement } from "../overlays/drawerPlacement";
import { useKitRelease } from "../overlays/kitRelease";
import { useOutsideDismiss } from "../overlays/outsideDismiss";
import { rtlScrollbarGutter } from "../scrollbarGutter";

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
    const mounted = shallowRef(false);
    const active = useScopeActivity();
    const release = useKitRelease();
    const fullscreen = useFeatureState(FULLSCREEN_MODEL);
    const panel = shallowRef<HTMLElement | null>(null);
    onMounted(() => {
      mounted.value = true;
    });
    const close: FilterPanelSurfaceProps["onClose"] = (reason) => {
      if (!active.value || !props.open) return;
      props.onClose(reason);
    };
    // A panel that closes while holding focus returns it to the anchor; the
    // popover remembers no opener, and the drawer's opener is the same anchor.
    watch(
      () => props.open,
      (open, wasOpen) => {
        if (open || !wasOpen) return;
        const element = panel.value;
        const focused = element?.ownerDocument.activeElement ?? null;
        const held =
          !focused ||
          element?.contains(focused) === true ||
          focused.matches("body");
        const anchor = props.anchor;
        if (!held) return;
        scheduleTick(() => {
          const now = anchor?.ownerDocument.activeElement ?? null;
          if (
            active.value &&
            !props.open &&
            props.anchor === anchor &&
            anchor?.isConnected &&
            (now == null ||
              now === anchor.ownerDocument.body ||
              !now.isConnected ||
              (element?.contains(now) ?? false))
          )
            anchor.focus();
        });
      },
      { flush: "sync" }
    );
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
    const keydown = (event: KeyboardEvent) => {
      const element = panel.value;
      if (props.modal && element && trapTab(event, element)) return;
      if (event.key !== "Escape") return;
      // A nested overlay or an IME composition owns its own Escape, so the
      // panel keeps those inside itself.
      if (event.defaultPrevented || event.isComposing) {
        event.stopPropagation();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      close("escape");
    };
    // Escape also dismisses while focus is still on the external trigger,
    // before the enter transition has moved it into the panel.
    watch(
      () => active.value && props.open,
      (open, _previous, cleanup) => {
        const document = props.anchor?.ownerDocument;
        if (!open || !document) return;
        document.addEventListener("keydown", keydown);
        cleanup(() => document.removeEventListener("keydown", keydown));
      },
      { immediate: true }
    );
    // The popover has no backdrop, so a press elsewhere on the page closes it.
    useOutsideDismiss(
      () => active.value && props.open && !props.modal,
      () => props.anchor?.ownerDocument,
      () => [panel.value, props.anchor],
      () => close("outside")
    );
    const focusPanel = () => {
      const element = panel.value;
      if (!active.value || !props.open || !element) return;
      const focused = element.ownerDocument.activeElement;
      if (focused === props.anchor || focused === element.ownerDocument.body)
        element.focus({ preventScroll: true });
    };
    const container = () =>
      props.container ?? fullscreen.value?.container ?? undefined;
    return () => {
      if (!mounted.value || !active.value) return null;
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
            width: "min(28rem, calc(100vw - 1rem))",
            translate: `${rtlScrollbarGutter(props.dir, props.anchor?.ownerDocument.defaultView)} 0`,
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
    props: {
      className: {
        type: String as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal mask). */
            readonly backdropClassName?: string;
          })["className"]
        >,
      },
      open: {
        type: Boolean as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal mask). */
            readonly backdropClassName?: string;
          })["open"]
        >,
        default: undefined,
      },
      label: {
        type: String as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal mask). */
            readonly backdropClassName?: string;
          })["label"]
        >,
      },
      dir: {
        type: String as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal mask). */
            readonly backdropClassName?: string;
          })["dir"]
        >,
      },
      anchor: {
        type: Object as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal mask). */
            readonly backdropClassName?: string;
          })["anchor"]
        >,
      },
      container: {
        type: Object as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal mask). */
            readonly backdropClassName?: string;
          })["container"]
        >,
      },
      children: {
        type: [String, Number, Boolean, Array, Object] as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal mask). */
            readonly backdropClassName?: string;
          })["children"]
        >,
        default: undefined,
      },
      onClose: {
        type: Function as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal mask). */
            readonly backdropClassName?: string;
          })["onClose"]
        >,
      },
      modal: {
        type: Boolean as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal mask). */
            readonly backdropClassName?: string;
          })["modal"]
        >,
        default: undefined,
      },
      part: {
        type: String as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal mask). */
            readonly backdropClassName?: string;
          })["part"]
        >,
      },
      backdropClassName: {
        type: String as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal mask). */
            readonly backdropClassName?: string;
          })["backdropClassName"]
        >,
      },
    },
  }
);
