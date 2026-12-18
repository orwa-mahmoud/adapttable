import {
  type RowMoveMenuSlotProps,
  scheduleTick,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { BDropdown, BDropdownItemButton, BModal } from "bootstrap-vue-next";
import {
  defineComponent,
  h,
  type PropType,
  shallowRef,
  useId,
  watch,
} from "vue";

import { bvnButton } from "../controls/button";
import { menuElement } from "../controls/menuKeyboard";

interface HideRequest {
  readonly trigger?: string | null;
  preventDefault(): void;
}

type Destination = RowMoveMenuSlotProps["items"][number];

/**
 * One destination. `listed` runs once the list holding it is on the page;
 * `isCurrent` decides whether a choice still counts.
 */
function destinationItem(
  item: Destination,
  listed: () => void,
  isCurrent: () => boolean
) {
  return h(
    BDropdownItemButton,
    {
      key: item.id,
      // The kit names its item button a menu; an item of a menu is a menuitem.
      role: "menuitem",
      disabled: item.disabled,
      title: item.disabledReason,
      "data-adapttable-part": "row-move-menu-item",
      onVnodeMounted: listed,
      onClick: () => {
        if (isCurrent() && !item.disabled) item.onSelect();
      },
    },
    { default: () => item.label }
  );
}

/** The shared controller owns target selection and pending confirmation. */
export const BvnRowMoveMenu = defineComponent(
  (props: RowMoveMenuSlotProps) => {
    const active = useScopeActivity();
    let lifetime = 0;
    watch(active, () => lifetime++, { flush: "sync" });
    const id = useId();
    const host = shallowRef<HTMLElement | null>(null);
    const description = `adapttable-row-move-${useId()}`;
    // The list is the menu's content; the part names it once the list holding
    // an item is on the page, whichever way the menu opened.
    const nameContent = () =>
      menuElement(host.value?.ownerDocument, id)?.setAttribute(
        "data-adapttable-part",
        "row-move-menu-content"
      );
    const listed = () => scheduleTick(nameContent);
    return () => {
      const live = active.value;
      const ticket = lifetime;
      const owner = props.confirmation;
      const isCurrent = () => live && active.value && ticket === lifetime;
      const finish = (kind: "onConfirm" | "onCancel") => {
        if (!isCurrent() || !owner) return;
        if (
          props.confirmation?.onConfirm === owner.onConfirm &&
          props.confirmation.onCancel === owner.onCancel
        )
          owner[kind]();
      };
      return h("span", { ref: host, "data-adapttable-part": "row-move-menu" }, [
        h(
          BDropdown,
          {
            id,
            text: props.label,
            variant: "outline-secondary",
            size: "sm",
            lazy: true,
            unmountLazy: true,
            // Fixed, so the scroll box that holds the row never clips the menu.
            strategy: "fixed",
            boundary: "viewport",
            disabled: props.items.every((item) => item.disabled),
            toggleAttrs: { "data-adapttable-part": "row-move-menu-trigger" },
          },
          {
            default: () =>
              props.items.map((item) =>
                destinationItem(item, listed, isCurrent)
              ),
          }
        ),
        owner
          ? h(
              BModal,
              {
                modelValue: active.value,
                title: owner.title,
                noHeaderClose: true,
                centered: true,
                // The dialog stays beside its menu, inside the table.
                teleportDisabled: true,
                "data-adapttable-part": "row-move-confirmation",
                "aria-describedby": description,
                "aria-modal": "true",
                onHide: (event: HideRequest) => {
                  if (event.trigger !== "esc" && event.trigger !== "backdrop")
                    return;
                  event.preventDefault();
                  finish("onCancel");
                },
              },
              {
                default: () => h("p", { id: description }, owner.description),
                footer: () => [
                  bvnButton(
                    {
                      type: "button",
                      "data-adapttable-part": "row-move-cancel",
                      onClick: () => finish("onCancel"),
                    },
                    owner.cancelLabel
                  ),
                  bvnButton(
                    {
                      type: "button",
                      tone: "primary",
                      "data-adapttable-part": "row-move-confirm",
                      onClick: () => finish("onConfirm"),
                    },
                    owner.confirmLabel
                  ),
                ],
              }
            )
          : null,
      ]);
    };
  },
  {
    name: "BvnRowMoveMenu",
    props: {
      label: { type: String as PropType<RowMoveMenuSlotProps["label"]> },
      items: { type: Array as PropType<RowMoveMenuSlotProps["items"]> },
      confirmation: {
        type: Object as PropType<RowMoveMenuSlotProps["confirmation"]>,
      },
    },
  }
);
