import {
  ASSISTANT_MENU_PROPS,
  type TableAssistantMenuProps,
  useShortcutsList,
} from "@adapttable/vue/adapter";
import UPopover from "@nuxt/ui/components/Popover.vue";
import { defineComponent, h } from "vue";

import NuxtButton from "../controls/NuxtButton.vue";

/** One shortcut as a menu item: its icon, title and optional description. */
function shortcut(
  item: TableAssistantMenuProps["items"][number],
  choose: (id: string) => void
) {
  return h(
    NuxtButton,
    {
      key: item.id,
      variant: "ghost",
      block: true,
      attrs: {
        role: "menuitem",
        tabindex: -1,
        "data-adapttable-part": item.part,
        class: "adapttable-nuxt-assistant-shortcut",
        onClick: () => choose(item.id),
      },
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

const focusFirst = (event: Event) => {
  event.preventDefault();
  const panel = event.target;
  if (panel instanceof HTMLElement)
    panel
      .querySelector<HTMLElement>('[role="menuitem"]')
      ?.focus({ preventScroll: true });
};
const keepFocus = (event: Event) => {
  event.preventDefault();
};

/**
 * The assistant's shortcuts in a Nuxt UI popover menu under its trigger.
 * The shared menu navigation moves focus; Escape and Tab close the menu and
 * Escape returns focus to the trigger.
 */
export const NuxtExamplesMenu = defineComponent(
  (props: TableAssistantMenuProps) => {
    const { open, trigger, setTrigger, toggle, close, keydown, draw } =
      useShortcutsList(props);
    const outside = (event: CustomEvent<{ originalEvent: Event }>) => {
      const target = event.detail.originalEvent.target;
      // The trigger owns its own toggle.
      if (target instanceof Node && trigger.value?.contains(target))
        event.preventDefault();
    };
    return () => {
      const choose = draw();
      if (!choose) return null;
      const items = props.items.map((item) => shortcut(item, choose));
      // Reka names its popover content a dialog; the menu is the list inside.
      const content = {
        "aria-label": props.label,
        side: "top",
        align: "start",
        onOpenAutoFocus: focusFirst,
        onCloseAutoFocus: keepFocus,
        onInteractOutside: outside,
      } as const;
      return [
        h(
          NuxtButton,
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
              onClick: toggle,
            },
          },
          () => [props.icon ?? props.label]
        ),
        h(
          UPopover,
          {
            open: open.value,
            reference: trigger.value ?? undefined,
            content,
            ui: { content: "adapttable-nuxt-assistant-menu" },
            "onUpdate:open": (next: boolean) => {
              if (!next) close(false);
            },
          },
          {
            content: () =>
              h(
                "div",
                {
                  role: "menu",
                  "aria-label": props.label,
                  class: "adapttable-nuxt-assistant-menu-items",
                  style: { maxHeight: props.maxHeight },
                  onKeydown: keydown,
                },
                items
              ),
          }
        ),
      ];
    };
  },
  {
    name: "NuxtExamplesMenu",
    props: ASSISTANT_MENU_PROPS,
  }
);
