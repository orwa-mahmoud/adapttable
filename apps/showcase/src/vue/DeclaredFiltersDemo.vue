<script setup lang="ts">
import { textFilterSpecs } from "@adapttable/vue/adapter";
import { type ColumnInput, DataTable } from "@adapttable/vue-unstyled";
import {
  filtersDeclared,
  textFilterWidget,
} from "@adapttable/vue-unstyled/filters";

interface Person {
  id: string;
  name: string;
}

const rows: Person[] = [
  { id: "1", name: "Ada" },
  { id: "2", name: "Grace" },
];

const columns: ColumnInput<Person>[] = [{ key: "name", header: "Name" }];

const features = [
  filtersDeclared(
    [textFilterWidget],
    textFilterSpecs()
  )<Person>([{ key: "name", type: "text" }]),
];
</script>

<template>
  <DataTable
    :data="rows"
    :columns="columns"
    :row-key="(row: Person) => row.id"
    :url-sync="false"
    :features="features"
    table-label="People"
  />
</template>
