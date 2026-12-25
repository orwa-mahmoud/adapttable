<script setup lang="ts">
import { isComposingKey } from "@adapttable/vue/adapter";
import { Select as AntDesignSelect } from "ant-design-vue";
import { computed, shallowRef } from "vue";

import { popupContainer } from "./popupContainer";
import { type AntdSelectControl, usePopupSelect } from "./popupSelect";

defineOptions({ inheritAttrs: false });
const {
  disabled = false,
  teleported = false,
  appendTo = undefined,
  ...props
} = defineProps<{
  value: string;
  options: readonly { value: string; label: string }[];
  disabled?: boolean;
  teleported?: boolean;
  appendTo?: HTMLElement | string;
}>();
const emit = defineEmits<{
  change: [value: string];
  visibleChange: [open: boolean];
}>();
const control = shallowRef<AntdSelectControl>();
const {
  naming,
  open,
  popupStyle,
  popupAlign,
  popupKey,
  visibleChange,
  settle,
  exposed,
} = usePopupSelect(
  control,
  { teleported: () => teleported, appendTo: () => appendTo },
  (next) => emit("visibleChange", next)
);
/** What the select shows while nothing is chosen: its empty choice, by name. */
const placeholder = computed(
  () => props.options.find((option) => option.value === "")?.label
);
function change(value: unknown): void {
  if (typeof value === "string") emit("change", value);
  settle();
}
// The select owns its open state so Enter can open the list too, as Space and
// ArrowDown already do in Ant Design Vue and as a select-only combobox should.
// Caught before the select sees it, so the same Enter does not also pick the
// active option and close the list it opened.
function openOnEnter(event: KeyboardEvent): void {
  if (
    event.key !== "Enter" ||
    open.value ||
    disabled ||
    event.defaultPrevented ||
    isComposingKey(event)
  )
    return;
  event.preventDefault();
  event.stopPropagation();
  visibleChange(true);
}
defineExpose(exposed);
</script>

<template>
  <AntDesignSelect
    ref="control"
    :key="popupKey"
    :placeholder="placeholder"
    v-bind="naming.rootAttrs"
    :value="props.value === '' ? undefined : props.value"
    :options="props.options.map((option) => ({ ...option }))"
    :disabled="disabled"
    :open="open"
    :get-popup-container="popupContainer(teleported, appendTo)"
    :dropdown-align="teleported ? popupAlign : undefined"
    :dropdown-style="popupStyle"
    @keydown.capture="openOnEnter"
    @keydown="naming.onKeydown"
    @dropdown-visible-change="visibleChange"
    @change="change"
  />
</template>
