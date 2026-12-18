<script setup lang="ts" generic="TRow">
import {
  type DataTableClassNames,
  defaultFilterRegistry,
  FILTER_FIELD_PARTS,
  type FilterFieldOptions,
  filterWidgetKind,
} from "@adapttable/vue/adapter";

import BvnBasicFilterField from "./BvnBasicFilterField.vue";
import BvnChecklistField from "./BvnChecklistField.vue";

defineOptions({ name: "BvnFilterField" });
const props = defineProps<
  FilterFieldOptions<TRow> & { classNames?: DataTableClassNames }
>();
</script>

<template>
  <BvnChecklistField
    v-if="
      filterWidgetKind(props.def, props.registry ?? defaultFilterRegistry) ===
      'checklist'
    "
    v-bind="props"
  />
  <BvnBasicFilterField v-else v-bind="props" :parts="FILTER_FIELD_PARTS" />
</template>
