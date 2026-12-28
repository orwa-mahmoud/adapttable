<script setup lang="ts">
import {
  isComposingKey,
  scheduleTick,
  usePopupDirection,
} from "@adapttable/vue/adapter";
import { Select as AntDesignSelect } from "ant-design-vue";
import { computed, mergeProps, shallowRef } from "vue";

import { useComboboxNaming } from "./comboboxNaming";
import { popupContainer, usePopupAlign, usePopupKey } from "./popupContainer";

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
const control = shallowRef<{
  focus(): void;
  blur(): void;
  $forceUpdate(): void;
  readonly $el: unknown;
}>();
/** What the select shows while nothing is chosen: its empty choice, by name. */
const placeholder = computed(
  () => props.options.find((option) => option.value === "")?.label
);
function change(value: unknown): void {
  if (typeof value === "string") emit("change", value);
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
// The select owns its open state so Enter can open the list too, as Space and
// ArrowDown already do in Ant Design Vue and as a select-only combobox should.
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
// Bound as an attribute: a server render has no `.capture`, and would hand the
// select two handlers for the one it takes.
const rootAttrs = () =>
  mergeProps(naming.rootAttrs, { onKeydownCapture: openOnEnter });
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
    :placeholder="placeholder"
    v-bind="rootAttrs()"
    :value="props.value === '' ? undefined : props.value"
    :options="props.options.map((option) => ({ ...option }))"
    :disabled="disabled"
    :open="open"
    :get-popup-container="popupContainer(teleported, appendTo)"
    :dropdown-align="teleported ? popupAlign : undefined"
    :dropdown-style="popupStyle"
    @keydown="naming.onKeydown"
    @dropdown-visible-change="visibleChange"
    @change="change"
  />
</template>
