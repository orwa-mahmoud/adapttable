import {
  anchoredPanelStyle,
  type FilterPanelSurfaceProps,
  scheduleTick,
  useFilterSurface,
} from "@adapttable/vue/adapter";
import {
  type ComponentPublicInstance,
  defineComponent,
  h,
  shallowRef,
  type VNodeChild,
} from "vue";
import { VaCard, VaCardContent } from "vuestic-ui";

import { VuesticAnchoredPopover } from "../overlays/AnchoredPopover";
import { handledInside } from "../overlays/escape";
import { VuesticDialog } from "../overlays/VuesticDialog";

export const VuesticFilterSurface = defineComponent(
  (
    props: FilterPanelSurfaceProps & {
      readonly modal: boolean;
      readonly part?: string;
      /** Class for the drawer's backdrop (its modal overlay). */
      readonly backdropClassName?: string;
    }
  ) => {
    const panel = shallowRef<ComponentPublicInstance>();
    const panelElement = (): HTMLElement | null => {
      const element: unknown = panel.value?.$el;
      return element instanceof HTMLElement ? element : null;
    };
    // The popover is the table's own surface; the drawer's dialog returns
    // focus and hears the anchor's Escape itself.
    const surface = useFilterSurface(props, {
      panel: panelElement,
      handled: handledInside,
      managed: () => props.modal,
    });
    const { close, keydown, captureKeydown, focusPanel, container } = surface;
    const setPanel = (instance: unknown) => {
      panel.value = (instance as ComponentPublicInstance | null) ?? undefined;
      if (instance) scheduleTick(focusPanel);
    };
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
      if (!surface.shown()) return null;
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
                style: anchoredPanelStyle(props.dir, props.anchor),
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
