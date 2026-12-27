<script setup lang="ts" generic="TRow">
import {
  FUNNEL_PATH,
  HeaderFilterChrome,
  type HeaderFilterChromeSlots,
  type HeaderFilterOptions,
  useHeaderFilter,
} from "@adapttable/vue/adapter";
import { h } from "vue";
import { VIcon } from "vuetify/components/VIcon";

import { useClassNames } from "../classNamesContext";
import VuetifyButton from "../controls/VuetifyButton.vue";
import VuetifyFilterField from "./VuetifyFilterField.vue";
import VuetifyFilterPopover from "./VuetifyFilterPopover.vue";

const { closeOnSelect = undefined, ...props } =
  defineProps<HeaderFilterOptions<TRow>>();
const names = useClassNames();
const model = useHeaderFilter(() => ({ ...props, closeOnSelect }));
const controls: HeaderFilterChromeSlots<TRow> = {
  Trigger: (trigger) =>
    h(VuetifyButton, {
      attrs: {
        ...trigger.attrs,
        class: [
          names.value.filterHeaderButton,
          names.value.filterHeaderTrigger,
        ],
        icon: true,
        color: trigger.count ? "primary" : undefined,
        "aria-label": trigger.label,
        ref: trigger.triggerRef,
        onPointerdown: trigger.onPointerDown,
        onClick: trigger.onClick,
      },
      content: h(VIcon, {
        icon: FUNNEL_PATH,
        size: 16,
        "aria-hidden": true,
      }),
    }),
  Field: (field) => h(VuetifyFilterField<TRow>, { ...field }),
  Popover: (surface) =>
    h(VuetifyFilterPopover, { ...surface, part: "filter-header-cell" }),
};
const Render = () => HeaderFilterChrome({ model: model.value, controls });
const renderProps: string[] = [];
Render.props = renderProps;
</script>

<template>
  <Render />
</template>
