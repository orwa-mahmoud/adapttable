<script setup lang="ts">
import type { HTMLAttributes } from "vue";

import { cn } from "../../lib/utils";

const { class: classProp = undefined } = defineProps<{
  class?: NonNullable<HTMLAttributes["class"]>;
}>();
defineOptions({ name: "ShadcnEmpty" });
</script>

<template>
  <div
    data-slot="empty"
    :class="
      cn(
        'flex min-w-0 flex-1 flex-col items-center justify-center gap-4 rounded-lg border border-dashed border-border p-6 text-center text-balance text-muted-foreground md:p-12',
        classProp
      )
    "
  >
    <slot />
  </div>
</template>
