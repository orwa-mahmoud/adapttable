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
defineOptions({ name: "ShadcnTextarea" });
const targetRef = useControlTarget(() => props.elementRef);
</script>

<template>
  <textarea
    :ref="targetRef"
    :aria-label="$attrs['aria-label'] as HTMLAttributes['aria-label']"
    :aria-labelledby="
      $attrs['aria-labelledby'] as HTMLAttributes['aria-labelledby']
    "
    :value="value"
    data-slot="textarea"
    :class="
      cn(
        'border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 flex field-sizing-content min-h-16 w-full rounded-md border bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        props.class
      )
    "
    @input="onInput"
  />
</template>
