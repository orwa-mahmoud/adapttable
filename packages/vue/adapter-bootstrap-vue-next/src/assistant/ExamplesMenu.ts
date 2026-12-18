import {
  scheduleTick,
  type TableAssistantMenuProps,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { BDropdown, BDropdownItemButton } from "bootstrap-vue-next";
import {
  defineComponent,
  h,
  onScopeDispose,
  type PropType,
  shallowRef,
  useId,
  watch,
} from "vue";

import {
  focusFirstItem,
  menuElement,
  menuKeys,
} from "../controls/menuKeyboard";
import { type ShowRequest, useKitRelease } from "../overlays/kitRelease";

type Example = TableAssistantMenuProps["items"][number];

/**
 * One shortcut. `listed` runs once the list holding it is on the page, so the
 * list's keys are the table's from then on; `choose` decides whether the
 * shortcut still counts.
 */
function exampleItem(
  item: Example,
  listed: () => void,
  choose: (itemId: string) => void
) {
  return h(
    BDropdownItemButton,
    {
      key: item.id,
      // The kit names its item button a menu; an item of a menu is a menuitem.
      role: "menuitem",
      "data-adapttable-part": item.part,
      onVnodeMounted: listed,
      onClick: () => choose(item.id),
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
  );
}

/** The assistant's shortcuts in a BootstrapVue Next dropdown under its trigger. */
export const BvnExamplesMenu = defineComponent(
  (props: TableAssistantMenuProps) => {
    const active = useScopeActivity();
    const id = useId();
    const host = shallowRef<HTMLElement | null>(null);
    const open = shallowRef(false);
    let generation = 0;
    const keys = menuKeys();
    onScopeDispose(keys.release);
    const release = useKitRelease();
    watch(
      [active, () => props.disabled, () => props.items, () => props.onSelect],
      () => {
        generation++;
        open.value = false;
      },
      { flush: "sync" }
    );
    const trigger = () =>
      host.value?.querySelector<HTMLElement>(".dropdown-toggle") ?? null;
    // The menu closes on Escape and hands focus back to its trigger, so an
    // Escape inside it never reaches the surface around the trigger.
    const dismiss = () => {
      open.value = false;
      trigger()?.focus({ preventScroll: true });
    };
    const ownMenu = (): HTMLElement | null => {
      const menu = menuElement(host.value?.ownerDocument, id);
      if (!menu || !open.value) return null;
      menu.setAttribute("aria-label", props.label);
      if (props.maxHeight) menu.style.maxHeight = props.maxHeight;
      keys.take(menu, dismiss);
      return menu;
    };
    const listed = () =>
      scheduleTick(() => {
        ownMenu();
      });
    return () => {
      if (!active.value) return null;
      const ticket = generation;
      const current = () =>
        active.value && !props.disabled && ticket === generation;
      const choose = (itemId: string) => {
        open.value = false;
        if (current() && props.items.some((item) => item.id === itemId))
          props.onSelect(itemId);
      };
      return h("span", { ref: host, style: { display: "contents" } }, [
        h(
          BDropdown,
          {
            id,
            modelValue:
              open.value && !props.disabled && !release.releasing.value,
            "onUpdate:modelValue": (value: boolean) => {
              open.value = value;
            },
            disabled: props.disabled,
            ariaLabel: props.label,
            variant: "outline-secondary",
            size: "sm",
            noCaret: true,
            lazy: true,
            unmountLazy: true,
            // Fixed, so the sheet's scrolling never clips the list, and
            // inside the sheet, so the sheet's focus trap lets focus in.
            strategy: "fixed",
            boundary: "viewport",
            toggleClass: props.className,
            toggleAttrs: {
              title: props.label,
              "data-adapttable-part": props.part,
              onKeydown: (event: KeyboardEvent) => {
                if (!open.value || event.key !== "Escape" || event.isComposing)
                  return;
                event.preventDefault();
                event.stopPropagation();
                dismiss();
              },
            },
            // The list may first exist at `shown` when the keyboard opened
            // it, so both moments prepare it and take its keys, once.
            onShow: (event: ShowRequest) => {
              if (
                release.show(event, () => {
                  open.value = true;
                })
              )
                return;
              scheduleTick(() => {
                ownMenu();
              });
            },
            onShown: () => {
              const menu = ownMenu();
              if (menu) focusFirstItem(menu);
            },
            onHidden: () => {
              keys.release();
              release.hidden();
            },
            onHide: release.hide,
          },
          {
            "button-content": () => [props.icon ?? props.label],
            default: () =>
              props.items.map((item) => exampleItem(item, listed, choose)),
          }
        ),
      ]);
    };
  },
  {
    name: "BvnExamplesMenu",
    props: {
      label: { type: String as PropType<TableAssistantMenuProps["label"]> },
      part: { type: String as PropType<TableAssistantMenuProps["part"]> },
      className: {
        type: String as PropType<TableAssistantMenuProps["className"]>,
      },
      icon: {
        type: [String, Number, Boolean, Array, Object] as PropType<
          TableAssistantMenuProps["icon"]
        >,
        default: undefined,
      },
      disabled: {
        type: Boolean as PropType<TableAssistantMenuProps["disabled"]>,
        default: undefined,
      },
      items: { type: Array as PropType<TableAssistantMenuProps["items"]> },
      onSelect: {
        type: Function as PropType<TableAssistantMenuProps["onSelect"]>,
      },
      maxHeight: {
        type: String as PropType<TableAssistantMenuProps["maxHeight"]>,
      },
    },
  }
);
