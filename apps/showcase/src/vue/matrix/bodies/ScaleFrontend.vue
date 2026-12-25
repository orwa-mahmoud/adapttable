<script setup lang="ts">
/** The frontend tier: every row in memory, windowed. */
import { computed, shallowRef } from "vue";

import {
  type BigPerson,
  makeBigList,
  SCALE_DEFAULT_MAX_HEIGHT,
  SCALE_EDITING_LABEL,
  SCALE_UPDATE_LABEL,
  SCALE_UPDATED_BUDGET,
  scaleParams,
  scalePlaceholder,
  scaleRowKey,
  scaleRowLimit,
  scaleShowsControls,
  withScaleBudget,
} from "../../../shared/scaleScenario";
import { KitTable } from "../KitTable";
import { TABLE_PRESENTATION } from "../data";
import { scaleColumns } from "../scaleColumns";
import { scaleWindowFeatures } from "../scaleWindow";
import { useShowcaseKit } from "../showcaseKit";

const kit = useShowcaseKit();
const params = scaleParams("vue");
/** The buttons the benchmark presses: a one-row update and cell editing. */
const controls = scaleShowsControls(params);
const columns = scaleColumns(params.cols, params.edit || controls);
const rows = shallowRef<readonly BigPerson[]>(makeBigList(params.total));
const first = rows.value[0];
const limit = scaleRowLimit(params);
const editingOn = shallowRef(params.edit);

/** The host's write: one row's budget, as a patch. */
function setBudget(row: BigPerson, budget: number): void {
  rows.value = withScaleBudget(rows.value, row, budget);
}

const editingFeature = kit.editing<BigPerson>((row, _key, value) => {
  setBudget(row, Number(value));
});
const fixedFeatures = [
  ...(params.nav
    ? [kit.cellNavigation(), kit.findInTable({ button: true })]
    : []),
  ...scaleWindowFeatures(kit, params),
];
const features = computed(() => [
  ...fixedFeatures,
  ...(editingOn.value ? [editingFeature] : []),
]);
</script>

<template>
  <div v-if="controls && first" class="hint-row">
    <button
      type="button"
      class="seg__btn"
      @click="setBudget(first, SCALE_UPDATED_BUDGET)"
    >
      {{ SCALE_UPDATE_LABEL }}
    </button>
    <button type="button" class="seg__btn" @click="editingOn = true">
      {{ SCALE_EDITING_LABEL }}
    </button>
  </div>
  <KitTable
    v-bind="TABLE_PRESENTATION"
    table-label="People"
    :url-sync="false"
    :pagination-mode="params.paged ? 'paged' : 'infinite'"
    :search-placeholder="scalePlaceholder(params.total)"
    :data="rows"
    :columns="columns"
    :row-key="scaleRowKey"
    :max-height="params.maxHeight ?? SCALE_DEFAULT_MAX_HEIGHT"
    :defaults="{ limit }"
    :features="features"
  />
</template>
