import {
  anchoredPanelStyle,
  type FilterPanelSurfaceProps,
  inOwnPopup,
  scheduleTick,
  trapTab,
  useFilterSurface,
  useOutsideDismiss,
} from "@adapttable/vue/adapter";
import { Card, Drawer } from "ant-design-vue";
import {
  type ComponentPublicInstance,
  defineComponent,
  h,
  shallowRef,
} from "vue";

import { useAntdTokenStyle } from "../antdTheme";
import {
  AntdAnchoredPopover,
  presentPopoverContent,
} from "../overlays/AnchoredPopover";

/** Where Ant Design Vue draws a select's list and a date field's calendar. */
const FIELD_POPUP = ".ant-select-dropdown, .ant-picker-dropdown";
/** Kit overlays retain their own positioning, motion and modal backdrop. */
const BACKDROP_ATTRS = { "data-adapttable-part": "filters-backdrop" };

export const AntdFilterSurface = defineComponent(
  (
    props: FilterPanelSurfaceProps & {
      readonly modal: boolean;
      readonly part?: string;
      /** Class for the drawer's backdrop (its modal mask). */
      readonly backdropClassName?: string;
    }
  ) => {
    const panel = shallowRef<ComponentPublicInstance>();
    const panelElement = (): HTMLElement | null => {
      const element: unknown = panel.value?.$el;
      return element instanceof HTMLElement ? element : null;
    };
    // Ant Design Vue neither hands focus back to the opener nor remembers it.
    const surface = useFilterSurface(props, {
      panel: panelElement,
      root: ".ant-drawer",
      trapTab,
    });
    const { close, keydown, captureKeydown, focusPanel, container } = surface;
    // The drawer renders its own mask and forwards no attribute to it, so the
    // backdrop takes its part name and class once it is in the document.
    const markBackdrop = (element: Element) => {
      const mask = element
        .closest(".ant-drawer")
        ?.querySelector(".ant-drawer-mask");
      if (!mask) return;
      for (const [name, value] of Object.entries(BACKDROP_ATTRS))
        mask.setAttribute(name, value);
      if (props.backdropClassName)
        mask.classList.add(
          ...props.backdropClassName.split(/\s+/).filter(Boolean)
        );
    };
    const setPanel = (instance: unknown) => {
      panel.value = (instance as ComponentPublicInstance | null) ?? undefined;
      const element: unknown = panel.value?.$el;
      if (element instanceof Element) {
        presentPopoverContent(element);
        markBackdrop(element);
      }
      if (instance) scheduleTick(focusPanel);
    };
    // The popover has no backdrop, so a press elsewhere on the page closes it.
    // A list or a calendar that a field of the panel opened is the panel's own.
    useOutsideDismiss(
      () => surface.opened() && !props.modal,
      () => props.anchor?.ownerDocument,
      () => [panelElement(), props.anchor],
      (event) => {
        if (!inOwnPopup(panelElement(), event.target, FIELD_POPUP))
          close("outside");
      }
    );
    // The panel mounts outside the table, so it carries the theme's tokens itself.
    const tokenStyle = useAntdTokenStyle();
    return () => {
      if (!surface.shown()) return null;
      if (props.modal)
        return h(
          Drawer,
          {
            open: props.open,
            placement: props.dir === "rtl" ? "left" : "right",
            // Relative to the drawer's overlay, which excludes a classic
            // scrollbar or a reserved gutter; 100vw does not.
            width: "min(30rem, 100%)",
            mask: true,
            maskClosable: true,
            keyboard: true,
            closable: false,
            destroyOnClose: true,
            bodyStyle: { padding: 0 },
            getContainer: () =>
              container() ?? props.anchor?.ownerDocument.body ?? document.body,
            // The drawer forwards no attribute, so its root carries only the
            // classes; the dialog itself is the card inside the side panel.
            rootClassName: "adapttable-ant-design-vue-filter-drawer",
            rootStyle: tokenStyle.value,
            afterOpenChange: (open: boolean) => {
              if (open) focusPanel();
            },
            onClose: (event?: Event) =>
              close(event?.type === "keydown" ? "escape" : "outside"),
          },
          {
            default: () =>
              h(
                Card,
                {
                  ref: setPanel,
                  role: "dialog",
                  "aria-modal": "true",
                  dir: props.dir,
                  tabindex: -1,
                  "aria-label": props.label,
                  "data-adapttable-part": props.part ?? "filters-panel",
                  class: [
                    "adapttable-ant-design-vue-drawer-card",
                    props.className,
                  ],
                  bordered: false,
                  onKeydown: keydown,
                  onKeydownCapture: captureKeydown,
                },
                { default: () => props.children }
              ),
          }
        );
      return h(
        AntdAnchoredPopover,
        {
          open: props.open,
          anchor: props.anchor,
          container: container(),
          placement: props.dir === "rtl" ? "bottomRight" : "bottomLeft",
          overlayClass: "adapttable-ant-design-vue-filter-popover",
          overlayStyle: {
            ...tokenStyle.value,
            ...anchoredPanelStyle(props.dir, props.anchor),
          },
          afterOpen: focusPanel,
        },
        {
          default: () =>
            h(
              Card,
              {
                ref: setPanel,
                role: "dialog",
                dir: props.dir,
                tabindex: -1,
                "aria-label": props.label,
                "data-adapttable-part": props.part ?? "filters-popover",
                class: props.className,
                onKeydown: keydown,
                onKeydownCapture: captureKeydown,
              },
              { default: () => props.children }
            ),
        }
      );
    };
  },
  {
    name: "AntdFilterSurface",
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
