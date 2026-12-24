import {
  type RowMoveMenuSlotProps,
  useRowMoveFrame,
} from "@adapttable/vue/adapter";
import {
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger,
  useDirection,
} from "reka-ui";
import { defineComponent, h } from "vue";

import { rekaButton } from "../controls/basic";
import { rekaPortal } from "../controls/portal";
import { rekaTarget } from "../controls/target";

export const RekaMoveMenu = defineComponent(
  (props: RowMoveMenuSlotProps) => {
    const dir = useDirection();
    const frame = useRowMoveFrame(
      { menu: DropdownMenuRoot, dialog: AlertDialogRoot },
      props
    );
    return () =>
      frame.draw(({ confirmation, finish, select, ...draw }) => {
        const button = (confirm: boolean) =>
          confirm
            ? rekaButton(
                {
                  "data-adapttable-part": "row-move-confirm",
                  onClick: () => finish("onConfirm"),
                },
                confirmation?.confirmLabel
              )
            : h(
                AlertDialogCancel,
                {
                  class: "at-reka-button",
                  "data-adapttable-part": "row-move-cancel",
                },
                { default: () => confirmation?.cancelLabel }
              );
        const menuItems = props.items.map((item) =>
          h(
            DropdownMenuItem,
            {
              key: item.id,
              disabled: item.disabled,
              title: item.disabledReason,
              class: "at-reka-menu-item",
              "data-adapttable-part": "row-move-menu-item",
              onSelect: () => select(item),
            },
            { default: () => item.label }
          )
        );
        const menuContent = () =>
          h(
            DropdownMenuContent,
            {
              class: "at-reka-menu",
              "data-adapttable-part": "row-move-menu-content",
              "aria-label": props.label,
              sideOffset: 5,
              onCloseAutoFocus: draw.onMenuClosed,
            },
            { default: () => menuItems }
          );
        const menuChildren = () => [
          rekaTarget(
            DropdownMenuTrigger,
            {
              ref: frame.setTrigger,
              class: "at-reka-button",
              "data-adapttable-part": "row-move-menu-trigger",
              "aria-label": props.label,
            },
            { default: () => props.label }
          ),
          rekaPortal(DropdownMenuPortal, menuContent),
        ];
        const confirmChildren = [
          h(AlertDialogTitle, null, { default: () => confirmation?.title }),
          h(AlertDialogDescription, null, {
            default: () => confirmation?.description,
          }),
          h("div", { class: "at-reka-dialog-actions" }, [
            button(false),
            button(true),
          ]),
        ];
        const confirmContent = () =>
          h(
            AlertDialogContent,
            {
              dir: dir.value,
              class: ["at-reka-surface", "at-reka-confirm-dialog"],
              "data-adapttable-part": "row-move-confirmation",
              onCloseAutoFocus: draw.onDialogClosed,
            },
            { default: () => confirmChildren }
          );
        const confirmPortal = () =>
          rekaPortal(AlertDialogPortal, () => [
            h(AlertDialogOverlay, { class: "at-reka-backdrop" }),
            confirmContent(),
          ]);
        return { menu: menuChildren, dialog: confirmPortal };
      });
  },
  {
    name: "RekaMoveMenu",
    props: ["label", "items", "confirmation"],
  }
);
