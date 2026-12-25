<script setup lang="ts">
import type { HTMLAttributes } from "vue";

import { useControlTarget } from "../../lib/useControlTarget";
import { type OwnValueProps, useOwnValue } from "../../lib/useOwnValue";
import { cn } from "../../lib/utils";

const props = defineProps<OwnValueProps>();
const emits = defineEmits<{
  "update:modelValue": [value: string | number];
}>();
const { value, onInput } = useOwnValue(props, (typed) =>
  emits("update:modelValue", typed)
);
defineOptions({ name: "ShadcnInput" });
const targetRef = useControlTarget(() => props.elementRef);
</script>

<template>
  <input
    :ref="targetRef"
    :aria-label="$attrs['aria-label'] as HTMLAttributes['aria-label']"
    :aria-labelledby="
      $attrs['aria-labelledby'] as HTMLAttributes['aria-labelledby']
    "
    :value="value"
    data-slot="input"
    :class="
      cn(
        'file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-3',
        'aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive',
        props.class
      )
    "
    @input="onInput"
  />
</template>
