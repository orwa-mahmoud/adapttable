<script setup lang="ts">
import { TooltipProvider, type TooltipProviderProps } from "reka-ui";

const { delayDuration = 0, ...props } = defineProps<TooltipProviderProps>();
</script>

<template>
  <TooltipProvider v-bind="props" :delay-duration="delayDuration">
    <slot />
  </TooltipProvider>
</template>
