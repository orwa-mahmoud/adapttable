import type { RowActionControl } from "@adapttable/vue";
import {
  FLOATING_MENU_STYLE,
  floatMenu,
  rowActionContent,
  rowActionIconOnly,
  type RowActionsLayout,
  withProps,
} from "@adapttable/vue/adapter";
import { Fragment, h, mergeProps, type VNode, type VNodeChild } from "vue";

import { placeNativeOverlay } from "./overlayPlacement";
import type { DataTableClassNames } from "./types";

/** What ends each open menu's float. */
const floats = new WeakMap<Element, () => void>();

function settle(menu: Element): void {
  floats.get(menu)?.();
  floats.delete(menu);
}

/** An open menu's list floats beside its trigger until the menu closes. */
function onToggle(event: Event): void {
  const menu = event.currentTarget;
  if (!(menu instanceof HTMLDetailsElement)) return;
  settle(menu);
  const list = menu.lastElementChild;
  if (menu.open && list instanceof HTMLElement)
    floats.set(menu, floatMenu(menu, list, placeNativeOverlay));
}

/** A chosen entry closes its menu, and focus goes back to the menu's button. */
function closeToTrigger(entry: EventTarget | null): void {
  const menu =
    entry instanceof HTMLElement
      ? entry.closest('[data-adapttable-part="row-actions-menu"]')
      : null;
  menu?.removeAttribute("open");
  menu?.querySelector("summary")?.focus({ preventScroll: true });
}

/** What a menu entry shows: the action's icon, when it has one, and its label. */
function menuContent<TRow>(action: RowActionControl<TRow>): VNodeChild[] {
  if (!rowActionIconOnly(action)) return [action.label];
  return [
    h("span", { "aria-hidden": "true", style: { marginInlineEnd: "0.5em" } }, [
      rowActionContent(action),
    ]),
    action.label,
  ];
}

/** The native menu keeps the binding's guarded action controls intact. */
export const NativeRowActions = /* @__PURE__ */ withProps(
  function NativeRowActions<TRow>(props: {
    readonly controls: readonly RowActionControl<TRow>[];
    readonly layout?: RowActionsLayout;
    readonly label: string;
    readonly classNames: DataTableClassNames;
  }): VNodeChild {
    const actions = props.controls.map((action) =>
      h(
        "button",
        mergeProps(
          {
            key: action.key,
            class: props.classNames.actionButton,
            onClick: (event: MouseEvent) => {
              event.stopPropagation();
              if (action.attrs.disabled) return;
              if (props.layout === "menu") closeToTrigger(event.currentTarget);
            },
          },
          action.attrs
        ),
        props.layout === "menu"
          ? menuContent(action)
          : [rowActionContent(action)]
      )
    );
    if (props.layout !== "menu" || actions.length === 0)
      return h(Fragment, null, actions);
    return h(
      "details",
      {
        "data-adapttable-part": "row-actions-menu",
        class: props.classNames.rowActionsMenu,
        onPointerdown: (event: PointerEvent) => event.stopPropagation(),
        onToggle,
        onVnodeBeforeUnmount: ({ el }: VNode) => {
          if (el instanceof Element) settle(el);
        },
        onKeydown: (event: KeyboardEvent) => {
          if (
            event.key !== "Escape" ||
            !(event.currentTarget instanceof HTMLDetailsElement) ||
            !event.currentTarget.open
          )
            return;
          event.preventDefault();
          event.stopPropagation();
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        },
      },
      [
        h(
          "summary",
          {
            "data-adapttable-part": "row-actions-trigger",
            class: props.classNames.rowActionsTrigger,
            style: { listStyle: "none" },
            "aria-label": props.label,
            onClick: (event: MouseEvent) => event.stopPropagation(),
          },
          "⋮"
        ),
        h(
          "div",
          {
            "data-adapttable-part": "row-actions-list",
            class: props.classNames.rowActionsList,
            style: FLOATING_MENU_STYLE,
          },
          actions
        ),
      ]
    );
  },
  ["controls", "layout", "label", "classNames"]
);
