<script setup lang="ts">
import { type CommandPaletteSlots, toVueAttrs } from "@adapttable/vue/adapter";
import { computed, type HTMLAttributes, onMounted, shallowRef } from "vue";
import { VField } from "vuetify/components/VField";

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  readonly control: Parameters<CommandPaletteSlots["Input"]>[0]["inputProps"];
  readonly className?: string;
}>();
const attrs = computed(() => {
  const { value, onChange, ...rest } = props.control;
  return {
    ...toVueAttrs(rest),
    value,
    onInput: (event: Event) => {
      if (event.target instanceof HTMLInputElement)
        onChange(event.target.value);
    },
  };
});
/** How many frames the field may wait for its dialog to show it. */
const FRAMES = 20;
const search = shallowRef<HTMLInputElement | null>(null);
// The palette opens to be typed in. Vuetify shows a dialog's content a frame
// or two after it mounts, and a field that is not shown yet cannot take the
// focus: it is asked until it has, and never again after that.
onMounted(() => {
  const take = (left: number): void => {
    const input = search.value;
    if (!input) return;
    const page = input.ownerDocument;
    const held = page.activeElement;
    // The reader is already somewhere in the palette.
    if (
      held !== page.body &&
      held?.closest(".v-overlay") === input.closest(".v-overlay")
    )
      return;
    input.focus({ preventScroll: true });
    if (page.activeElement !== input && left > 0)
      requestAnimationFrame(() => take(left - 1));
  };
  take(FRAMES);
});
</script>

<template>
  <VField variant="outlined">
    <template #default="field">
      <input
        ref="search"
        v-bind="{ ...field.props, ...attrs }"
        :aria-label="
          ({ ...field.props, ...attrs } as HTMLAttributes)['aria-label']
        "
        :aria-labelledby="
          ({ ...field.props, ...attrs } as HTMLAttributes)['aria-labelledby']
        "
        :class="className"
      />
    </template>
  </VField>
</template>
