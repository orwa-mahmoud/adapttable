# Vue table sorting and search

Sort Vue table columns, compose multi-sort and search reactive data with shared query state and native controls.

Sorting is built into the native Vue table. Mark individual columns `sortable`; the adapter renders the sort controls. The search field is the [`search()`](./search.md) feature. This example starts with Name ascending and composes `multiSort()` so Shift-click adds a column to the sort. The browser URL can override initial defaults.

```vue
<script setup lang="ts">
import { shallowRef } from "vue";
import { DataTable, type ColumnDef } from "@adapttable/vue-unstyled";
import { urlState } from "@adapttable/vue-unstyled/url-state";
import { multiSort } from "@adapttable/vue-unstyled/multi-sort";

interface Person {
  id: string;
  name: string;
  score: number;
}
const rows = shallowRef<readonly Person[]>([
  { id: "ada", name: "Ada", score: 10 },
  { id: "grace", name: "Grace", score: 20 },
]);
const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true },
  { key: "score", sortable: true },
];
const rowKey = (row: Person) => row.id;
const features = [urlState({ key: "people" }), multiSort()];
</script>

<template>
  <DataTable
    :data="rows"
    :columns="columns"
    :row-key="rowKey"
    table-label="People"
    :features="features"
    :defaults="{ sortLevels: [{ key: 'name', dir: 'asc' }] }"
  />
</template>
```

With `search()` composed, `:searchable="false"` omits the search field, and `getSearchText` chooses the text searched for each row. `searchDebounceMs` controls the draft delay, and `searchPlaceholder` sets the search box placeholder ahead of the `searchPlaceholder` label. With a supplied server source, query changes request data from the host; the table does not download the complete dataset to sort it.

Every kit's sortable header shows an arrow for the column's direction, and a faint one while it is not sorted. A custom header owns its sort control: draw the direction from `sortDir` (undefined while the column is not sorted) and the place in a multi-sort from `sortIndex`, and invoke the provided `toggleSort` callback instead of changing the row array. For headless surfaces, use the sorting state and requests exposed by `useDataTable`; see the [API](./api.md).

To sort or search from controls of your own, bind them with `useSort(link)`
and `useSearch(link)` — see [host-drawn controls](./host-controls.md). `useSort` binds a
one-column sort: while two or more columns are sorted, its `value` and `direction` are
`undefined`.

## Try the native adapters

Use the [live demo](/vue/demo/) or [Feature Lab](/vue/demo/all-options/) to switch all thirteen Vue kits. Dedicated kit examples show the same feature with each UI kit’s controls.
