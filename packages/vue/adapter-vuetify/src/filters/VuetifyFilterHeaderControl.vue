<script setup lang="ts" generic="TRow">
import {
  FilterHeaderControlChrome,
  type FilterHeaderControlOptions,
  type FilterHeaderSlots,
  useFilterHeaderControl,
} from "@adapttable/vue/adapter";
import { h } from "vue";
import { VLocaleProvider } from "vuetify/components/VLocaleProvider";
import { useRtl } from "vuetify/framework";

import VuetifyDateInput from "../controls/VuetifyDateInput.vue";
import VuetifyInput from "../controls/VuetifyInput.vue";
import VuetifySelect from "../controls/VuetifySelect.vue";
import VuetifyHeaderMulti from "./VuetifyHeaderMulti.vue";

defineOptions({ name: "VuetifyFilterHeaderControl" });
const { closeOnSelect = undefined, ...props } =
  defineProps<FilterHeaderControlOptions<TRow>>();
const { isRtl } = useRtl();
const model = useFilterHeaderControl(() => ({ ...props, closeOnSelect }));
const controls: FilterHeaderSlots = {
  Search: (control) =>
    h(VuetifyInput, {
      ...control,
      type: "search",
      inputClass: control.className,
      attrs: {
        dir: props.dir,
        "data-adapttable-part": "filter-header-input",
        "aria-label": control.label,
        placeholder: control.placeholder,
        class: control.className,
      },
    }),
  Select: (control) =>
    h(VuetifySelect, {
      ...control,
      attrs: {
        dir: props.dir,
        "data-adapttable-part": "filter-header-input",
        "aria-label": control.label,
        class: control.className,
      },
    }),
  Range: (control) =>
    control.type === "date"
      ? h(VuetifyDateInput, {
          value: control.value,
          onChange: control.onChange,
          attrs: { "aria-label": control.label, dir: props.dir },
        })
      : h(VuetifyInput, {
          ...control,
          attrs: { "aria-label": control.label, dir: props.dir },
        }),
  Multi: (control) =>
    h(VuetifyHeaderMulti, {
      key: `${props.def.key}:${props.def.type}`,
      control,
      dir: props.dir,
    }),
};
const Render = () =>
  FilterHeaderControlChrome({ model: model.value, controls });
const renderProps: string[] = [];
Render.props = renderProps;
</script>

<template>
  <VLocaleProvider :rtl="dir === undefined ? isRtl : dir === 'rtl'">
    <Render />
  </VLocaleProvider>
</template>
