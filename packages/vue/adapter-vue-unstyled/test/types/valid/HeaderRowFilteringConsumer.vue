<script setup lang="ts">
import { type ColumnDef, type FilterDef, useTableData } from "@adapttable/vue";
import { resolveLabels } from "@adapttable/vue/adapter";
import { FilterHeaderRow } from "@adapttable/vue-unstyled/header-filters";

interface Person {
  id: string;
  name: string;
}
const props = defineProps<{ people: readonly Person[] }>();
const columns: readonly ColumnDef<Person>[] = [{ key: "name" }];
const filters: readonly FilterDef<Person>[] = [
  { key: "name", type: "text", label: "Name" },
];
const { source, runtime } = useTableData<Person>(() => ({
  data: props.people,
  columns,
  filters,
  getRowId: (person) => person.id,
}));
const labels = resolveLabels(undefined);
</script>
<template>
  <table>
    <thead>
      <tr>
        <th scope="col">Name</th>
      </tr>
      <FilterHeaderRow
        :columns="columns"
        :defs="runtime.defs"
        :registry="runtime.registry"
        :source="source"
        :labels="labels"
        :class-names="{ filterHeaderInput: 'compact-search' }"
      />
    </thead>
    <tbody>
      <tr v-for="person in source.rows" :key="person.id">
        <td>{{ person.name }}</td>
      </tr>
    </tbody>
  </table>
</template>
