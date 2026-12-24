import {
  scheduleTick,
  type TableAssistantMenuProps,
  useFullscreenContainer,
  useShortcutsMenu,
} from "@adapttable/vue/adapter";
import { defineComponent, h } from "vue";
import { VaDropdownContent } from "vuestic-ui";

import { vuesticButton } from "../controls/button";
import { vuesticMenuItem, vuesticMenuList } from "../controls/menu";
import { focusOnOpen, handleMenuKey } from "../controls/menuKeyboard";
import { VuesticAnchoredPopover } from "../overlays/AnchoredPopover";

/** One shortcut: its icon, title and optional description. */
function menuItem(
  item: TableAssistantMenuProps["items"][number],
  choose: (id: string) => void
) {
  return vuesticMenuItem(
    {
      key: item.id,
      "data-adapttable-part": item.part,
      onClick: () => choose(item.id),
    },
    [
      item.icon,
      h("span", [
        h("strong", item.title),
        item.description ? h("small", item.description) : null,
      ]),
    ]
  );
}

/** The assistant's shortcuts in an Vuestic UI dropdown under its trigger. */
export const VuesticExamplesMenu = defineComponent(
  (props: TableAssistantMenuProps) => {
    const { open, trigger, keydown, draw } = useShortcutsMenu(props);
    const container = useFullscreenContainer();
    // One callback for every render, so the trigger's ref never toggles.
    const setTrigger = (element: HTMLElement | null) => {
      trigger.value = element;
    };
    const focusMenu = focusOnOpen(scheduleTick);
    return () => {
      const current = draw();
      if (!current) return null;
      const choose = (id: string) => {
        open.value = false;
        trigger.value?.focus({ preventScroll: true });
        if (current() && props.items.some((item) => item.id === id))
          props.onSelect(id);
      };
      const entries = props.items.map((item) => menuItem(item, choose));
      return [
        vuesticButton(
          {
            ref: setTrigger,
            type: "button",
            disabled: props.disabled,
            "aria-label": props.label,
            "aria-haspopup": "menu",
            "aria-expanded": open.value && !props.disabled,
            title: props.label,
            class: props.className,
            "data-adapttable-part": props.part,
            onClick: () => {
              if (!props.disabled) open.value = !open.value;
            },
            onKeydown: (event: KeyboardEvent) => {
              if (open.value) keydown(event);
            },
          },
          [props.icon ?? props.label]
        ),
        h(
          VuesticAnchoredPopover,
          {
            open: open.value && !props.disabled,
            anchor: trigger.value,
            container: container(),
            placement: "bottom-start",
            onOutside: () => {
              open.value = false;
            },
          },
          {
            // The list leaves the sheet so the drawer's scrolling never clips it.
            default: () =>
              h(
                VaDropdownContent,
                {
                  class: "adapttable-vuestic-ui-menu",
                  style: { maxHeight: props.maxHeight, overflow: "auto" },
                },
                {
                  default: () =>
                    vuesticMenuList(
                      {
                        // Captured on the list so an Escape from any item
                        // reaches it before the item's own handling.
                        "aria-label": props.label,
                        onKeydownCapture: keydown,
                        onKeydown: handleMenuKey,
                        ref: focusMenu,
                      },
                      entries
                    ),
                }
              ),
          }
        ),
      ];
    };
  },
  {
    name: "VuesticExamplesMenu",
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
