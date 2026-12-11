<script setup lang="ts">
/** The frontend tier: every row in memory, windowed. */
import {
  makeBigList,
  scaleParams,
  scalePlaceholder,
  scaleRowKey,
  scaleRowLimit,
} from "../../../shared/scaleScenario";
import { TABLE_PRESENTATION } from "../data";
import { scaleColumns } from "../scaleColumns";
import { useShowcaseKit } from "../showcaseKit";

const kit = useShowcaseKit();
const params = scaleParams("vue");
const columns = scaleColumns(params.cols);
const rows = makeBigList(params.total);
const limit = scaleRowLimit(params);
const features = [
  ...(params.nav
    ? [kit.cellNavigation(), kit.findInTable({ button: true })]
    : []),
  ...(params.virtual === undefined
    ? []
    : [
        kit.virtualize(
          params.virtual
            ? {
                estimateRowSize: 48,
                virtualizeColumns: params.virtualCols,
              }
            : false
        ),
      ]),
];
</script>

<template>
  <component
    :is="kit.DataTable"
    v-bind="TABLE_PRESENTATION"
    table-label="People"
    :url-sync="false"
    :pagination-mode="params.paged ? 'paged' : 'infinite'"
    :search-placeholder="scalePlaceholder(params.total)"
    :data="rows"
    :columns="columns"
    :row-key="scaleRowKey"
    :max-height="params.maxHeight ?? 480"
    :defaults="{ limit }"
    :features="features"
  />
</template>
