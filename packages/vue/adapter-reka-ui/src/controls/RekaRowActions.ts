import type { RowActionControl } from "@adapttable/vue";
import {
  isDangerColor,
  returnMenuFocus,
  rowActionAttrs,
  rowActionContent,
  rowActionMenuContent,
  type RowActionsLayout,
  withProps,
} from "@adapttable/vue/adapter";
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger,
  Primitive,
} from "reka-ui";
import { Fragment, h, mergeProps } from "vue";

import { rekaButton } from "./basic";
import { rekaTarget } from "./target";

interface ActionClassNames {
  readonly actionButton?: string;
  readonly rowActionsList?: string;
  readonly rowActionsMenu?: string;
  readonly rowActionsTrigger?: string;
}

/** Binding guards own availability; Reka owns menu navigation and dismissal. */
export const RekaRowActions = /* @__PURE__ */ withProps(
  function RekaRowActions<TRow>(props: {
    readonly controls: readonly RowActionControl<TRow>[];
    readonly layout?: RowActionsLayout;
    readonly label: string;
    readonly classNames: ActionClassNames;
  }) {
    const actionAttrs = (action: RowActionControl<TRow>) =>
      rowActionAttrs(action, props.classNames.actionButton);
    if (props.layout !== "menu" || props.controls.length === 0)
      return h(
        Fragment,
        null,
        props.controls.map((action) =>
          rekaButton(actionAttrs(action), rowActionContent(action))
        )
      );
    const item = (action: RowActionControl<TRow>) =>
      rekaTarget(
        DropdownMenuItem,
        mergeProps(actionAttrs(action), {
          as: "button",
          type: "button",
          class: "at-reka-menu-item",
          "data-danger": isDangerColor(action.action.color) ? "" : undefined,
        }),
        {
          default: () =>
            rowActionMenuContent(action, "at-reka-menu-item-label"),
        }
      );
    let root: Element | null = null;
    const content = () =>
      h(
        DropdownMenuContent,
        {
          "data-adapttable-part": "row-actions-list",
          class: ["at-reka-menu", props.classNames.rowActionsList],
          sideOffset: 5,
          collisionPadding: 8,
          align: "end",
          onCloseAutoFocus: (event: Event) =>
            returnMenuFocus(event, root?.querySelector("button")),
        },
        {
          default: () => props.controls.map(item),
        }
      );
    const trigger = () =>
      h(
        DropdownMenuTrigger,
        {
          "data-adapttable-part": "row-actions-trigger",
          class: [
            "at-reka-button",
            "at-reka-icon-button",
            props.classNames.rowActionsTrigger,
          ],
          "aria-label": props.label,
        },
        { default: () => "⋮" }
      );
    const menu = () =>
      h(DropdownMenuRoot, null, {
        default: () => [
          trigger(),
          h(DropdownMenuPortal, null, { default: content }),
        ],
      });
    return rekaTarget(
      Primitive,
      {
        as: "div",
        ref: (element: Element | null) => {
          root = element;
        },
        "data-adapttable-part": "row-actions-menu",
        class: props.classNames.rowActionsMenu,
        onPointerdown: (event: PointerEvent) => event.stopPropagation(),
        onClick: (event: MouseEvent) => event.stopPropagation(),
      },
      { default: menu }
    );
  },
  ["controls", "layout", "label", "classNames"]
);
