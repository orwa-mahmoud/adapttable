# Vue table URL state

Keep a Vue table's page, sort, search and filters in the address bar with urlState(), through the History API or your router.

Compose `urlState()` and the table reads its view from the query string and
writes every change back. A reload, a shared link and the back button land on the
same rows. A table without it keeps its view in memory.

```vue
<script setup lang="ts">
import { DataTable, type ColumnDef } from "@adapttable/vue-unstyled";
import { search } from "@adapttable/vue-unstyled/search";
import { urlState } from "@adapttable/vue-unstyled/url-state";

interface Person {
  id: string;
  name: string;
  score: number;
}
const rows: Person[] = [
  { id: "ada", name: "Ada", score: 10 },
  { id: "grace", name: "Grace", score: 20 },
];
const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true },
  { key: "score", sortable: true },
];
const rowKey = (row: Person) => row.id;
const features = [urlState({ key: "people" }), search()];
</script>

<template>
  <DataTable
    :data="rows"
    :columns="columns"
    :row-key="rowKey"
    :features="features"
    table-label="People"
  />
</template>
```

Sorting by name and searching "a" gives `?people.q=a&people.sort=name:asc`.
`standardFeatures()` includes the feature: give it the same options with
`standardFeatures({ urlState: { key: "people" } })`, or leave it out with
`standardFeatures({ urlState: false })`.

## Options

| Option    | Type              | Default     | Description                                                     |
| --------- | ----------------- | ----------- | --------------------------------------------------------------- |
| `key`     | `string`          | —           | Prefix of this table's parameters, so several share one address |
| `adapter` | `UrlStateAdapter` | History API | Where the query string is read and written                      |

Give each table on a page its own `key`. Two tables without one overwrite each
other's view, and a development build warns.

## Your router

`routerUrlAdapter` from `@adapttable/core` builds an adapter from a router's
query string and its navigation; see [your router](/react/url-state/#your-router)
for the shape. The table replaces the history entry unless a write asks for a new
one.

## What goes in the address

The [parameter reference](/react/url-state/#param-reference) lists every name. The
view itself is page, page size, search, sort, filters and grouping. Density, find,
row pins and view modes join when their feature is composed. Column layout and
collapsed groups join when you bind `useColumnLayoutUrlState` or
`useGroupCollapseUrlState`, as [saved views](./saved-views.md) shows.

`defaults` apply while the address has no value for a key. Clearing a value that
has a default writes an empty parameter, so the default does not come back.

## With a source of your own

`useFrontendData`, `useServerData` and `useQuerySource` keep their own view in
the address, with their `urlKey`, `urlAdapter` and `urlSync` options. A table
given one needs `urlState()` only for state the table itself keeps there:
density, find, row pins, view modes and saved views. Give both the same key and
adapter.
