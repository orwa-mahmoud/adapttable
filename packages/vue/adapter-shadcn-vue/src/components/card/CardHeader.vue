<script setup lang="ts">
import type { HTMLAttributes } from "vue";

import { cn } from "../../lib/utils";

const { class: classProp = undefined } = defineProps<{
  class?: NonNullable<HTMLAttributes["class"]>;
}>();
defineOptions({ name: "ShadcnCardHeader" });
</script>

<template>
  <div
    data-slot="card-header"
    :class="cn('flex min-w-0 items-center gap-2 px-4', classProp)"
  >
    <slot />
  </div>
</template>
