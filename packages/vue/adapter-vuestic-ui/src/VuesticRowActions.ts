import type { RowActionControl } from "@adapttable/vue";
import {
  type DataTableClassNames,
  eventHandlers,
  FULLSCREEN_MODEL,
  isDangerColor,
  rowActionContent,
  rowActionIconOnly,
  type RowActionsLayout,
  scheduleTick,
  useFeatureState,
  withProps,
} from "@adapttable/vue/adapter";
import {
  createVNode,
  defineComponent,
  Fragment,
  h,
  mergeProps,
  shallowRef,
  type VNode,
} from "vue";
import { VaDropdownContent } from "vuestic-ui";

import { vuesticButton } from "./controls/button";
import { vuesticMenuItem, vuesticMenuList } from "./controls/menu";
import { focusOnOpen, handleMenuKey } from "./controls/menuKeyboard";
import { VuesticAnchoredPopover } from "./overlays/AnchoredPopover";
import { handledInside } from "./overlays/escape";

interface VuesticRowActionsProps<TRow> {
  readonly controls: readonly RowActionControl<TRow>[];
  readonly layout?: RowActionsLayout;
  readonly label: string;
  readonly classNames: DataTableClassNames;
}
const actionProps = {
  controls: null,
  layout: null,
  label: null,
  classNames: null,
} satisfies Record<keyof VuesticRowActionsProps<unknown>, unknown>;

const VuesticRowActionsPresentation = defineComponent(
  (props: VuesticRowActionsProps<unknown>) => {
    const trigger = shallowRef<HTMLElement | null>(null);
    const fullscreen = useFeatureState(FULLSCREEN_MODEL);
    // The trigger is the table's own button, so its expanded state is
    // tracked here and written to it.
    const open = shallowRef(false);
    const focusMenu = focusOnOpen(scheduleTick);
    const setTrigger = (element: HTMLElement | null) => {
      trigger.value = element;
    };
    const returnToTrigger = () => {
      if (trigger.value?.isConnected)
        trigger.value.focus({ preventScroll: true });
    };
    const attrs = (action: RowActionControl<unknown>) =>
      mergeProps(
        {
          key: action.key,
          class: props.classNames.actionButton,
          onClick: (event: MouseEvent) => event.stopPropagation(),
        },
        action.attrs
      );
    const menuItem = (action: RowActionControl<unknown>) => {
      const { onClick, ...rest } = attrs(action);
      const handlers = eventHandlers<MouseEvent>(onClick);
      return vuesticMenuItem(
        {
          ...rest,
          type: undefined,
          "data-danger": isDangerColor(action.action.color) ? "" : undefined,
          onClick: (event: MouseEvent) => {
            open.value = false;
            returnToTrigger();
            for (const handler of handlers) handler(event);
          },
        },
        action.label,
        rowActionIconOnly(action) ? () => rowActionContent(action) : undefined
      );
    };
    const menuKeydown = (event: KeyboardEvent) => {
      if (handleMenuKey(event)) return;
      if (event.key === "Escape" && !handledInside(event)) {
        event.preventDefault();
        event.stopPropagation();
        open.value = false;
        returnToTrigger();
      }
    };
    // The dropdown is drawn from the first opening on: a row whose menu was
    // never opened holds its trigger only.
    let opened = false;
    return () => {
      opened ||= open.value;
      if (props.layout !== "menu" || props.controls.length === 0)
        return h(
          Fragment,
          null,
          props.controls.map((action) =>
            vuesticButton(attrs(action), rowActionContent(action))
          )
        );
      return h(
        "span",
        {
          "data-adapttable-part": "row-actions-menu",
          class: props.classNames.rowActionsMenu,
          onPointerdown: (event: PointerEvent) => event.stopPropagation(),
        },
        [
          vuesticButton(
            {
              ref: setTrigger,
              "data-adapttable-part": "row-actions-trigger",
              class: props.classNames.rowActionsTrigger,
              "aria-label": props.label,
              "aria-haspopup": "menu",
              "aria-expanded": open.value,
              onClick: (event: MouseEvent) => {
                event.stopPropagation();
                open.value = !open.value;
              },
              onKeydown: (event: KeyboardEvent) => {
                if (event.key === "ArrowDown" && !open.value) {
                  event.preventDefault();
                  open.value = true;
                } else if (event.key === "Escape" && open.value) {
                  event.preventDefault();
                  event.stopPropagation();
                  open.value = false;
                }
              },
            },
            "⋮"
          ),
          opened
            ? h(
                VuesticAnchoredPopover,
                {
                  open: open.value,
                  anchor: trigger.value,
                  container: fullscreen.value?.container ?? undefined,
                  placement: "bottom-end",
                  onOutside: () => {
                    open.value = false;
                  },
                },
                {
                  default: () =>
                    h(
                      VaDropdownContent,
                      { class: "adapttable-vuestic-ui-menu" },
                      {
                        default: () =>
                          vuesticMenuList(
                            {
                              ref: focusMenu,
                              "data-adapttable-part": "row-actions-list",
                              class: props.classNames.rowActionsList,
                              "aria-label": props.label,
                              onKeydown: menuKeydown,
                            },
                            props.controls.map(menuItem)
                          ),
                      }
                    ),
                }
              )
            : null,
        ]
      );
    };
  },
  { name: "VuesticRowActionsPresentation", props: actionProps }
);

/** A menu returns focus to its native trigger before an action opens another surface. */
export const VuesticRowActions = /* @__PURE__ */ withProps(
  function VuesticRowActions<TRow>(props: VuesticRowActionsProps<TRow>): VNode {
    return createVNode(VuesticRowActionsPresentation, { ...props });
  },
  actionProps
);
