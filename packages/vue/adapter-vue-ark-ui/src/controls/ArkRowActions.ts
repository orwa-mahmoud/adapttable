import type { RowActionControl } from "@adapttable/vue";
import {
  rowActionContent,
  type RowActionsLayout,
  withProps,
} from "@adapttable/vue/adapter";
import { MenuRoot, MenuTrigger } from "@ark-ui/vue";
import { ark } from "@ark-ui/vue/factory";
import { Fragment, h, mergeProps } from "vue";

import { arkButton } from "./basic";
import {
  arkMenuContent,
  arkMenuItem,
  MENU_POSITIONING,
  MENU_PRESENCE,
} from "./menu";
import { arkTarget } from "./target";

interface ActionClassNames {
  readonly actionButton?: string;
  readonly rowActionsMenu?: string;
  readonly rowActionsTrigger?: string;
}

/** Binding guards own availability; Ark owns menu navigation and dismissal. */
export const ArkRowActions = /* @__PURE__ */ withProps(
  function ArkRowActions<TRow>(props: {
    readonly controls: readonly RowActionControl<TRow>[];
    readonly layout?: RowActionsLayout;
    readonly label: string;
    readonly classNames: ActionClassNames;
  }) {
    const actionAttrs = (action: RowActionControl<TRow>) =>
      mergeProps(
        {
          key: action.key,
          class: props.classNames.actionButton,
          onClick: (event: MouseEvent) => event.stopPropagation(),
        },
        action.attrs
      );
    if (props.layout !== "menu" || props.controls.length === 0)
      return h(
        Fragment,
        null,
        props.controls.map((action) =>
          arkButton(actionAttrs(action), rowActionContent(action))
        )
      );
    const item = (action: RowActionControl<TRow>) => {
      // A menu item is not a button: its state is Ark's, not a native attribute.
      const attrs = { ...actionAttrs(action) };
      const disabled = attrs.disabled === true;
      delete attrs.disabled;
      delete attrs.type;
      return arkMenuItem(
        { ...attrs, value: action.key, disabled },
        () => action.label
      );
    };
    const trigger = () =>
      h(
        MenuTrigger,
        {
          "data-adapttable-part": "row-actions-trigger",
          class: [
            "adapttable-ark-ui-button",
            "adapttable-ark-ui-icon-button",
            props.classNames.rowActionsTrigger,
          ],
          "aria-label": props.label,
        },
        { default: () => "⋮" }
      );
    const menu = () =>
      h(
        MenuRoot,
        { ...MENU_PRESENCE, positioning: MENU_POSITIONING },
        {
          default: () => [
            trigger(),
            arkMenuContent({ "aria-label": props.label }, () =>
              props.controls.map(item)
            ),
          ],
        }
      );
    return arkTarget(
      ark.div,
      {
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
