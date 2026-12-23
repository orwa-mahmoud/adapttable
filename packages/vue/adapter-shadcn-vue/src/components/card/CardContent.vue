<script setup lang="ts">
import type { HTMLAttributes } from "vue";

import { cn } from "../../lib/utils";

const { class: classProp = undefined } = defineProps<{
  class?: NonNullable<HTMLAttributes["class"]>;
}>();
defineOptions({ name: "ShadcnCardContent" });
</script>

<template>
  <div data-slot="card-content" :class="cn('min-w-0 flex-1 px-4', classProp)">
    <slot />
  </div>
</template>
