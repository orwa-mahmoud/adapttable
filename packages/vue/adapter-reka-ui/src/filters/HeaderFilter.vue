<script setup lang="ts" generic="TRow">
import {
  HeaderFilterChrome,
  type HeaderFilterChromeSlots,
  type HeaderFilterOptions,
  useHeaderFilter,
} from "@adapttable/vue/adapter";
import { h, mergeProps } from "vue";

import { useRekaClasses } from "../context";
import { rekaButton } from "../controls/basic";
import { RekaSurface } from "../controls/RekaSurface";
import FilterField from "./FilterField.vue";

const { closeOnSelect = undefined, ...props } =
  defineProps<HeaderFilterOptions<TRow>>();
const names = useRekaClasses();
const model = useHeaderFilter(() => ({ ...props, closeOnSelect }));
const controls: HeaderFilterChromeSlots<TRow> = {
  Trigger: (control) =>
    rekaButton(
      {
        ...mergeProps(control.attrs, {
          class: [
            names.value.filterHeaderButton,
            names.value.filterHeaderTrigger,
          ],
          "aria-label": control.label,
          "data-active": control.count > 0 ? "" : undefined,
          onPointerdown: control.onPointerDown,
          onClick: control.onClick,
        }),
        ref: control.triggerRef,
      },
      h(
        "svg",
        {
          width: 16,
          height: 16,
          viewBox: "0 0 24 24",
          fill: "currentColor",
          "aria-hidden": true,
        },
        [h("path", { d: "M3 4h18l-7 8v7l-4 2v-9z" })]
      )
    ),
  Field: (control) => h(FilterField<TRow>, { ...control }),
  Popover: (control) =>
    h(RekaSurface, { ...control, modal: false, part: "filter-header-cell" }),
};
const Render = () => HeaderFilterChrome({ model: model.value, controls });
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>
