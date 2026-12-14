<script setup lang="ts">
/** The frontend tier: every row in memory, windowed. */
import {
  makeBigList,
  SCALE_DEFAULT_MAX_HEIGHT,
  scaleParams,
  scalePlaceholder,
  scaleRowKey,
  scaleRowLimit,
} from "../../../shared/scaleScenario";
import { TABLE_PRESENTATION } from "../data";
import { scaleColumns } from "../scaleColumns";
import { scaleWindowFeatures } from "../scaleWindow";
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
  ...scaleWindowFeatures(kit, params),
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
    :max-height="params.maxHeight ?? SCALE_DEFAULT_MAX_HEIGHT"
    :defaults="{ limit }"
    :features="features"
  />
</template>
