import {
  scheduleTick,
  type TableAssistantMenuProps,
  useFullscreenContainer,
  useShortcutsMenu,
} from "@adapttable/vue/adapter";
import { Dropdown, Menu, MenuItem } from "ant-design-vue";
import { defineComponent, h } from "vue";

import { antdButton } from "../controls/button";
import { focusOnOpen, handleMenuKey } from "../controls/menuKeyboard";
import { popupContainer } from "../controls/popupContainer";

/** One shortcut: its icon, title and optional description. */
function menuItem(item: TableAssistantMenuProps["items"][number]) {
  return h(
    MenuItem,
    { key: item.id, "data-adapttable-part": item.part },
    {
      default: () => [
        item.icon,
        h("span", [
          h("strong", item.title),
          item.description ? h("small", item.description) : null,
        ]),
      ],
    }
  );
}

/** The assistant's shortcuts in an Ant Design Vue dropdown under its trigger. */
export const AntdExamplesMenu = defineComponent(
  (props: TableAssistantMenuProps) => {
    const { open, trigger, keydown, draw } = useShortcutsMenu(props);
    const container = useFullscreenContainer();
    const focusMenu = focusOnOpen(scheduleTick);
    return () => {
      const current = draw();
      if (!current) return null;
      const choose = ({ key }: { key: string | number }) => {
        open.value = false;
        const id = String(key);
        if (current() && props.items.some((item) => item.id === id))
          props.onSelect(id);
      };
      return h(
        Dropdown,
        {
          trigger: ["click"],
          open: open.value && !props.disabled,
          disabled: props.disabled,
          // The list leaves the sheet so the drawer's scrolling never clips it.
          getPopupContainer: popupContainer(true, container()),
          overlayStyle: { maxHeight: props.maxHeight },
          destroyPopupOnHide: true,
          onOpenChange: (value: boolean) => {
            open.value = value;
          },
        },
        {
          default: () =>
            antdButton(
              {
                ref: (element: HTMLElement | null) => {
                  trigger.value = element;
                },
                type: "button",
                disabled: props.disabled,
                "aria-label": props.label,
                title: props.label,
                class: props.className,
                "data-adapttable-part": props.part,
                onKeydown: (event: KeyboardEvent) => {
                  if (open.value) keydown(event);
                },
              },
              [props.icon ?? props.label]
            ),
          overlay: () =>
            h(
              Menu,
              {
                // Captured on the list so an Escape from any item reaches it
                // before Ant Design Vue's own handling moves focus into the list.
                "aria-label": props.label,
                selectable: false,
                onKeydownCapture: keydown,
                onKeydown: handleMenuKey,
                ref: focusMenu,
                onClick: choose,
              },
              { default: () => props.items.map(menuItem) }
            ),
        }
      );
    };
  },
  {
    name: "AntdExamplesMenu",
    props: [
      "label",
      "part",
      "className",
      "icon",
      "disabled",
      "items",
      "onSelect",
      "maxHeight",
    ],
  }
);
