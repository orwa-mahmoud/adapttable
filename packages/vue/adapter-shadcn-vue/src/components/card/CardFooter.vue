<script setup lang="ts">
import type { HTMLAttributes } from "vue";

import { cn } from "../../lib/utils";

const { class: classProp = undefined } = defineProps<{
  class?: NonNullable<HTMLAttributes["class"]>;
}>();
defineOptions({ name: "ShadcnCardFooter" });
</script>

<template>
  <div
    data-slot="card-footer"
    :class="
      cn(
        'flex flex-wrap items-center gap-2 border-t border-border px-4 pt-3',
        classProp
      )
    "
  >
    <slot />
  </div>
</template>
