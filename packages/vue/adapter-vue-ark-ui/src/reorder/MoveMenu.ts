import {
  type RowMoveMenuSlotProps,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import {
  DialogCloseTrigger,
  DialogDescription,
  DialogRoot,
  DialogTitle,
  MenuRoot,
  MenuTrigger,
} from "@ark-ui/vue";
import {
  type ComponentPublicInstance,
  defineComponent,
  h,
  type PropType,
  shallowRef,
  watch,
} from "vue";

import { arkButton } from "../controls/basic";
import { arkDialogLayer, OVERLAY_PRESENCE } from "../controls/dialog";
import {
  arkMenuContent,
  arkMenuItem,
  MENU_POSITIONING,
  MENU_PRESENCE,
} from "../controls/menu";
import { arkElement, arkTarget } from "../controls/target";

type MoveDestination = RowMoveMenuSlotProps["items"][number];

/**
 * One destination. `listed` says whether it is still one of the current
 * choices: a click that reaches a destination already removed from the list
 * is not a choice, so Ark never sees it and the menu stays open.
 */
function destinationItem(
  item: MoveDestination,
  listed: (item: MoveDestination) => boolean
) {
  return arkMenuItem(
    {
      key: item.id,
      value: item.id,
      disabled: item.disabled === true,
      title: item.disabledReason,
      "data-adapttable-part": "row-move-menu-item",
      onClickCapture: (event: MouseEvent) => {
        if (listed(item)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      onSelect: () => {
        if (listed(item) && !item.disabled) item.onSelect();
      },
    },
    () => item.label
  );
}

export const ArkMoveMenu = defineComponent(
  (props: RowMoveMenuSlotProps) => {
    const active = useScopeActivity();
    const open = shallowRef(false);
    const trigger = shallowRef<HTMLElement | null>(null);
    const cancelTarget = shallowRef<HTMLElement | null>(null);
    let generation = 0;
    watch(
      active,
      (live) => {
        generation++;
        if (!live) open.value = false;
      },
      { flush: "sync" }
    );
    const captureTrigger = (element: HTMLElement | null) => {
      trigger.value = element;
    };
    const captureCancel = (
      target: Element | ComponentPublicInstance | null
    ) => {
      cancelTarget.value = target ? arkElement(target) : null;
    };
    // The confirmation is drawn from the first move that asks on, and stays:
    // it returns focus as it closes. A row nobody moved holds no dialog.
    let asked = false;
    return () => {
      asked ||= props.confirmation !== undefined;
      const ticket = generation;
      const current = () => active.value && ticket === generation;
      const confirmation = props.confirmation;
      const cancel = () => {
        if (current() && props.confirmation === confirmation)
          confirmation?.onCancel();
      };
      const confirmButton = () =>
        arkButton(
          {
            "data-adapttable-part": "row-move-confirm",
            onClick: () => {
              if (current() && props.confirmation === confirmation)
                confirmation?.onConfirm();
            },
          },
          confirmation?.confirmLabel
        );
      const cancelButton = () =>
        h(
          DialogCloseTrigger,
          {
            ref: captureCancel,
            class: "adapttable-ark-ui-button",
            "data-adapttable-part": "row-move-cancel",
          },
          { default: () => confirmation?.cancelLabel }
        );
      const listed = (item: MoveDestination) =>
        current() && props.items.includes(item);
      const menuItems = () =>
        props.items.map((item) => destinationItem(item, listed));
      const menuChildren = () => [
        arkTarget(
          MenuTrigger,
          {
            ref: captureTrigger,
            class: "adapttable-ark-ui-button",
            "data-adapttable-part": "row-move-menu-trigger",
            "aria-label": props.label,
          },
          { default: () => props.label }
        ),
        arkMenuContent(
          {
            "data-adapttable-part": "row-move-menu-content",
            "aria-label": props.label,
          },
          menuItems
        ),
      ];
      const title = () => confirmation?.title;
      const description = () => confirmation?.description;
      const confirmLayer = () =>
        arkDialogLayer({
          content: {
            class: [
              "adapttable-ark-ui-surface",
              "adapttable-ark-ui-confirm-dialog",
            ],
            "data-adapttable-part": "row-move-confirmation",
          },
          children: () => [
            h(DialogTitle, null, { default: title }),
            h(DialogDescription, null, { default: description }),
            h("div", { class: "adapttable-ark-ui-dialog-actions" }, [
              cancelButton(),
              confirmButton(),
            ]),
          ],
        });
      return h("span", { "data-adapttable-part": "row-move-menu" }, [
        h(
          MenuRoot,
          {
            ...MENU_PRESENCE,
            positioning: MENU_POSITIONING,
            open: active.value && open.value,
            onOpenChange: (details: { readonly open: boolean }) => {
              if (current()) open.value = details.open;
            },
          },
          { default: menuChildren }
        ),
        asked
          ? h(
              DialogRoot,
              {
                ...OVERLAY_PRESENCE,
                role: "alertdialog",
                open: active.value && confirmation !== undefined,
                // An alert dialog opens on its least destructive answer.
                initialFocusEl: () => cancelTarget.value,
                // An answered confirmation returns focus to the menu that asked.
                finalFocusEl: () =>
                  current() && trigger.value?.isConnected
                    ? trigger.value
                    : null,
                onOpenChange: (details: { readonly open: boolean }) => {
                  if (!details.open) cancel();
                },
              },
              { default: confirmLayer }
            )
          : null,
      ]);
    };
  },
  {
    name: "ArkMoveMenu",
    props: {
      label: { type: String as PropType<RowMoveMenuSlotProps["label"]> },
      items: { type: Array as PropType<RowMoveMenuSlotProps["items"]> },
      confirmation: {
        type: Object as PropType<RowMoveMenuSlotProps["confirmation"]>,
      },
    },
  }
);
