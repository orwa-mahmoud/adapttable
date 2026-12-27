<script setup lang="ts">
import "../hostControls.css";

import { textFilterSpecs } from "@adapttable/vue/adapter";
import { type ColumnInput, DataTable } from "@adapttable/vue-unstyled";
import { cards } from "@adapttable/vue-unstyled/cards";
import {
  filtersDeclared,
  textFilterWidget,
} from "@adapttable/vue-unstyled/filters";
import { search } from "@adapttable/vue-unstyled/search";

interface Person {
  id: string;
  name: string;
}

const rows: Person[] = [
  { id: "1", name: "Ada" },
  { id: "2", name: "Grace" },
];

const columns: ColumnInput<Person>[] = [{ key: "name" }];

const features = [
  search(),
  cards(),
  filtersDeclared(
    [textFilterWidget],
    textFilterSpecs()
  )<Person>([{ key: "name", type: "text" }]),
];
</script>

<template>
  <div class="host-controls">
    <header>
      <h1>Declared filters</h1>
      <p>A table whose filter engine holds only the text specs it declares.</p>
    </header>
    <main>
      <DataTable
        :data="rows"
        :columns="columns"
        :row-key="(row: Person) => row.id"
        :features="features"
        table-label="People"
      />
    </main>
  </div>
</template>
