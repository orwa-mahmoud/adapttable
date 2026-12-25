<script setup lang="ts">
import { QInput } from "quasar";
import { shallowRef } from "vue";

import { useQuasarField } from "./fieldAttrs";
import { useQuasarPresentation } from "./presentation";
import type { QuasarInputControl } from "./types";

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  control: QuasarInputControl;
  className?: string;
  borderless?: boolean;
}>();
defineSlots<{
  /** Drawn inside the field, before the text: Quasar's own `prepend`. */
  prepend?: () => unknown;
}>();
const input = shallowRef<InstanceType<typeof QInput> | null>(null);
const attrs = useQuasarField(input, props);
const { presentation, update } = useQuasarPresentation(
  () => props.control.value,
  (value) => props.control.onChange(value)
);
</script>

<template>
  <QInput
    ref="input"
    v-bind="attrs"
    :model-value="presentation"
    :type="control.type ?? 'text'"
    :outlined="!borderless"
    :borderless="borderless"
    dense
    hide-bottom-space
    @update:model-value="update"
  >
    <template v-if="$slots.prepend" #prepend>
      <slot name="prepend" />
    </template>
  </QInput>
</template>
