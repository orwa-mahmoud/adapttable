import {
  ASSISTANT_MENU_PROPS,
  assistantExampleIds,
  scheduleTick,
  type TableAssistantMenuProps,
  useShortcutsList,
} from "@adapttable/vue/adapter";
import { defineComponent, h, shallowRef } from "vue";
import {
  VList,
  VListItem,
  VListItemSubtitle,
  VListItemTitle,
} from "vuetify/components/VList";
import { VMenu } from "vuetify/components/VMenu";

import { vuetifyButton } from "../controls";

/** One shortcut as a menu item: its icon, title and optional description. */
function shortcut(
  item: TableAssistantMenuProps["items"][number],
  choose: (id: string) => void
) {
  return h(
    VListItem,
    {
      key: item.id,
      link: true,
      role: "menuitem",
      tabindex: -1,
      "data-adapttable-part": item.part,
      class: "adapttable-vuetify-assistant-shortcut",
      onClick: () => choose(item.id),
    },
    {
      prepend: item.icon ? () => item.icon : undefined,
      default: () => [
        h(VListItemTitle, {}, () => item.title),
        item.description
          ? h(VListItemSubtitle, {}, () => item.description)
          : null,
      ],
    }
  );
}

/**
 * The assistant's shortcuts in a Vuetify menu under its trigger. The shared
 * menu navigation moves focus ahead of VList's own keys; Escape and Tab close
 * the menu and Escape returns focus to the trigger.
 */
export const VuetifyExamplesMenu = defineComponent(
  (props: TableAssistantMenuProps) => {
    const list = shallowRef<InstanceType<typeof VList> | null>(null);
    const { open, trigger, setTrigger, toggle, close, keydown, draw } =
      useShortcutsList(props, () => {
        scheduleTick(() => {
          const root: unknown = list.value?.$el;
          if (open.value && root instanceof HTMLElement)
            root
              .querySelector<HTMLElement>('[role="menuitem"]')
              ?.focus({ preventScroll: true });
        });
      });
    return () => {
      const choose = draw();
      if (!choose) return null;
      const items = props.items.map((item) => shortcut(item, choose));
      return [
        vuetifyButton(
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
        h(
          VMenu,
          {
            key: assistantExampleIds(props.items),
            modelValue: open.value,
            activator: trigger.value ?? undefined,
            openOnClick: false,
            transition: false,
            maxHeight: props.maxHeight,
            "onUpdate:modelValue": (value: boolean) => {
              if (!value) close(false);
            },
          },
          () =>
            h(
              VList,
              {
                ref: list,
                role: "menu",
                "aria-label": props.label,
                density: "compact",
                class: "adapttable-vuetify-assistant-menu",
                onKeydownCapture: keydown,
              },
              () => items
            )
        ),
      ];
    };
  },
  {
    name: "VuetifyExamplesMenu",
    props: ASSISTANT_MENU_PROPS,
  }
);
