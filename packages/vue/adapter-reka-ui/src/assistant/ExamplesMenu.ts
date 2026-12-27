import {
  ASSISTANT_MENU_PROPS,
  type TableAssistantMenuProps,
  useShortcutsMenu,
} from "@adapttable/vue/adapter";
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from "reka-ui";
import { defineComponent, h } from "vue";

import { rekaPortal } from "../controls/portal";

export const RekaExamplesMenu = defineComponent(
  (props: TableAssistantMenuProps) => {
    const { open, draw } = useShortcutsMenu(props);
    return () => {
      const current = draw() ?? (() => false);
      const items = props.items.map((item) =>
        h(
          DropdownMenuItem,
          {
            key: item.id,
            class: "at-reka-menu-item",
            "data-adapttable-part": item.part,
            onSelect: () => {
              if (current() && props.items.includes(item))
                props.onSelect(item.id);
            },
          },
          {
            default: () => [
              item.icon,
              h("span", [
                h("strong", item.title),
                item.description ? h("small", item.description) : null,
              ]),
            ],
          }
        )
      );
      const content = () =>
        h(
          DropdownMenuContent,
          {
            class: "at-reka-menu",
            "aria-label": props.label,
            sideOffset: 5,
            style: { maxBlockSize: props.maxHeight, overflowY: "auto" },
            onCloseAutoFocus: (event: Event) => {
              if (!draw()) event.preventDefault();
            },
          },
          { default: () => items }
        );
      const portal = () => rekaPortal(DropdownMenuPortal, content);
      return h(
        DropdownMenuRoot,
        {
          open: open.value,
          "onUpdate:open": (value: boolean) => {
            if (current()) open.value = value;
          },
        },
        {
          default: () => [
            h(
              DropdownMenuTrigger,
              {
                class: ["at-reka-button", props.className],
                disabled: props.disabled,
                "aria-label": props.label,
                title: props.label,
                "data-adapttable-part": props.part,
              },
              { default: () => [props.icon ?? props.label] }
            ),
            portal(),
          ],
        }
      );
    };
  },
  {
    name: "RekaExamplesMenu",
    props: ASSISTANT_MENU_PROPS,
  }
);
