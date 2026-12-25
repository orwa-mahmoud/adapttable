import type { Attrs } from "@adapttable/vue";
import { type SelectTicket, useSelectSession } from "@adapttable/vue/adapter";
import {
  createListCollection,
  SelectContent,
  SelectControl,
  SelectHiddenSelect,
  SelectIndicator,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPositioner,
  SelectRoot,
  SelectTrigger,
  SelectValueText,
} from "@ark-ui/vue";
import { computed, defineComponent, h, mergeProps } from "vue";

import { arkDirection, direction } from "./direction";
import { arkPortal } from "./portal";
import { arkTarget } from "./target";

export interface ArkSelectControl {
  readonly attrs: Attrs;
  readonly value: string;
  readonly options: readonly ArkSelectOption[];
  readonly onChange: (value: string) => void;
  readonly onOpenChange?: (open: boolean) => void;
}
interface ArkSelectOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

// Ark reads an empty value as no selection. Encode every value, including a real empty option.
function optionKey(value: string): string {
  return `value:${value}`;
}
const POSITIONING = { sameWidth: true, gutter: 5, overflowPadding: 8 } as const;

function renderSelect(
  control: ArkSelectControl,
  collection: ReturnType<typeof createListCollection<ArkSelectOption>>,
  state: SelectTicket
) {
  const { disabled, required, name, form, dir, ...triggerAttrs } =
    control.attrs;
  const item = (option: ArkSelectOption) =>
    h(
      SelectItem,
      {
        key: option.value,
        item: option,
        class: "adapttable-ark-ui-select-item",
      },
      {
        default: () => [
          h(SelectItemText, null, { default: () => option.label }),
          h(SelectItemIndicator, {
            class: "adapttable-ark-ui-item-check",
            "aria-hidden": true,
          }),
        ],
      }
    );
  const content = () =>
    h(
      SelectPositioner,
      { class: "adapttable-ark-ui-select-positioner" },
      {
        default: () =>
          h(
            SelectContent,
            { class: "adapttable-ark-ui-select-content" },
            { default: () => control.options.map(item) }
          ),
      }
    );
  const value = () =>
    control.options.find((option) => option.value === control.value)?.label ??
    control.value;
  const trigger = () =>
    h(SelectControl, null, {
      default: () =>
        arkTarget(
          SelectTrigger,
          mergeProps(triggerAttrs, { class: "adapttable-ark-ui-select" }),
          {
            default: () => [
              h(SelectValueText, null, { default: value }),
              h(SelectIndicator, {
                class: "adapttable-ark-ui-select-icon",
                "aria-hidden": true,
              }),
            ],
          }
        ),
    });
  const root = () =>
    h(
      SelectRoot<ArkSelectOption>,
      {
        class: "adapttable-ark-ui-select-root",
        collection,
        disabled: disabled === true,
        required: required === true,
        name: typeof name === "string" ? name : undefined,
        form: typeof form === "string" ? form : undefined,
        modelValue: [optionKey(control.value)],
        // Ark finds its trigger by id, to place the list and to give the focus
        // back; a field's trigger carries the id its label names.
        ids:
          typeof triggerAttrs.id === "string"
            ? { trigger: triggerAttrs.id }
            : undefined,
        open: state.open,
        positioning: POSITIONING,
        lazyMount: true,
        unmountOnExit: true,
        onOpenChange: (details: { open: boolean }) =>
          state.onOpenChange(details.open),
        onValueChange: (details: { items: readonly ArkSelectOption[] }) => {
          // A retained item event can outlive the select that drew it.
          if (!state.current() || !state.isOpen()) return;
          const option = details.items[0];
          if (option) control.onChange(option.value);
        },
      },
      {
        default: () => [
          trigger(),
          arkPortal(content),
          // The native select exists only to carry a named value in a form.
          typeof name === "string" ? h(SelectHiddenSelect) : null,
        ],
      }
    );
  // The locale boundary stays in place when the direction comes and goes, so
  // the trigger keeps its element and its focus.
  return arkDirection(direction(dir), root);
}

/** Ephemeral menu visibility is scoped to the actual Select instance. */
const ArkSelect = defineComponent(
  (props: { readonly control: ArkSelectControl }) => {
    const draw = useSelectSession(() => props.control);
    const collection = computed(() =>
      createListCollection<ArkSelectOption>({
        items: [...props.control.options],
        itemToValue: (option) => optionKey(option.value),
        itemToString: (option) => option.label,
        isItemDisabled: (option) => option.disabled === true,
      })
    );
    return () => renderSelect(props.control, collection.value, draw());
  },
  {
    name: "ArkSelect",
    props: ["control"],
    inheritAttrs: false,
  }
);

export function arkSelect(control: ArkSelectControl) {
  return h(ArkSelect, { control });
}
