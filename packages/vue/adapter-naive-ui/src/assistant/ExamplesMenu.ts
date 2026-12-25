import {
  ASSISTANT_MENU_PROPS,
  scheduleTick,
  type TableAssistantMenuProps,
  useShortcutsList,
} from "@adapttable/vue/adapter";
import { NCard, NPopover } from "naive-ui";
import {
  type ComponentPublicInstance,
  defineComponent,
  h,
  type ShallowRef,
  shallowRef,
} from "vue";

import { naiveButton } from "../controls/button";
import { htmlRoot } from "../controls/elementTarget";

/** One shortcut as a menu item: its icon, title and optional description. */
function shortcut(
  item: TableAssistantMenuProps["items"][number],
  choose: (id: string) => void
) {
  return naiveButton(
    {
      key: item.id,
      role: "menuitem",
      tabindex: -1,
      "data-adapttable-part": item.part,
      class: "adapttable-naive-assistant-shortcut",
      onClick: () => choose(item.id),
    },
    [
      item.icon,
      h("span", [
        h("strong", item.title),
        item.description ? h("small", item.description) : null,
      ]),
    ],
    { text: true }
  );
}

/** The open menu: a Naive UI card holding one menu item per shortcut. */
function menuCard(
  props: TableAssistantMenuProps,
  card: ShallowRef<ComponentPublicInstance | null>,
  keydown: (event: KeyboardEvent) => void,
  choose: (id: string) => void
) {
  const items = props.items.map((item) => shortcut(item, choose));
  return h(
    NCard,
    {
      ref: card,
      size: "small",
      role: "menu",
      "aria-label": props.label,
      class: "adapttable-naive-assistant-menu",
      contentStyle: { display: "flex", flexDirection: "column", gap: "4px" },
      style: { maxHeight: props.maxHeight, overflowY: "auto" },
      onKeydown: keydown,
    },
    { default: () => items }
  );
}

/**
 * The assistant's shortcuts in a Naive UI popover menu under its trigger.
 * The shared menu navigation moves focus; Escape and Tab close the menu and
 * Escape returns focus to the trigger.
 */
export const NaiveExamplesMenu = defineComponent(
  (props: TableAssistantMenuProps) => {
    const card = shallowRef<ComponentPublicInstance | null>(null);
    const { open, trigger, setTrigger, toggle, close, keydown, draw } =
      useShortcutsList(props, () => {
        scheduleTick(() => {
          const panel = card.value ? htmlRoot(card.value) : null;
          panel
            ?.querySelector<HTMLElement>('[role="menuitem"]')
            ?.focus({ preventScroll: true });
        });
      });
    return () => {
      const choose = draw();
      if (!choose) return null;
      return h(
        NPopover,
        {
          trigger: "manual",
          show: open.value,
          placement: "bottom-start",
          showArrow: false,
          raw: true,
          onClickoutside: (event: MouseEvent) => {
            if (
              event.target instanceof Node &&
              trigger.value?.contains(event.target)
            )
              return;
            close(false);
          },
        },
        {
          trigger: () =>
            naiveButton(
              {
                ref: setTrigger,
                disabled: props.disabled,
                "aria-label": props.label,
                "aria-haspopup": "menu",
                "aria-expanded": open.value,
                title: props.label,
                class: props.className,
                "data-adapttable-part": props.part,
                onClick: toggle,
              },
              [props.icon ?? props.label]
            ),
          default: () => menuCard(props, card, keydown, choose),
        }
      );
    };
  },
  {
    name: "NaiveExamplesMenu",
    props: ASSISTANT_MENU_PROPS,
  }
);
