<script setup lang="ts">
import { scheduleTick } from "@adapttable/vue/adapter";
import { Select as AntDesignSelect } from "ant-design-vue";
import { shallowRef } from "vue";

import { useComboboxNaming } from "./comboboxNaming";
import {
  popupContainer,
  usePopupAlign,
  usePopupDirection,
  usePopupKey,
} from "./popupContainer";

defineOptions({ inheritAttrs: false });
const {
  teleported = false,
  appendTo = undefined,
  ...props
} = defineProps<{
  value: readonly string[];
  options: readonly { value: string; label: string }[];
  teleported?: boolean;
  appendTo?: HTMLElement | string;
}>();
const emit = defineEmits<{
  change: [value: string[]];
  visibleChange: [open: boolean];
}>();
const control = shallowRef<{
  focus(): void;
  blur(): void;
  $forceUpdate(): void;
  readonly $el: unknown;
}>();
function change(value: unknown): void {
  if (
    Array.isArray(value) &&
    value.every((item): item is string => typeof item === "string")
  )
    emit("change", value);
  scheduleTick(() => control.value?.$forceUpdate());
}
const naming = useComboboxNaming(control);
const element = (): HTMLElement | null => {
  const host: unknown = control.value?.$el;
  return host instanceof HTMLElement ? host : null;
};
const [popupStyle, readDirection] = usePopupDirection(
  element,
  () => teleported
);
const open = shallowRef(false);
const popupAlign = usePopupAlign(element, () => teleported && open.value);
const [popupKey, noteOpened] = usePopupKey(() => appendTo);
function visibleChange(next: boolean): void {
  if (next) {
    readDirection();
    noteOpened();
  }
  open.value = next;
  emit("visibleChange", next);
}
// A parent ref resolves before this template ref does, so a focus requested
// while the select mounts waits a tick for it.
function focus(): void {
  if (control.value) control.value.focus();
  else scheduleTick(() => control.value?.focus());
}
defineExpose({
  focus,
  blur: () => control.value?.blur(),
});
</script>

<template>
  <AntDesignSelect
    ref="control"
    :key="popupKey"
    v-bind="naming.rootAttrs"
    :value="[...props.value]"
    mode="multiple"
    :options="props.options.map((option) => ({ ...option }))"
    :get-popup-container="popupContainer(teleported, appendTo)"
    :dropdown-align="teleported ? popupAlign : undefined"
    :dropdown-style="popupStyle"
    @keydown="naming.onKeydown"
    @dropdown-visible-change="visibleChange"
    @change="change"
  />
</template>
