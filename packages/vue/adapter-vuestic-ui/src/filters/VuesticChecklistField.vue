<script setup lang="ts" generic="TRow">
import {
  type DataTableClassNames,
  type FilterFieldOptions,
  filterLabel,
} from "@adapttable/vue/adapter";

import { VuesticChecklistFilter } from "./VuesticChecklistFilter";

defineOptions({ name: "VuesticChecklistField" });
const props = defineProps<
  FilterFieldOptions<TRow> & { classNames?: DataTableClassNames }
>();
</script>

<template>
  <fieldset
    :class="['adapttable-vuestic-ui-fieldset', props.classNames?.filterField]"
    data-adapttable-part="filter-field"
  >
    <legend class="va-input-label">{{ filterLabel(props.def) }}</legend>
    <VuesticChecklistFilter
      :def="props.def"
      :source="props.source"
      :labels="props.labels"
      :class-names="props.classNames"
    />
  </fieldset>
</template>
