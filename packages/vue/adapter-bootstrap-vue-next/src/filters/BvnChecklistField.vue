<script setup lang="ts" generic="TRow">
import {
  type DataTableClassNames,
  type FilterFieldOptions,
  filterLabel,
} from "@adapttable/vue/adapter";
import { BFormGroup } from "bootstrap-vue-next";

import { BvnChecklistFilter } from "./BvnChecklistFilter";

defineOptions({ name: "BvnChecklistField" });
const props = defineProps<
  FilterFieldOptions<TRow> & { classNames?: DataTableClassNames }
>();
</script>

<template>
  <BFormGroup
    :label="filterLabel(props.def)"
    :class="props.classNames?.filterField"
    data-adapttable-part="filter-field"
  >
    <BvnChecklistFilter
      :def="props.def"
      :source="props.source"
      :labels="props.labels"
      :class-names="props.classNames"
    />
  </BFormGroup>
</template>
