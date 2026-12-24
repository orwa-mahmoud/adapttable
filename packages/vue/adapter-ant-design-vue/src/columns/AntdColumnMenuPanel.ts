import {
  type ManagedOverlayPanelProps,
  rtlScrollbarGutter,
  scheduleTick,
  useManagedPanel,
  useOutsideDismiss,
} from "@adapttable/vue/adapter";
import { defineComponent, h, mergeProps, provide } from "vue";

import { useAntdTokenStyle } from "../antdTheme";
import {
  AntdAnchoredPopover,
  presentPopoverContent,
} from "../overlays/AnchoredPopover";
import { AntdCard } from "../presentation/AntdCard";
import { columnMenuContainer } from "./panelContext";

export const AntdColumnMenuPanel = defineComponent(
  (props: {
    readonly control: ManagedOverlayPanelProps;
    readonly initialFocus?: string;
  }) => {
    // The panel mounts outside the table, so it carries the theme's tokens itself.
    const tokenStyle = useAntdTokenStyle();
    const managed = useManagedPanel(() => props.control, {
      focusSelector: () =>
        props.initialFocus ??
        'input[data-adapttable-part="column-menu-search"]',
      popupRoot: ".ant-popover",
      onPanel: (element) => {
        presentPopoverContent(element);
        managed.readDirection();
        scheduleTick(managed.focus);
      },
    });
    provide(columnMenuContainer, managed.panel);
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
        AntdAnchoredPopover,
        {
          open: control.open,
          anchor: control.anchor,
          container: control.container ?? undefined,
          placement: dir === "rtl" ? "bottomRight" : "bottomLeft",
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
              AntdCard,
              {
                attrs: mergeProps(control.attrs, {
                  ref: managed.setPanel,
                  dir,
                  tabindex: -1,
                  class: "adapttable-ant-design-vue-column-panel",
                  // Inline, so the table's direction wins over the `-rtl`
                  // class Ant Design Vue adds under an RTL provider.
                  style: {
                    ...tokenStyle.value,
                    overflow: "visible",
                    direction: dir,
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
    name: "AntdColumnMenuPanel",
    props: ["control", "initialFocus"],
  }
);
