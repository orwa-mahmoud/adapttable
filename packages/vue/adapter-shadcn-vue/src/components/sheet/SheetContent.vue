<script setup lang="ts">
import { X } from "@lucide/vue";
import { reactiveComputed } from "@vueuse/core";
import {
  DialogClose,
  DialogContent,
  type DialogContentEmits,
  type DialogContentProps,
  DialogPortal,
  useForwardPropsEmits,
} from "reka-ui";
import type { HTMLAttributes } from "vue";

import { cn } from "../../lib/utils";
import SheetOverlay from "./SheetOverlay.vue";

interface SheetContentProps extends DialogContentProps {
  class?: NonNullable<HTMLAttributes["class"]>;
  side?: "top" | "right" | "bottom" | "left";
  portalTo?: string | HTMLElement;
  closeLabel: string;
  overlayClass?: NonNullable<HTMLAttributes["class"]>;
  showClose?: boolean;
  overlayPart?: string;
}

defineOptions({
  inheritAttrs: false,
});

const {
  side = "right",
  class: classProp = undefined,
  portalTo = undefined,
  overlayClass = undefined,
  showClose = true,
  overlayPart = undefined,
  closeLabel,
  ...props
} = defineProps<SheetContentProps>();
const emits = defineEmits<DialogContentEmits>();

// reka-ui's content takes every prop but the ones this wrapper renders itself.
const delegatedProps = reactiveComputed(() => ({ ...props }));

const forwarded = useForwardPropsEmits(delegatedProps, emits);
</script>

<template>
  <DialogPortal :to="portalTo">
    <SheetOverlay :class="overlayClass" :data-adapttable-part="overlayPart" />
    <DialogContent
      data-slot="sheet-content"
      :class="
        cn(
          'bg-background data-[state=open]:animate-in data-[state=closed]:animate-out fixed z-50 flex flex-col gap-4 shadow-lg transition ease-in-out data-[state=closed]:duration-300 data-[state=open]:duration-500',
          side === 'right' &&
            'data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm',
          side === 'left' &&
            'data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm',
          side === 'top' &&
            'data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top inset-x-0 top-0 h-auto border-b',
          side === 'bottom' &&
            'data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom inset-x-0 bottom-0 h-auto border-t',
          classProp
        )
      "
      v-bind="{ ...$attrs, ...forwarded }"
    >
      <slot />

      <DialogClose
        v-if="showClose"
        class="ring-offset-background focus:ring-ring data-[state=open]:bg-secondary absolute top-4 end-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none"
      >
        <X class="size-4" />
        <span class="sr-only">{{ closeLabel }}</span>
      </DialogClose>
    </DialogContent>
  </DialogPortal>
</template>
