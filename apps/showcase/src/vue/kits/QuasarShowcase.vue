<script setup lang="ts">
import { DataTable } from "@adapttable/quasar";
import { cards } from "@adapttable/quasar/cards";
import { columnMenu } from "@adapttable/quasar/column-menu";
import { densityChooser } from "@adapttable/quasar/density";
import { fullscreen } from "@adapttable/quasar/fullscreen";
import { search } from "@adapttable/quasar/search";
import { selection } from "@adapttable/quasar/selection";
import { urlState } from "@adapttable/quasar/url-state";
import { QBadge, QBtn } from "quasar";
import { h } from "vue";

import type { Order } from "../workspace/data";
import KitShowcase from "./KitShowcase.vue";
const features = [
  urlState({ key: "kit-quasar-orders" }),
  search(),
  cards(),
  columnMenu(),
  densityChooser(),
  fullscreen(),
];
const statusType = {
  Review: "amber-9",
  Ready: "positive",
  Dispatched: "primary",
} as const;
function renderStatus(row: Order, label: string) {
  return h(QBadge, {
    color: statusType[row.status],
    textColor: "white",
    rounded: true,
    label,
    "data-order-status": row.status,
  });
}
</script>

<template>
  <KitShowcase
    name="Quasar"
    kit="quasar"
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
          <QBtn
            v-for="option in control.options"
            :key="option.value"
            :outline="control.value !== option.value"
            :color="control.value === option.value ? 'primary' : undefined"
            size="sm"
            no-caps
            unelevated
            v-bind="{
              'aria-pressed': control.value === option.value,
              lang: control.key === 'lang' ? option.value : undefined,
              onClick: () => onChange(control.key, option.value),
            }"
            >{{ option.label }}</QBtn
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
      }"
    >
      <DataTable
        v-bind="tableProps"
        :features="[selection({ selectedIds, onSelectionChange }), ...features]"
        @update:column-layout="onColumnLayoutChange"
      />
    </template>
  </KitShowcase>
</template>
