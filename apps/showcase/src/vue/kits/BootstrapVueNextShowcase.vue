<script setup lang="ts">
import { DataTable } from "@adapttable/bootstrap-vue-next";
import { cards } from "@adapttable/bootstrap-vue-next/cards";
import { columnMenu } from "@adapttable/bootstrap-vue-next/column-menu";
import { densityChooser } from "@adapttable/bootstrap-vue-next/density";
import { fullscreen } from "@adapttable/bootstrap-vue-next/fullscreen";
import { search } from "@adapttable/bootstrap-vue-next/search";
import { selection } from "@adapttable/bootstrap-vue-next/selection";
import { urlState } from "@adapttable/bootstrap-vue-next/url-state";
import { BBadge, BButton } from "bootstrap-vue-next";
import { h } from "vue";

import type { Order } from "../workspace/data";
import { BootstrapColorMode } from "./bootstrapColorMode";
import KitShowcase from "./KitShowcase.vue";
const features = [
  urlState({ key: "kit-bootstrap-vue-next-orders" }),
  search(),
  cards(),
  columnMenu(),
  densityChooser(),
  fullscreen(),
];
const statusVariant = {
  Review: "warning",
  Ready: "success",
  Dispatched: "info",
} as const;
function renderStatus(row: Order, label: string) {
  return h(
    BBadge,
    { variant: statusVariant[row.status], "data-order-status": row.status },
    () => label
  );
}
</script>

<template>
  <KitShowcase
    name="BootstrapVue Next"
    kit="bootstrap-vue-next"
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
          <BButton
            v-for="option in control.options"
            :key="option.value"
            :variant="
              control.value === option.value ? 'primary' : 'outline-secondary'
            "
            size="sm"
            v-bind="{
              type: 'button',
              'aria-pressed': control.value === option.value,
              lang: control.key === 'lang' ? option.value : undefined,
              onClick: () => onChange(control.key, option.value),
            }"
            >{{ option.label }}</BButton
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
        dark,
        locale,
      }"
    >
      <BootstrapColorMode :dark="dark">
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
      </BootstrapColorMode>
    </template>
  </KitShowcase>
</template>
