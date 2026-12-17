<script setup lang="ts" generic="TRow">
import {
  type EditableCellEditorProps,
  formatMultiDraft,
  readMultiDraft,
} from "@adapttable/vue/adapter";
import {
  createListCollection,
  ListboxContent,
  ListboxItem,
  ListboxItemIndicator,
  ListboxItemText,
  ListboxRoot,
} from "@ark-ui/vue";
import { computed, h, shallowRef } from "vue";

import { useArkClasses } from "../context";
import { arkInput } from "../controls/basic";
import { arkCheckbox } from "../controls/checkbox";
import { arkSelect } from "../controls/select";
import { useTargetAttrs } from "../controls/target";

const props = defineProps<{ control: EditableCellEditorProps<TRow> }>();
const names = useArkClasses();
// This is the vendor popup's visibility, never a second editing controller.
const choiceOpen = shallowRef(false);
const onChoiceBlur = () => {
  if (!choiceOpen.value) props.control.onBlur();
};
const onListBlur = (event: FocusEvent) => {
  if (
    !(event.relatedTarget instanceof Node) ||
    !(event.currentTarget instanceof HTMLElement) ||
    !event.currentTarget.contains(event.relatedTarget)
  )
    props.control.onBlur();
};
interface Choice {
  readonly value: string;
  readonly label: string;
}
const onListChange = (details: { readonly value: readonly string[] }) => {
  props.control.onChange(formatMultiDraft([...details.value]));
};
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
  onFocusout: onListBlur,
}));
const multi = () =>
  h(
    ListboxRoot<Choice>,
    {
      class: "adapttable-ark-ui-listbox-root",
      collection: choices.value,
      selectionMode: "multiple",
      modelValue: readMultiDraft(props.control.controller.draft),
      onValueChange: onListChange,
    },
    { default: () => h(ListboxContent, listAttrs(), { default: options }) }
  );
const Render = () => {
  const control = props.control;
  const editor = control.controller.editor;
  const attrs = {
    ...control.attrs,
    ref: control.editorRef,
    class: names.value.editCellEditor,
    onKeydown: control.onKeyDown,
  };
  if (editor && typeof editor === "object") {
    if (editor.type === "multi-select") return multi();
    return arkSelect({
      attrs: { ...attrs, onBlur: onChoiceBlur },
      value: control.controller.draft,
      options: control.controller.selectOptions,
      onChange: control.onChange,
      onOpenChange: (open) => {
        choiceOpen.value = open;
      },
    });
  }
  if (editor === "boolean")
    return arkCheckbox({
      attrs: { ...attrs, onBlur: control.onBlur },
      checked: control.controller.draft === "true",
      onChange: (checked) => control.onChange(String(checked)),
    });
  return arkInput({
    attrs: { ...attrs, onBlur: control.onBlur },
    type: editor === "datetime" ? "datetime-local" : (editor ?? "text"),
    value: control.controller.draft,
    onChange: control.onChange,
  });
};
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>
