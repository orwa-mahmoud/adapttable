import type { RowActionControl } from "@adapttable/vue";
import {
  type DataTableClassNames,
  focusWasTaken,
  isDangerColor,
  rowActionAttrs,
  rowActionContent,
  rowActionIconOnly,
  type RowActionsLayout,
  withProps,
} from "@adapttable/vue/adapter";
import { ElDropdown, ElDropdownItem, ElDropdownMenu } from "element-plus";
import {
  createVNode,
  defineComponent,
  Fragment,
  h,
  mergeProps,
  shallowRef,
  type VNode,
} from "vue";

import { elementButton } from "./controls/button";

interface ElementRowActionsProps<TRow> {
  readonly controls: readonly RowActionControl<TRow>[];
  readonly layout?: RowActionsLayout;
  readonly label: string;
  readonly classNames: DataTableClassNames;
}
/** What Element Plus's focus trap sends its container as it lets go. */
const TRAP_RELEASED = "focus-trap.focus-after-released";
const actionProps = {
  controls: null,
  layout: null,
  label: null,
  classNames: null,
} satisfies Record<keyof ElementRowActionsProps<unknown>, unknown>;

const ElementRowActionsPresentation = defineComponent(
  (props: ElementRowActionsProps<unknown>) => {
    const trigger = shallowRef<HTMLElement | null>(null);
    const setTrigger = (element: HTMLElement | null) => {
      trigger.value = element;
    };
    const returnToTrigger = () => {
      if (!trigger.value?.isConnected) return;
      trigger.value.focus({ preventScroll: true });
      // The menu's focus trap returns the focus once more as it lets go.
      trigger.value
        .closest(`[data-adapttable-part="row-actions-menu"]`)
        ?.addEventListener(
          TRAP_RELEASED,
          (event) => {
            if (focusWasTaken(trigger.value, event.target))
              event.preventDefault();
          },
          { capture: true, once: true }
        );
    };
    const attrs = (action: RowActionControl<unknown>) =>
      rowActionAttrs(action, props.classNames.actionButton);
    const menuItem = (action: RowActionControl<unknown>) =>
      h(
        ElDropdownItem,
        {
          ...mergeProps({ onClick: returnToTrigger }, attrs(action)),
          type: undefined,
          "data-danger": isDangerColor(action.action.color) ? "" : undefined,
        },
        {
          default: () => action.label,
          ...(rowActionIconOnly(action)
            ? { icon: () => rowActionContent(action) }
            : {}),
        }
      );
    return () => {
      if (props.layout !== "menu" || props.controls.length === 0)
        return h(
          Fragment,
          null,
          props.controls.map((action) =>
            elementButton(attrs(action), rowActionContent(action))
          )
        );
      return h(
        ElDropdown,
        {
          trigger: "click",
          teleported: false,
          // Its keyboard list reads the items as they are drawn: a menu drawn
          // ahead would keep the ones that were off until the table mounted.
          persistent: false,
          "data-adapttable-part": "row-actions-menu",
          class: props.classNames.rowActionsMenu,
          onPointerdown: (event: PointerEvent) => event.stopPropagation(),
        },
        {
          default: () =>
            elementButton(
              {
                ref: setTrigger,
                "data-adapttable-part": "row-actions-trigger",
                class: props.classNames.rowActionsTrigger,
                "aria-label": props.label,
                onClick: (event: MouseEvent) => event.stopPropagation(),
              },
              "⋮"
            ),
          dropdown: () =>
            h(
              ElDropdownMenu,
              {
                "data-adapttable-part": "row-actions-list",
                class: props.classNames.rowActionsList,
              },
              { default: () => props.controls.map(menuItem) }
            ),
        }
      );
    };
  },
  { name: "ElementRowActionsPresentation", props: actionProps }
);

/** A menu returns focus to its native trigger before an action opens another surface. */
export const ElementRowActions = /* @__PURE__ */ withProps(
  function ElementRowActions<TRow>(props: ElementRowActionsProps<TRow>): VNode {
    return createVNode(ElementRowActionsPresentation, { ...props });
  },
  actionProps
);
