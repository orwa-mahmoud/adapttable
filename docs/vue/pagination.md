# Vue table pagination and infinite loading

Page Vue tables or use infinite loading with reactive sources, synchronized query state and native page controls.

The native table renders page controls for `paginationMode="paged"`. `defaults.limit` supplies the initial page size; source and URL state own later changes. A table given a `source` starts with that source's own: pass `defaults` to `useServerData`, not to the table; development warns otherwise.

```vue
<script setup lang="ts">
import { shallowRef } from "vue";
import { DataTable, type ColumnDef } from "@adapttable/vue-unstyled";
import { urlState } from "@adapttable/vue-unstyled/url-state";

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
const features = [urlState({ key: "people" })];
</script>

<template>
  <DataTable
    :data="rows"
    :columns="columns"
    :row-key="rowKey"
    table-label="People"
    pagination-mode="paged"
    :defaults="{ limit: 10 }"
    :features="features"
  />
</template>
```

Use `paginationMode="infinite"` for the infinite layout. A frontend source pages its supplied rows locally; a server source receives the query and publishes the returned rows and total. A `useServerData` or `useQuerySource` source pages as the table says, unless it was given a `paginationMode` of its own; load-more over one starts from the first page. A total is the number of matching rows, not the length of the current page. The table never creates your endpoint.

An endpoint that pages by cursor hands `useServerData` its `nextCursor` and declares `supports: { cursor: true }`. With `total: 0` the pager counts the pages visited plus the next one and shows no row range.

Changing search or filters resets the query to the first page. `urlState({ key })` keeps the page in the address; give independent tables distinct keys, or leave the feature out for local-only state. With `cards()` and the default `paginationMode="auto"`, mobile cards use infinite loading in place of the desktop pager; see [mobile cards](./mobile-cards.md) and [data tiers](./data-tiers.md).

## Draw your own pager

The examples on this page import from `@adapttable/vue`. A kit installs the
binding with it, and an application that imports the binding by name lists it
as well: `pnpm add @adapttable/vue`.

`:pager="false"` leaves the built-in pager out while the table keeps paging
the same source, URL keys and agent commands included. To place the kit's
pager elsewhere, link the table and bind the kit's `PaginationFooter` to
`usePagination`:

```vue
<script setup lang="ts">
import {
  DataTable,
  PaginationFooter, // every kit exports its pager
  type ColumnDef,
} from "@adapttable/vue-unstyled";
import { usePagination, useTableLink } from "@adapttable/vue/features";

interface Invoice {
  id: string;
  customer: string;
  amount: number;
}

const invoices: Invoice[] = [
  { id: "INV-1", customer: "Atelier North", amount: 1250 },
  { id: "INV-2", customer: "Common Ground", amount: 810 },
];
const columns: ColumnDef<Invoice>[] = [{ key: "customer" }, { key: "amount" }];
const rowKey = (row: Invoice) => row.id;
const link = useTableLink<Invoice>();
const pagination = usePagination(link);
</script>

<template>
  <DataTable
    :data="invoices"
    :columns="columns"
    :row-key="rowKey"
    :pager="false"
    :features="[link.feature]"
  />
  <footer><PaginationFooter v-bind="pagination" /></footer>
</template>
```

`PaginationFooter` also takes `labels` and `classNames`, as the table does.

## Try the native adapters

Use the [live demo](/vue/demo/) or [Feature Lab](/vue/demo/all-options/) to switch all thirteen Vue kits. Dedicated kit examples show the same feature with each UI kit’s controls.
