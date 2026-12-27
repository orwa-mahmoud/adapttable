# Vue table search

Add a search box to a Vue table with search(): debounced typing, a term in the address bar, and server sources.

Compose `search()` and the kit draws its own search field in the toolbar. A
table over `data` keeps the rows that contain the term; a server source receives
it as `query.search`.

```vue
<script setup lang="ts">
import { DataTable, type ColumnDef } from "@adapttable/vue-unstyled";
import { search } from "@adapttable/vue-unstyled/search";

interface Person {
  id: string;
  name: string;
  city: string;
}
const rows: Person[] = [
  { id: "ada", name: "Ada", city: "London" },
  { id: "grace", name: "Grace", city: "New York" },
];
const columns: ColumnDef<Person>[] = [{ key: "name" }, { key: "city" }];
const rowKey = (row: Person) => row.id;
const getSearchText = (row: Person) => `${row.name} ${row.city}`;
const features = [search()];
</script>

<template>
  <DataTable
    :data="rows"
    :columns="columns"
    :row-key="rowKey"
    :features="features"
    :get-search-text="getSearchText"
    search-placeholder="Search by name or city…"
    :search-debounce-ms="200"
    table-label="People"
  />
</template>
```

## Table props the feature reads

| Prop                | Type                    | Default                    | Description                                              |
| ------------------- | ----------------------- | -------------------------- | -------------------------------------------------------- |
| `searchPlaceholder` | `string`                | `labels.searchPlaceholder` | Placeholder of the field                                 |
| `searchDebounceMs`  | `number`                | `300`                      | Quiet time before the typed term is searched             |
| `searchable`        | `boolean`               | `true`                     | `false` hides the field while the feature stays composed |
| `getSearchText`     | `(row: TRow) => string` | the row's own values       | The text a row of `data` is searched by                  |
| `defaults.search`   | `string`                | —                          | The term a table starts with                             |

Typing updates the field at once. After the quiet time the trimmed term is
committed: the table returns to page 1, and a table with
[`urlState()`](./url-state.md) writes it as `q`. A change from outside, such as
the back button or a saved view, updates the field.

## Without the feature

A table without `search()` draws no field. A term set by `defaults`, by a link or
by your own control still narrows the rows. To place a search box elsewhere on
the page, bind one with `useSearch`; see [host-drawn controls](./host-controls.md).

## Search or find

Search hides the rows that do not match. `findInTable()` keeps every row and
walks the matching cells of the loaded ones; see [navigation](./navigation.md).
