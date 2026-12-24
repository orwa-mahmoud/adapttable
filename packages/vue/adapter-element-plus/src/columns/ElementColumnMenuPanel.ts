import {
  type ManagedOverlayPanelProps,
  rtlScrollbarGutter,
  useManagedPanel,
} from "@adapttable/vue/adapter";
import { ClickOutside, ElPopover } from "element-plus";
import { defineComponent, h, mergeProps, provide, withDirectives } from "vue";

import { ElementCard } from "../presentation/ElementCard";
import { columnMenuContainer } from "./panelContext";

export const ElementColumnMenuPanel = defineComponent(
  (props: {
    readonly control: ManagedOverlayPanelProps;
    readonly initialFocus?: string;
  }) => {
    // A public virtual positioning reference leaves trigger ARIA/events with Chrome.
    const virtualAnchor = {
      getBoundingClientRect: () =>
        props.control.anchor?.getBoundingClientRect() ?? new DOMRect(),
      get contextElement() {
        return props.control.anchor ?? undefined;
      },
    };
    const managed = useManagedPanel(() => props.control, {
      focusSelector: () =>
        props.initialFocus ??
        'input[data-adapttable-part="column-menu-search"]',
      popupRoot: ".el-popper",
    });
    provide(columnMenuContainer, managed.panel);
    const outside = (event: MouseEvent) => {
      if (
        event.target instanceof Node &&
        props.control.anchor?.contains(event.target)
      )
        return;
      managed.close("outside");
    };
    return () => {
      const control = props.control;
      if (!managed.shown() || !control.anchor) return null;
      const dir = managed.dir();
      return h(
        ElPopover,
        {
          visible: control.open,
          virtualTriggering: true,
          virtualRef: virtualAnchor,
          trigger: "click",
          // The actual content card carries Chrome's dialog id, name and ref.
          role: "group",
          placement: dir === "rtl" ? "bottom-end" : "bottom-start",
          appendTo: control.container ?? "body",
          teleported: true,
          persistent: false,
          showArrow: false,
          width: "min(28rem, calc(100vw - 1rem))",
          popperStyle: {
            padding: 0,
            direction: dir,
            translate: `${rtlScrollbarGutter(dir, props.control.anchor?.ownerDocument.defaultView)} 0`,
          },
          onBeforeEnter: managed.readDirection,
          onAfterEnter: managed.focus,
        },
        {
          default: () =>
            withDirectives(
              h(
                ElementCard,
                {
                  attrs: mergeProps(control.attrs, {
                    ref: managed.setPanel,
                    dir,
                    tabindex: -1,
                    class: "adapttable-element-plus-column-panel",
                    style: { overflow: "visible" },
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
              [[ClickOutside, outside]]
            ),
        }
      );
    };
  },
  {
    name: "ElementColumnMenuPanel",
    props: ["control", "initialFocus"],
  }
);
