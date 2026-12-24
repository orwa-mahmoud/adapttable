<script setup lang="ts">
import { scheduleTick } from "@adapttable/vue/adapter";
import { ElOption, ElSelect, type SelectInstance } from "element-plus";
import { computed, shallowRef } from "vue";

import { usePopupDirection, useTeleportedList } from "./teleported";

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
const emit = defineEmits<{ change: [value: string] }>();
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
/** What the select shows while nothing is chosen: its empty choice, by name. */
const placeholder = computed(
  () => props.options.find((option) => option.value === "")?.label
);
function change(value: unknown): void {
  if (typeof value === "string") emit("change", value);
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
    :placeholder="placeholder"
    v-bind="$attrs"
    :model-value="props.value"
    :disabled="disabled"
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
