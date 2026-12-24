import {
  type ManagedOverlayPanelProps,
  rtlScrollbarGutter,
  scheduleTick,
  useManagedPanel,
} from "@adapttable/vue/adapter";
import { defineComponent, h, mergeProps, provide } from "vue";

import { VuesticAnchoredPopover } from "../overlays/AnchoredPopover";
import { handledInside } from "../overlays/escape";
import { VuesticCard } from "../presentation/VuesticCard";
import { columnMenuContainer } from "./panelContext";

export const VuesticColumnMenuPanel = defineComponent(
  (props: {
    readonly control: ManagedOverlayPanelProps;
    readonly initialFocus?: string;
  }) => {
    const managed = useManagedPanel(() => props.control, {
      focusSelector: () =>
        props.initialFocus ??
        'input[data-adapttable-part="column-menu-search"]',
      handled: handledInside,
      onPanel: () => {
        managed.readDirection();
        scheduleTick(managed.focus);
      },
    });
    provide(columnMenuContainer, managed.panel);
    return () => {
      const control = props.control;
      if (!managed.shown() || !control.anchor) return null;
      const dir = managed.dir();
      return h(
        VuesticAnchoredPopover,
        {
          open: control.open,
          anchor: control.anchor,
          container: control.container ?? undefined,
          placement: "bottom-start",
          onOutside: () => managed.close("outside"),
          afterOpen: () => {
            managed.readDirection();
            managed.focus();
          },
        },
        {
          default: () =>
            h(
              VuesticCard,
              {
                attrs: mergeProps(control.attrs, {
                  ref: managed.setPanel,
                  dir,
                  tabindex: -1,
                  class: "adapttable-vuestic-ui-column-panel",
                  style: {
                    width: "min(28rem, calc(100vw - 1rem))",
                    overflow: "visible",
                    direction: dir,
                    translate: `${rtlScrollbarGutter(dir, props.control.anchor?.ownerDocument.defaultView)} 0`,
                  },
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
    name: "VuesticColumnMenuPanel",
    props: ["control", "initialFocus"],
  }
);
