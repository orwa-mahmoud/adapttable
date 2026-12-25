<script setup lang="ts" generic="TRow">
import {
  cellEditorControl,
  type EditableCellEditorProps,
  readMultiDraft,
  useChoiceEditor,
  useTargetAttrs,
} from "@adapttable/vue/adapter";
import {
  createListCollection,
  ListboxContent,
  ListboxItem,
  ListboxItemIndicator,
  ListboxItemText,
  ListboxRoot,
} from "@ark-ui/vue";
import { computed, h } from "vue";

import { useArkClasses } from "../context";
import { arkInput } from "../controls/basic";
import { arkCheckbox } from "../controls/checkbox";
import { arkSelect } from "../controls/select";

const props = defineProps<{ control: EditableCellEditorProps<TRow> }>();
const names = useArkClasses();
// The vendor popup's visibility is never a second editing controller.
const choice = useChoiceEditor(() => props.control);
interface Choice {
  readonly value: string;
  readonly label: string;
}
const choices = computed(() =>
  createListCollection<Choice>({
    items: [...props.control.controller.selectOptions],
    itemToValue: (choice) => choice.value,
    itemToString: (choice) => choice.label,
  })
);
const option = (item: Choice) =>
  h(
    ListboxItem,
    { key: item.value, item, class: "adapttable-ark-ui-listbox-item" },
    {
      default: () => [
        h(ListboxItemText, null, { default: () => item.label }),
        h(ListboxItemIndicator, {
          class: "adapttable-ark-ui-item-check",
          "aria-hidden": true,
        }),
      ],
    }
  );
const options = () => props.control.controller.selectOptions.map(option);
/**
 * Ark's listbox toggles the highlighted option on Enter as well as Space. In a
 * cell editor Enter commits, so it reaches the editor first and goes no
 * further; Space still toggles.
 */
const onListKeyCapture = (event: KeyboardEvent) => {
  if (event.key !== "Enter") return;
  event.stopImmediatePropagation();
  props.control.onKeyDown(event);
};
const listAttrs = useTargetAttrs(() => ({
  ...props.control.attrs,
  ref: props.control.editorRef,
  class: ["adapttable-ark-ui-listbox", names.value.editCellEditor],
  onKeydownCapture: onListKeyCapture,
  onKeydown: props.control.onKeyDown,
  onFocusout: choice.onListBlur,
}));
const multi = () =>
  h(
    ListboxRoot<Choice>,
    {
      class: "adapttable-ark-ui-listbox-root",
      collection: choices.value,
      selectionMode: "multiple",
      modelValue: readMultiDraft(props.control.controller.draft),
      onValueChange: (details: { readonly value: readonly string[] }) =>
        choice.onListChange(details.value),
    },
    { default: () => h(ListboxContent, listAttrs(), { default: options }) }
  );
const Render = () =>
  cellEditorControl(props.control, names.value.editCellEditor, choice, {
    input: arkInput,
    checkbox: arkCheckbox,
    select: arkSelect,
    multiSelect: multi,
  });
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>
