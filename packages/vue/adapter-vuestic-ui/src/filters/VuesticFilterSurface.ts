import {
  type FilterPanelSurfaceProps,
  FULLSCREEN_MODEL,
  scheduleTick,
  useFeatureState,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import {
  type ComponentPublicInstance,
  defineComponent,
  h,
  onMounted,
  type PropType,
  shallowRef,
  type VNodeChild,
  watch,
} from "vue";
import { VaCard, VaCardContent } from "vuestic-ui";

import { VuesticAnchoredPopover } from "../overlays/AnchoredPopover";
import { handledInside } from "../overlays/escape";
import { VuesticDialog } from "../overlays/VuesticDialog";
import { rtlScrollbarGutter } from "../scrollbarGutter";

export const VuesticFilterSurface = defineComponent(
  (
    props: FilterPanelSurfaceProps & {
      readonly modal: boolean;
      readonly part?: string;
      /** Class for the drawer's backdrop (its modal overlay). */
      readonly backdropClassName?: string;
    }
  ) => {
    const mounted = shallowRef(false);
    const active = useScopeActivity();
    const fullscreen = useFeatureState(FULLSCREEN_MODEL);
    const panel = shallowRef<ComponentPublicInstance>();
    onMounted(() => {
      mounted.value = true;
    });
    const close: FilterPanelSurfaceProps["onClose"] = (reason) => {
      if (!active.value || !props.open) return;
      props.onClose(reason);
    };
    // The popover is the table's own surface, so a panel that closes while
    // holding focus returns it to the anchor.
    watch(
      () => props.open,
      (open, wasOpen) => {
        if (open || !wasOpen || props.modal) return;
        const element = panelElement();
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
    const setPanel = (instance: unknown) => {
      panel.value = (instance as ComponentPublicInstance | null) ?? undefined;
      if (instance) scheduleTick(focusPanel);
    };
    const panelElement = (): HTMLElement | null => {
      const element: unknown = panel.value?.$el;
      return element instanceof HTMLElement ? element : null;
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // A nested overlay or an IME composition owns its own Escape, so the
      // panel keeps those inside itself.
      if (handledInside(event) || event.isComposing) {
        event.stopPropagation();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      close("escape");
    };
    // Escape also dismisses while focus is still on the external trigger,
    // before the panel has taken it.
    watch(
      () => active.value && props.open && !props.modal,
      (open, _previous, cleanup) => {
        const document = props.anchor?.ownerDocument;
        if (!open || !document) return;
        document.addEventListener("keydown", keydown);
        cleanup(() => document.removeEventListener("keydown", keydown));
      },
      { immediate: true }
    );
    // A closed combobox must not swallow the containing overlay's Escape.
    // Open comboboxes keep the event so their own list closes first.
    const captureKeydown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof Element &&
        target.getAttribute("role") === "combobox" &&
        target.getAttribute("aria-expanded") !== "true"
      )
        keydown(event);
    };
    const focusPanel = () => {
      const element = panelElement();
      if (!active.value || !props.open || !element) return;
      const focused = element.ownerDocument.activeElement;
      if (
        focused === props.anchor ||
        focused === element.ownerDocument.body ||
        focused === null
      )
        element.focus({ preventScroll: true });
    };
    const container = () =>
      props.container ?? fullscreen.value?.container ?? undefined;
    const card = (attrs: Record<string, unknown>, children: VNodeChild) =>
      h(
        VaCard,
        {
          ref: setPanel,
          role: "dialog",
          dir: props.dir,
          tabindex: -1,
          "aria-label": props.label,
          onKeydownCapture: captureKeydown,
          ...attrs,
        },
        { default: () => h(VaCardContent, null, { default: () => children }) }
      );
    return () => {
      if (!mounted.value || !active.value) return null;
      if (props.modal)
        return h(
          VuesticDialog,
          {
            open: props.open,
            sheet: true,
            innerDialog: true,
            dir: props.dir,
            container: container() ?? props.anchor?.ownerDocument.body,
            // Relative to the overlay, which excludes a classic scrollbar or
            // a reserved gutter; 100vw does not.
            width: "min(30rem, 100%)",
            className: "adapttable-vuestic-ui-filter-drawer",
            backdropPart: "filters-backdrop",
            backdropClassName: props.backdropClassName,
            dismissOnOutside: true,
            initialFocus: () => panelElement(),
            onDismiss: close,
          },
          {
            default: () =>
              card(
                {
                  "aria-modal": "true",
                  "data-adapttable-part": props.part ?? "filters-panel",
                  class: ["adapttable-vuestic-ui-drawer-card", props.className],
                  bordered: false,
                  square: true,
                },
                props.children
              ),
          }
        );
      return h(
        VuesticAnchoredPopover,
        {
          open: props.open,
          anchor: props.anchor,
          container: container(),
          placement: "bottom-start",
          contentClass: "adapttable-vuestic-ui-filter-popover",
          onOutside: () => close("outside"),
          afterOpen: focusPanel,
        },
        {
          default: () =>
            card(
              {
                "data-adapttable-part": props.part ?? "filters-popover",
                class: props.className,
                style: {
                  width: "min(28rem, calc(100vw - 1rem))",
                  translate: `${rtlScrollbarGutter(props.dir, props.anchor?.ownerDocument.defaultView)} 0`,
                },
                onKeydown: keydown,
              },
              props.children
            ),
        }
      );
    };
  },
  {
    name: "VuesticFilterSurface",
    props: {
      className: {
        type: String as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal overlay). */
            readonly backdropClassName?: string;
          })["className"]
        >,
      },
      open: {
        type: Boolean as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal overlay). */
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
            /** Class for the drawer's backdrop (its modal overlay). */
            readonly backdropClassName?: string;
          })["label"]
        >,
      },
      dir: {
        type: String as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal overlay). */
            readonly backdropClassName?: string;
          })["dir"]
        >,
      },
      anchor: {
        type: Object as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal overlay). */
            readonly backdropClassName?: string;
          })["anchor"]
        >,
      },
      container: {
        type: Object as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal overlay). */
            readonly backdropClassName?: string;
          })["container"]
        >,
      },
      children: {
        type: [String, Number, Boolean, Array, Object] as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal overlay). */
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
            /** Class for the drawer's backdrop (its modal overlay). */
            readonly backdropClassName?: string;
          })["onClose"]
        >,
      },
      modal: {
        type: Boolean as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal overlay). */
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
            /** Class for the drawer's backdrop (its modal overlay). */
            readonly backdropClassName?: string;
          })["part"]
        >,
      },
      backdropClassName: {
        type: String as PropType<
          (FilterPanelSurfaceProps & {
            readonly modal: boolean;
            readonly part?: string;
            /** Class for the drawer's backdrop (its modal overlay). */
            readonly backdropClassName?: string;
          })["backdropClassName"]
        >,
      },
    },
  }
);
