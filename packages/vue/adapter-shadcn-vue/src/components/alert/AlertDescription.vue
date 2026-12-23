<script setup lang="ts">
import type { HTMLAttributes } from "vue";

import { cn } from "../../lib/utils";

const { class: classProp = undefined } = defineProps<{
  class?: NonNullable<HTMLAttributes["class"]>;
}>();
defineOptions({ name: "ShadcnAlertDescription" });
</script>

<template>
  <div
    data-slot="alert-description"
    :class="
      cn(
        'col-start-1 grid justify-items-start gap-1 text-sm text-destructive/90',
        classProp
      )
    "
  >
    <slot />
  </div>
</template>
