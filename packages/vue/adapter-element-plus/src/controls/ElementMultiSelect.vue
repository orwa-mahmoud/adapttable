<script setup lang="ts">
import { scheduleTick, usePopupDirection } from "@adapttable/vue/adapter";
import { ElOption, ElSelect, type SelectInstance } from "element-plus";
import { shallowRef } from "vue";

import { useTeleportedList } from "./teleported";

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
const emit = defineEmits<{ change: [value: string[]] }>();
const control = shallowRef<SelectInstance>();
const listTeleported = useTeleportedList(() => teleported);
const [popperStyle, readDirection] = usePopupDirection(
  () => {
    const host: unknown = control.value?.$el;
    return host instanceof HTMLElement ? host : null;
  },
  () => teleported
);
function visibleChange(open: boolean): void {
  if (open) readDirection();
}
function change(value: unknown): void {
  if (
    Array.isArray(value) &&
    value.every((item): item is string => typeof item === "string")
  )
    emit("change", value);
  scheduleTick(() => control.value?.$forceUpdate());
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
  <ElSelect
    ref="control"
    v-bind="$attrs"
    :model-value="[...props.value]"
    multiple
    :teleported="listTeleported"
    :append-to="appendTo"
    :popper-style="popperStyle"
    :validate-event="false"
    @visible-change="visibleChange"
    @update:model-value="change"
  >
    <ElOption
      v-for="option in props.options"
      :key="option.value"
      :value="option.value"
      :label="option.label"
    />
  </ElSelect>
</template>
