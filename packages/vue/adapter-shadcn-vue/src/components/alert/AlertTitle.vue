<script setup lang="ts">
import type { HTMLAttributes } from "vue";

import { cn } from "../../lib/utils";

const { class: classProp = undefined } = defineProps<{
  class?: NonNullable<HTMLAttributes["class"]>;
}>();
defineOptions({ name: "ShadcnAlertTitle" });
</script>

<template>
  <div
    data-slot="alert-title"
    :class="
      cn(
        'col-start-1 line-clamp-1 min-h-4 font-medium tracking-tight',
        classProp
      )
    "
  >
    <slot />
  </div>
</template>
