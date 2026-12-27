<script setup lang="ts">
import { DataTable } from "@adapttable/vue-ark-ui";
import { cards } from "@adapttable/vue-ark-ui/cards";
import { columnMenu } from "@adapttable/vue-ark-ui/column-menu";
import { densityChooser } from "@adapttable/vue-ark-ui/density";
import { fullscreen } from "@adapttable/vue-ark-ui/fullscreen";
import { search } from "@adapttable/vue-ark-ui/search";
import { selection } from "@adapttable/vue-ark-ui/selection";
import { urlState } from "@adapttable/vue-ark-ui/url-state";
import { ark } from "@ark-ui/vue/factory";
import { h } from "vue";

import type { Order } from "../workspace/data";
import KitShowcase from "./KitShowcase.vue";
const features = [
  urlState({ key: "kit-ark-ui-orders" }),
  search(),
  cards(),
  columnMenu(),
  densityChooser(),
  fullscreen(),
];
function renderStatus(row: Order, label: string) {
  return h(
    ark.span,
    {
      class: "vue-kit-preview__status",
      "data-order-status": row.status,
    },
    () => label
  );
}
</script>

<template>
  <KitShowcase
    name="Ark UI"
    kit="ark-ui"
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
          <ark.button
            v-for="option in control.options"
            :key="option.value"
            class="vue-kit-preview__ark-choice"
            v-bind="{
              type: 'button',
              'aria-pressed': control.value === option.value,
              lang: control.key === 'lang' ? option.value : undefined,
              onClick: () => onChange(control.key, option.value),
            }"
            >{{ option.label }}</ark.button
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
