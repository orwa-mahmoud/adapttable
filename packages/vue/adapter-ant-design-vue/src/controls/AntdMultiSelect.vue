<script setup lang="ts">
import { Select as AntDesignSelect } from "ant-design-vue";
import { shallowRef } from "vue";

import { popupContainer } from "./popupContainer";
import { type AntdSelectControl, usePopupSelect } from "./popupSelect";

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
const control = shallowRef<AntdSelectControl>();
const {
  naming,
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
function change(value: unknown): void {
  if (
    Array.isArray(value) &&
    value.every((item): item is string => typeof item === "string")
  )
    emit("change", value);
  settle();
}
defineExpose(exposed);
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
