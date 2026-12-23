<script setup lang="ts">
import type { HTMLAttributes } from "vue";

import { cn } from "../../lib/utils";

const { class: classProp = undefined } = defineProps<{
  class?: NonNullable<HTMLAttributes["class"]>;
}>();
defineOptions({ name: "ShadcnAlert" });
</script>

<template>
  <div
    data-slot="alert"
    :class="
      cn(
        'relative grid w-full grid-cols-[1fr_auto] items-start gap-x-3 gap-y-0.5 rounded-lg border border-destructive/30 bg-card px-4 py-3 text-sm text-destructive',
        classProp
      )
    "
  >
    <slot />
  </div>
</template>
