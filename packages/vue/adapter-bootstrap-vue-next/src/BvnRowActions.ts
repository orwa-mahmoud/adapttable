import type { RowActionControl } from "@adapttable/vue";
import {
  type DataTableClassNames,
  eventHandlers,
  isDangerColor,
  rowActionContent,
  rowActionIconOnly,
  type RowActionsLayout,
  scheduleTick,
  withProps,
} from "@adapttable/vue/adapter";
import { BDropdown, BDropdownItemButton } from "bootstrap-vue-next";
import {
  createVNode,
  defineComponent,
  Fragment,
  h,
  mergeProps,
  onScopeDispose,
  shallowRef,
  useId,
  type VNode,
} from "vue";

import { bvnButton } from "./controls/button";
import { focusFirstItem, menuElement, menuKeys } from "./controls/menuKeyboard";
import { type ShowRequest, useKitRelease } from "./overlays/kitRelease";

interface BvnRowActionsProps<TRow> {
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
} satisfies Record<keyof BvnRowActionsProps<unknown>, unknown>;

const TRIGGER = '[data-adapttable-part="row-actions-trigger"]';

const BvnRowActionsPresentation = defineComponent(
  (props: BvnRowActionsProps<unknown>) => {
    const id = useId();
    const host = shallowRef<HTMLElement | null>(null);
    const open = shallowRef(false);
    const keys = menuKeys();
    onScopeDispose(keys.release);
    const release = useKitRelease();
    const trigger = () => host.value?.querySelector<HTMLElement>(TRIGGER);
    const returnToTrigger = () => {
      const button = trigger();
      if (button?.isConnected) button.focus({ preventScroll: true });
    };
    const close = () => {
      open.value = false;
    };
    const ownKeys = (): HTMLElement | null => {
      const menu = menuElement(host.value?.ownerDocument, id);
      if (!menu) return null;
      // The kit's list takes a class but no attributes.
      menu.dataset.adapttablePart = "row-actions-list";
      if (!open.value) return null;
      keys.take(menu, () => {
        close();
        returnToTrigger();
      });
      return menu;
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
      const { onClick, class: className, ...rest } = attrs(action);
      const handlers = eventHandlers<MouseEvent>(onClick);
      return h(
        BDropdownItemButton,
        {
          ...rest,
          type: undefined,
          variant: isDangerColor(action.action.color) ? "danger" : null,
          // The kit names its item button a menu; an item of a menu is a
          // menuitem.
          role: "menuitem",
          buttonClass: className,
          // Once the list holding the item is on the page, its keys are the
          // table's.
          onVnodeMounted: () =>
            scheduleTick(() => {
              ownKeys();
            }),
          onClick: (event: MouseEvent) => {
            // A chosen item closes its menu before the action opens anything else.
            close();
            returnToTrigger();
            for (const handler of handlers) handler(event);
          },
        },
        {
          default: () => [
            rowActionIconOnly(action)
              ? h("span", { class: "me-2", "aria-hidden": "true" }, [
                  rowActionContent(action),
                ])
              : null,
            action.label,
          ],
        }
      );
    };
    return () => {
      if (props.layout !== "menu" || props.controls.length === 0)
        return h(
          Fragment,
          null,
          props.controls.map((action) =>
            bvnButton(attrs(action), rowActionContent(action))
          )
        );
      return h(
        "span",
        {
          ref: host,
          "data-adapttable-part": "row-actions-menu",
          class: props.classNames.rowActionsMenu,
          onPointerdown: (event: PointerEvent) => event.stopPropagation(),
        },
        [
          h(
            BDropdown,
            {
              id,
              modelValue: open.value && !release.releasing.value,
              "onUpdate:modelValue": (value: boolean) => {
                open.value = value;
              },
              text: "⋮",
              ariaLabel: props.label,
              variant: "outline-secondary",
              size: "sm",
              noCaret: true,
              lazy: true,
              unmountLazy: true,
              placement: "bottom-end",
              // Fixed, so the scroll box that holds the row never clips the menu.
              strategy: "fixed",
              boundary: "viewport",
              menuClass: props.classNames.rowActionsList,
              toggleClass: props.classNames.rowActionsTrigger,
              toggleAttrs: {
                "data-adapttable-part": "row-actions-trigger",
                onClick: (event: MouseEvent) => event.stopPropagation(),
              },
              // The list may first exist at `shown` when the keyboard opened
              // it, so both moments try to take its keys, once.
              onShow: (event: ShowRequest) => {
                if (
                  release.show(event, () => {
                    open.value = true;
                  })
                )
                  return;
                scheduleTick(() => {
                  ownKeys();
                });
              },
              onShown: () => {
                const menu = ownKeys();
                if (menu) focusFirstItem(menu);
              },
              onHidden: () => {
                keys.release();
                release.hidden();
              },
              onHide: release.hide,
            },
            { default: () => props.controls.map(menuItem) }
          ),
        ]
      );
    };
  },
  { name: "BvnRowActionsPresentation", props: actionProps }
);

/** A menu returns focus to its native trigger before an action opens another surface. */
export const BvnRowActions = /* @__PURE__ */ withProps(function BvnRowActions<
  TRow,
>(props: BvnRowActionsProps<TRow>): VNode {
  return createVNode(BvnRowActionsPresentation, { ...props });
}, actionProps);
