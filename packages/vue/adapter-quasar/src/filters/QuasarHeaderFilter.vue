<script setup lang="ts" generic="TRow">
import {
  funnelGlyph,
  HeaderFilterChrome,
  type HeaderFilterChromeSlots,
  type HeaderFilterOptions,
  mergeVueAttrs,
  useDataTableClassNames,
  useHeaderFilter,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import QuasarButton from "../controls/QuasarButton.vue";
import QuasarFilterField from "./QuasarFilterField.vue";
import QuasarFilterSurface from "./QuasarFilterSurface.vue";
const { closeOnSelect = undefined, ...props } =
  defineProps<HeaderFilterOptions<TRow>>();
const names = useDataTableClassNames();
const model = useHeaderFilter(() => ({ ...props, closeOnSelect }));
const controls: HeaderFilterChromeSlots<TRow> = {
  Trigger: (control) =>
    h(
      QuasarButton,
      {
        attrs: mergeVueAttrs(control.attrs, {
          class: [
            names.value.filterHeaderButton,
            names.value.filterHeaderTrigger,
          ],
          "aria-label": control.label,
          "data-active": control.count > 0 ? "" : undefined,
          onPointerdown: control.onPointerDown,
          onClick: control.onClick,
        }),
        focusRef: control.triggerRef,
      },
      {
        default: () =>
          funnelGlyph({
            width: 16,
            height: 16,
            fill: "currentColor",
            "aria-hidden": true,
          }),
      }
    ),
  Field: (field) => h(QuasarFilterField<TRow>, { ...field }),
  Popover: (surface) =>
    h(QuasarFilterSurface, {
      ...surface,
      modal: false,
      part: "filter-header-cell",
    }),
};
const Render = () => HeaderFilterChrome({ model: model.value, controls });
const renderProps: string[] = [];
Render.props = renderProps;
</script>
<template><Render /></template>
