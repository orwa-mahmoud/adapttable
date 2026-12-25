import {
  ASSISTANT_MENU_PROPS,
  type TableAssistantMenuProps,
  useShortcutsMenu,
} from "@adapttable/vue/adapter";
import { MenuRoot, MenuTrigger } from "@ark-ui/vue";
import { defineComponent, h } from "vue";

import {
  arkMenuContent,
  arkMenuItem,
  MENU_POSITIONING,
  MENU_PRESENCE,
} from "../controls/menu";

type ExampleItem = TableAssistantMenuProps["items"][number];

/** One example, chosen through `select`, which decides whether it still counts. */
function exampleItem(item: ExampleItem, select: (item: ExampleItem) => void) {
  return arkMenuItem(
    {
      key: item.id,
      value: item.id,
      "data-adapttable-part": item.part,
      onSelect: () => select(item),
    },
    () => [
      item.icon,
      h("span", [
        h("strong", item.title),
        item.description ? h("small", item.description) : null,
      ]),
    ]
  );
}

export const ArkExamplesMenu = defineComponent(
  (props: TableAssistantMenuProps) => {
    const { open, draw } = useShortcutsMenu(props);
    return () => {
      const current = draw() ?? (() => false);
      const select = (item: ExampleItem) => {
        if (current() && props.items.includes(item)) props.onSelect(item.id);
      };
      const items = () => props.items.map((item) => exampleItem(item, select));
      return h(
        MenuRoot,
        {
          ...MENU_PRESENCE,
          positioning: MENU_POSITIONING,
          open: open.value,
          onOpenChange: (details: { readonly open: boolean }) => {
            if (current()) open.value = details.open;
          },
        },
        {
          default: () => [
            h(
              MenuTrigger,
              {
                class: ["adapttable-ark-ui-button", props.className],
                disabled: props.disabled,
                "aria-label": props.label,
                title: props.label,
                "data-adapttable-part": props.part,
              },
              { default: () => [props.icon ?? props.label] }
            ),
            arkMenuContent(
              {
                "aria-label": props.label,
                style: { maxBlockSize: props.maxHeight, overflowY: "auto" },
              },
              items
            ),
          ],
        }
      );
    };
  },
  {
    name: "ArkExamplesMenu",
    props: ASSISTANT_MENU_PROPS,
  }
);
