<script setup lang="ts">
import { reactiveComputed } from "@vueuse/core";
import {
  TooltipArrow,
  TooltipContent,
  type TooltipContentEmits,
  type TooltipContentProps,
  TooltipPortal,
  useForwardPropsEmits,
} from "reka-ui";
import type { HTMLAttributes } from "vue";

import { cn } from "../../lib/utils";

defineOptions({
  inheritAttrs: false,
});

const {
  class: classProp = undefined,
  portalTo = undefined,
  sideOffset = 4,
  ...props
} = defineProps<
  TooltipContentProps & {
    class?: NonNullable<HTMLAttributes["class"]>;
    portalTo?: string | HTMLElement;
  }
>();
const emits = defineEmits<TooltipContentEmits>();

const delegatedProps = reactiveComputed(() => ({ ...props, sideOffset }));
const forwarded = useForwardPropsEmits(delegatedProps, emits);
</script>

<template>
  <TooltipPortal :to="portalTo">
    <TooltipContent
      data-slot="tooltip-content"
      v-bind="{ ...forwarded, ...$attrs }"
      :class="
        cn(
          'bg-foreground text-background animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-50 w-fit rounded-md px-3 py-1.5 text-xs text-balance',
          classProp
        )
      "
    >
      <slot />

      <TooltipArrow
        class="bg-foreground fill-foreground z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-xs"
      />
    </TooltipContent>
  </TooltipPortal>
</template>
