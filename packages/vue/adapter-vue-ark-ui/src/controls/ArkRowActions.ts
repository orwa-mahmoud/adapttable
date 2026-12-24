import type { RowActionControl } from "@adapttable/vue";
import {
  isDangerColor,
  rowActionContent,
  rowActionIconOnly,
  type RowActionsLayout,
  withProps,
} from "@adapttable/vue/adapter";
import { MenuRoot, MenuTrigger } from "@ark-ui/vue";
import { ark } from "@ark-ui/vue/factory";
import {
  defineComponent,
  Fragment,
  h,
  mergeProps,
  shallowRef,
  type VNodeChild,
} from "vue";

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
  readonly rowActionsList?: string;
  readonly rowActionsMenu?: string;
  readonly rowActionsTrigger?: string;
}

/**
 * A row's menu: Ark's root and trigger, and its list from the first sign
 * that the menu is wanted (the pointer or focus reaching it, a press or a
 * key). A row whose menu nobody went near holds no positioner, no list and
 * no portal.
 */
const ArkRowMenu = /* @__PURE__ */ defineComponent(
  (props: {
    readonly label: string;
    readonly classNames: ActionClassNames;
    readonly items: () => VNodeChild;
  }) => {
    const wanted = shallowRef(false);
    const want = () => {
      wanted.value = true;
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
        { ...MENU_PRESENCE, positioning: MENU_POSITIONING, onOpenChange: want },
        {
          default: () => [
            trigger(),
            wanted.value
              ? arkMenuContent(
                  {
                    "aria-label": props.label,
                    "data-adapttable-part": "row-actions-list",
                    class: props.classNames.rowActionsList,
                  },
                  props.items
                )
              : null,
          ],
        }
      );
    return () =>
      arkTarget(
        ark.div,
        {
          "data-adapttable-part": "row-actions-menu",
          class: props.classNames.rowActionsMenu,
          onPointerenter: want,
          onFocusin: want,
          onPointerdownCapture: want,
          onClickCapture: want,
          onKeydownCapture: want,
          onPointerdown: (event: PointerEvent) => event.stopPropagation(),
          onClick: (event: MouseEvent) => event.stopPropagation(),
        },
        { default: menu }
      );
  },
  { name: "ArkRowMenu", props: ["label", "classNames", "items"] }
);

/** What a menu entry shows: the action's icon, when it has one, and its label. */
function menuContent<TRow>(action: RowActionControl<TRow>): VNodeChild[] {
  if (!rowActionIconOnly(action)) return [action.label];
  return [
    h("span", { class: "adapttable-ark-ui-menu-item-label" }, [
      h("span", { "aria-hidden": "true" }, [rowActionContent(action)]),
      action.label,
    ]),
  ];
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
        {
          ...attrs,
          value: action.key,
          disabled,
          "data-danger": isDangerColor(action.action.color) ? "" : undefined,
        },
        () => menuContent(action)
      );
    };
    return h(ArkRowMenu, {
      label: props.label,
      classNames: props.classNames,
      items: () => props.controls.map(item),
    });
  },
  ["controls", "layout", "label", "classNames"]
);
