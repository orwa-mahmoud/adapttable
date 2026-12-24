import {
  type ManagedOverlayPanelProps,
  rtlScrollbarGutter,
  scheduleTick,
  useManagedPanel,
  useOutsideDismiss,
} from "@adapttable/vue/adapter";
import { defineComponent, h, mergeProps } from "vue";

import {
  BvnAnchoredPopover,
  presentPopoverContent,
} from "../overlays/AnchoredPopover";
import { BvnCard } from "../presentation/BvnCard";

export const BvnColumnMenuPanel = defineComponent(
  (props: {
    readonly control: ManagedOverlayPanelProps;
    readonly initialFocus?: string;
  }) => {
    const managed = useManagedPanel(() => props.control, {
      focusSelector: () =>
        props.initialFocus ??
        'input[data-adapttable-part="column-menu-search"]',
      popupRoot: ".popover",
      onPanel: (element) => {
        presentPopoverContent(element);
        managed.readDirection();
        scheduleTick(managed.focus);
      },
    });
    useOutsideDismiss(
      managed.shown,
      () => props.control.anchor?.ownerDocument,
      () => [managed.panel.value, props.control.anchor],
      () => managed.close("outside")
    );
    return () => {
      const control = props.control;
      if (!managed.shown() || !control.anchor) return null;
      const dir = managed.dir();
      return h(
        BvnAnchoredPopover,
        {
          open: control.open,
          anchor: control.anchor,
          container: control.container ?? undefined,
          placement: dir === "rtl" ? "bottom-end" : "bottom-start",
          overlayStyle: {
            width: "min(28rem, calc(100vw - 1rem))",
            direction: dir,
            translate: `${rtlScrollbarGutter(dir, props.control.anchor?.ownerDocument.defaultView)} 0`,
          },
          afterOpen: () => {
            if (managed.panel.value) presentPopoverContent(managed.panel.value);
            managed.readDirection();
            managed.focus();
          },
        },
        {
          default: () =>
            h(
              BvnCard,
              {
                attrs: mergeProps(control.attrs, {
                  ref: managed.setPanel,
                  dir,
                  tabindex: -1,
                  class: "adapttable-bootstrap-vue-next-column-panel",
                  // Inline, so the table's direction wins over the page's.
                  style: { overflow: "visible", direction: dir },
                  onKeydown: managed.keydown,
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
    name: "BvnColumnMenuPanel",
    props: ["control", "initialFocus"],
  }
);
