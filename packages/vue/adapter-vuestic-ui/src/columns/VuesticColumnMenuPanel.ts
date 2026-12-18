import {
  type ManagedOverlayPanelProps,
  scheduleTick,
  useElementRef,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import {
  defineComponent,
  h,
  mergeProps,
  onScopeDispose,
  type PropType,
  provide,
  shallowRef,
  watch,
} from "vue";

import { isElementRef } from "../controls/ref";
import { VuesticAnchoredPopover } from "../overlays/AnchoredPopover";
import { handledInside } from "../overlays/escape";
import { VuesticCard } from "../presentation/VuesticCard";
import { rtlScrollbarGutter } from "../scrollbarGutter";
import { columnMenuContainer } from "./panelContext";

export const VuesticColumnMenuPanel = defineComponent(
  (props: {
    readonly control: ManagedOverlayPanelProps;
    readonly initialFocus?: string;
  }) => {
    const active = useScopeActivity();
    const inheritedDirection = shallowRef<"ltr" | "rtl">();
    const readDirection = () => {
      if (props.control.attrs.dir !== undefined) return;
      const anchor = props.control.anchor;
      const view = anchor?.ownerDocument.defaultView;
      if (anchor && view)
        inheritedDirection.value =
          view.getComputedStyle(anchor).direction === "rtl" ? "rtl" : "ltr";
    };
    const panel = shallowRef<HTMLElement | null>(null);
    const setPanel = (target: unknown) => {
      if (target == null) {
        panel.value = null;
        return;
      }
      panel.value = target instanceof HTMLElement ? target : null;
      if (panel.value) {
        readDirection();
        scheduleTick(focus);
      }
    };
    provide(columnMenuContainer, panel);
    useElementRef(
      () => panel.value,
      () =>
        isElementRef(props.control.attrs.ref)
          ? props.control.attrs.ref
          : undefined
    );
    let live = true;
    onScopeDispose(() => {
      live = false;
    });
    const close = (reason: "escape" | "outside") => {
      const control = props.control;
      if (!active.value || !control.open || !control.isCurrent()) return;
      control.onClose(reason);
      if (reason === "escape")
        scheduleTick(() => {
          if (
            (!live || !props.control.open) &&
            control.isCurrent() &&
            control.anchor?.isConnected
          )
            control.anchor.focus();
        });
    };
    const keydown = (event: KeyboardEvent) => {
      if (
        !active.value ||
        !props.control.open ||
        !props.control.isCurrent() ||
        event.key !== "Escape"
      )
        return;
      // An Escape an inner control handled or an IME composition owns stays
      // inside the panel.
      if (handledInside(event) || event.isComposing) {
        event.stopPropagation();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      close("escape");
    };
    // The trigger stays outside the popover's event tree.
    // It remains the keyboard owner until the native enter handoff finishes.
    watch(
      [active, () => props.control.anchor, () => props.control.open],
      ([enabled, anchor], _previous, cleanup) => {
        if (!enabled || !anchor || !props.control.open) return;
        const document = anchor.ownerDocument;
        document.addEventListener("keydown", keydown);
        cleanup(() => document.removeEventListener("keydown", keydown));
      },
      { immediate: true }
    );
    const focus = () => {
      if (!active.value || !props.control.open || !props.control.isCurrent())
        return;
      const element = panel.value;
      if (!element) return;
      const focused = element.ownerDocument.activeElement;
      if (
        focused !== props.control.anchor &&
        focused !== element.ownerDocument.body &&
        focused !== element
      )
        return;
      const search = panel.value?.querySelector<HTMLInputElement>(
        props.initialFocus ?? 'input[data-adapttable-part="column-menu-search"]'
      );
      (search ?? element).focus({ preventScroll: true });
    };
    return () => {
      const control = props.control;
      if (
        !active.value ||
        !control.open ||
        !control.isCurrent() ||
        !control.anchor
      )
        return null;
      const direction = control.attrs.dir;
      const dir =
        direction === "rtl" || direction === "ltr"
          ? direction
          : inheritedDirection.value;
      return h(
        VuesticAnchoredPopover,
        {
          open: control.open,
          anchor: control.anchor,
          container: control.container ?? undefined,
          placement: "bottom-start",
          onOutside: () => close("outside"),
          afterOpen: () => {
            readDirection();
            focus();
          },
        },
        {
          default: () =>
            h(
              VuesticCard,
              {
                attrs: mergeProps(control.attrs, {
                  ref: setPanel,
                  dir,
                  tabindex: -1,
                  class: "adapttable-vuestic-ui-column-panel",
                  style: {
                    width: "min(28rem, calc(100vw - 1rem))",
                    overflow: "visible",
                    direction: dir,
                    translate: `${rtlScrollbarGutter(dir, props.control.anchor?.ownerDocument.defaultView)} 0`,
                  },
                  onKeydown: keydown,
                }),
                bodyStyle: {
                  padding: "0.75rem",
                  maxHeight: "min(70vh, 32rem)",
                  overflow: "auto",
                },
              },
              { default: () => control.content }
            ),
        }
      );
    };
  },
  {
    name: "VuesticColumnMenuPanel",
    props: {
      control: { type: Object as PropType<ManagedOverlayPanelProps> },
      initialFocus: { type: String as PropType<string | undefined> },
    },
  }
);
