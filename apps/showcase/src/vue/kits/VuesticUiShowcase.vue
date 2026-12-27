<script setup lang="ts">
import { DataTable } from "@adapttable/vuestic-ui";
import { cards } from "@adapttable/vuestic-ui/cards";
import { columnMenu } from "@adapttable/vuestic-ui/column-menu";
import { densityChooser } from "@adapttable/vuestic-ui/density";
import { fullscreen } from "@adapttable/vuestic-ui/fullscreen";
import { search } from "@adapttable/vuestic-ui/search";
import { selection } from "@adapttable/vuestic-ui/selection";
import { urlState } from "@adapttable/vuestic-ui/url-state";
import { defineComponent, h, watchEffect } from "vue";
import { useColors, VaButton, VaChip } from "vuestic-ui";

import type { Order } from "../workspace/data";
import KitShowcase from "./KitShowcase.vue";
const features = [
  urlState({ key: "kit-vuestic-ui-orders" }),
  search(),
  cards(),
  columnMenu(),
  densityChooser(),
  fullscreen(),
];
const statusColor = {
  Review: "warning",
  Ready: "success",
  Dispatched: "info",
} as const;
function renderStatus(row: Order, label: string) {
  return h(
    VaChip,
    {
      color: statusColor[row.status],
      size: "small",
      outline: true,
      // The outline keeps the tone; the label keeps the surface's text
      // colour, since Vuestic UI's tone colours are too light for its text.
      style: { color: "inherit" },
      "data-order-status": row.status,
    },
    () => label
  );
}
/** Vuestic UI's colour preset follows the page's light or dark mode. */
const { applyPreset } = useColors();
const ColorPreset = defineComponent(
  (props: { dark: boolean }) => {
    watchEffect(() => applyPreset(props.dark ? "dark" : "light"));
    return () => null;
  },
  {
    name: "VuesticColorPreset",
    props: { dark: { type: Boolean, required: true } },
  }
);
</script>

<template>
  <KitShowcase
    name="Vuestic UI"
    kit="vuestic-ui"
    :render-status="renderStatus"
    columns-demo
  >
    <template #presentation="{ controls, onChange }">
      <div
        v-for="control in controls"
        :key="control.key"
        class="vue-kit-preview__control"
      >
        <span class="vue-kit-preview__control-label">{{ control.label }}</span>
        <div
          class="vue-kit-preview__choices"
          role="group"
          :aria-label="control.label"
        >
          <VaButton
            v-for="option in control.options"
            :key="option.value"
            :preset="control.value === option.value ? undefined : 'secondary'"
            size="small"
            v-bind="{
              type: 'button',
              'aria-pressed': control.value === option.value,
              lang: control.key === 'lang' ? option.value : undefined,
              onClick: () => onChange(control.key, option.value),
            }"
            >{{ option.label }}</VaButton
          >
        </div>
      </div>
    </template>
    <template
      #default="{
        tableProps,
        selectedIds,
        onSelectionChange,
        onColumnLayoutChange,
        dark: darkMode,
        locale,
      }"
    >
      <ColorPreset :dark="darkMode" />
      <div :dir="locale === 'ar' ? 'rtl' : 'ltr'">
        <DataTable
          v-bind="tableProps"
          :features="[
            selection({ selectedIds, onSelectionChange }),
            ...features,
          ]"
          @update:column-layout="onColumnLayoutChange"
        />
      </div>
    </template>
  </KitShowcase>
</template>
