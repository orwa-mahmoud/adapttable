<script setup lang="ts" generic="TRow">
import {
  type DataTableClassNames,
  defaultFilterRegistry,
  FILTER_FIELD_PARTS,
  type FilterFieldOptions,
  filterWidgetKind,
} from "@adapttable/vue/adapter";

import VuesticBasicFilterField from "./VuesticBasicFilterField.vue";
import VuesticChecklistField from "./VuesticChecklistField.vue";

defineOptions({ name: "VuesticFilterField" });
const props = defineProps<
  FilterFieldOptions<TRow> & { classNames?: DataTableClassNames }
>();
</script>

<template>
  <VuesticChecklistField
    v-if="
      filterWidgetKind(props.def, props.registry ?? defaultFilterRegistry) ===
      'checklist'
    "
    v-bind="props"
  />
  <VuesticBasicFilterField v-else v-bind="props" :parts="FILTER_FIELD_PARTS" />
</template>
