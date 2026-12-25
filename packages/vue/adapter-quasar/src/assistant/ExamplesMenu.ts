import {
  ASSISTANT_MENU_PROPS,
  type TableAssistantMenuProps,
  useShortcutsList,
} from "@adapttable/vue/adapter";
import { QItem, QItemLabel, QItemSection, QList, QMenu } from "quasar";
import { defineComponent, h, shallowRef } from "vue";

import QuasarButton from "../controls/QuasarButton.vue";

/** One shortcut as a menu item: its icon, title and optional description. */
function shortcut(
  item: TableAssistantMenuProps["items"][number],
  choose: (id: string) => void
) {
  const sections = () => [
    item.icon ? h(QItemSection, { avatar: true }, () => item.icon) : null,
    h(QItemSection, {}, () => [
      h(QItemLabel, {}, () => item.title),
      item.description
        ? h(QItemLabel, { caption: true }, () => item.description)
        : null,
    ]),
  ];
  return h(
    QItem,
    {
      key: item.id,
      clickable: true,
      role: "menuitem",
      tabindex: -1,
      "data-adapttable-part": item.part,
      class: "adapttable-quasar-assistant-shortcut",
      onClick: () => choose(item.id),
    },
    sections
  );
}

/**
 * The assistant's shortcuts in a Quasar menu under its trigger. The shared
 * menu navigation moves focus; Escape and Tab close the menu and Escape
 * returns focus to the trigger.
 */
export const QuasarExamplesMenu = defineComponent(
  (props: TableAssistantMenuProps) => {
    const list = shallowRef<InstanceType<typeof QList> | null>(null);
    const { open, setTrigger, keydown, draw } = useShortcutsList(props);
    const focusFirst = () => {
      const root: unknown = list.value?.$el;
      if (open.value && root instanceof HTMLElement)
        root
          .querySelector<HTMLElement>('[role="menuitem"]')
          ?.focus({ preventScroll: true });
    };
    return () => {
      const choose = draw();
      if (!choose) return null;
      const items = props.items.map((item) => shortcut(item, choose));
      const menu = h(
        QMenu,
        {
          modelValue: open.value,
          noFocus: true,
          noRefocus: true,
          transitionDuration: 0,
          class: "adapttable-quasar-assistant-menu",
          style: { maxHeight: props.maxHeight },
          "onUpdate:modelValue": (value: boolean) => {
            if (draw() && !props.disabled) open.value = value;
          },
          onShow: focusFirst,
        },
        () =>
          h(
            QList,
            {
              ref: list,
              role: "menu",
              "aria-label": props.label,
              onKeydown: keydown,
            },
            () => items
          )
      );
      return h(
        QuasarButton,
        {
          attrs: {
            ref: setTrigger,
            disabled: props.disabled,
            "aria-label": props.label,
            "aria-haspopup": "menu",
            "aria-expanded": open.value,
            title: props.label,
            class: props.className,
            "data-adapttable-part": props.part,
          },
        },
        () => [props.icon ?? props.label, menu]
      );
    };
  },
  {
    name: "QuasarExamplesMenu",
    props: ASSISTANT_MENU_PROPS,
  }
);
