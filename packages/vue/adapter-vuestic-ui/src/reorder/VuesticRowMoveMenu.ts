import {
  type RowMoveMenuSlotProps,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { defineComponent, h, type PropType, useId, watch } from "vue";
import { VaSelect } from "vuestic-ui";

import { vuesticButton } from "../controls/button";
import { useSelectControl } from "../controls/selectControl";
import { LAYER_CLASS } from "../overlays/layer";
import { VuesticDialog } from "../overlays/VuesticDialog";

/** The shared controller owns target selection and pending confirmation. */
export const VuesticRowMoveMenu = defineComponent(
  (props: RowMoveMenuSlotProps) => {
    const active = useScopeActivity();
    let lifetime = 0;
    watch(active, () => lifetime++, { flush: "sync" });
    const description = `adapttable-row-move-${useId()}`;
    let names: ReadonlyMap<string, string | undefined> = new Map();
    const select = useSelectControl({
      disabled: () => props.items.every((item) => item.disabled),
      teleported: () => false,
      appendTo: () => undefined,
      onVisibleChange: () => undefined,
      // The list is the menu's content; each option is one of its items.
      onListOpen: (content) => {
        content.dataset.adapttablePart = "row-move-menu-content";
        for (const option of content.querySelectorAll<HTMLElement>(
          '[role="option"]'
        )) {
          option.dataset.adapttablePart = "row-move-menu-item";
          const reason = names.get(option.textContent?.trim() ?? "");
          if (reason) option.title = reason;
        }
      },
    });
    return () => {
      const live = active.value;
      const ticket = lifetime;
      const items = props.items;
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
      names = new Map(items.map((item) => [item.label, item.disabledReason]));
      /** Vuestic UI's select props and listeners, which its types only partly declare. */
      const bindings: Record<string, unknown> = {
        ref: select.setControl,
        modelValue: undefined,
        placeholder: props.label,
        "aria-label": props.label,
        "data-adapttable-part": "row-move-menu-trigger",
        disabled: items.every((item) => item.disabled),
        options: items.map((item) => ({
          value: item.id,
          text: item.label,
          disabled: item.disabled === true,
        })),
        valueBy: "value",
        isOpen: select.open.value,
        teleport: select.target.value,
        contentClass: LAYER_CLASS,
        onKeydownCapture: select.keydown,
        "onUpdate:isOpen": select.visibleChange,
        "onUpdate:modelValue": (value: unknown) => {
          select.visibleChange(false);
          if (!isCurrent()) return;
          const item = items.find((entry) => entry.id === value);
          if (item && !item.disabled) item.onSelect();
        },
      };
      return h("span", { "data-adapttable-part": "row-move-menu" }, [
        h(VaSelect, bindings),
        owner
          ? h(
              VuesticDialog,
              {
                open: active.value,
                title: owner.title,
                part: "row-move-confirmation",
                width: "min(28rem, calc(100vw - 2rem))",
                describedBy: description,
                onDismiss: () => finish("onCancel"),
                footer: [
                  vuesticButton(
                    {
                      type: "button",
                      text: true,
                      "data-adapttable-part": "row-move-cancel",
                      onClick: () => finish("onCancel"),
                    },
                    owner.cancelLabel
                  ),
                  vuesticButton(
                    {
                      type: "button",
                      tone: "primary",
                      "data-adapttable-part": "row-move-confirm",
                      onClick: () => finish("onConfirm"),
                    },
                    owner.confirmLabel
                  ),
                ],
              },
              {
                default: () => h("p", { id: description }, owner.description),
              }
            )
          : null,
      ]);
    };
  },
  {
    name: "VuesticRowMoveMenu",
    props: {
      label: { type: String as PropType<RowMoveMenuSlotProps["label"]> },
      items: { type: Array as PropType<RowMoveMenuSlotProps["items"]> },
      confirmation: {
        type: Object as PropType<RowMoveMenuSlotProps["confirmation"]>,
      },
    },
  }
);
