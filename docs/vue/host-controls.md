# Vue table host-drawn controls

Bind your page's own filter, sort and search controls to a Vue table with `v-model`, keeping URL state, chips, saved views and the assistant in sync.

These examples use `@adapttable/vue-unstyled`. Import matching feature paths
from your selected adapter so its own kit renders the controls. See
[Vue installation and providers](./getting-started.md).

A page often draws controls of its own above a table: a status select in the
header, a sort menu, a search box in the navigation bar. Mark the filter
`external: true` so the table's filter UI leaves it out, create a link with
`useTableLink()`, compose `link.feature` into the table, and bind your
controls with `useFilter`, `useSort` and `useSearch`. All four come from
`@adapttable/vue/features`.

The examples on this page import from `@adapttable/vue`. A kit installs the
binding with it, and an application that imports the binding by name lists it
as well: `pnpm add @adapttable/vue`.

```vue
<script setup lang="ts">
import {
  useFilter,
  useSearch,
  useSort,
  useTableLink,
} from "@adapttable/vue/features";
import { DataTable } from "@adapttable/vue-unstyled";
import { filters } from "@adapttable/vue-unstyled/filters";

interface Invoice {
  id: string;
  number: string;
  customer: string;
  status: string;
  team: string;
  date: string;
  amount: number;
}

const invoices: Invoice[] = [
  {
    id: "1",
    number: "INV-0001",
    customer: "Acme",
    status: "unpaid",
    team: "north",
    date: "2026-03-02",
    amount: 1200,
  },
  {
    id: "2",
    number: "INV-0002",
    customer: "Globex",
    status: "paid",
    team: "south",
    date: "2026-02-14",
    amount: 480,
  },
];

const columns = [
  { key: "number", header: "Invoice" },
  { key: "customer" },
  { key: "status" },
  { key: "team" },
  { key: "date", sortable: true },
  { key: "amount", sortable: true },
];

const link = useTableLink<Invoice>();
const status = useFilter(link, "status");
const sort = useSort(link);
const search = useSearch(link);

const features = [
  filters<Invoice>([
    {
      key: "status",
      type: "select",
      label: "Status",
      // Drawn by this page, not by the Filters popover.
      external: true,
      options: [
        { value: "paid", label: "Paid" },
        { value: "unpaid", label: "Unpaid" },
      ],
    },
    // Stays in the Filters popover.
    { key: "team", type: "select", label: "Team", options: "auto" },
  ]),
  link.feature,
];

const rowKey = (row: Invoice) => row.id;
</script>

<template>
  <header>
    <select v-model="status.value" aria-label="Status">
      <option :value="undefined">Any status</option>
      <option
        v-for="option in status.options"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}
      </option>
    </select>
    <select v-model="sort.value" aria-label="Sort by">
      <option :value="undefined">Unsorted</option>
      <option
        v-for="option in sort.options"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}
      </option>
    </select>
    <button
      type="button"
      :disabled="sort.value === undefined"
      @click="sort.toggleDirection()"
    >
      {{ sort.direction === "desc" ? "Newest first" : "Oldest first" }}
    </button>
    <input v-model="search.value" type="search" aria-label="Search invoices" />
  </header>
  <DataTable
    :data="invoices"
    :columns="columns"
    :row-key="rowKey"
    :searchable="false"
    :features="features"
  />
</template>
```

`:searchable="false"` hides the table's own search box, so the page's box is
the only one. Leave it on to have both: they show the same term.

## The link

`useTableLink<TRow>()` returns one link for one table; compose `link.feature`
into that table's `features`. Call it in `setup`. The table can sit anywhere:
pass `link` down as a prop or with `provide`.

Before the table mounts, every control reports `ready: false`, shows empty
values, and its setters warn in development instead of writing. After that,
every change reaches the controls, whatever made it: a chip's remove button,
a header click, the URL, the assistant, a saved view. Composing the same
`link.feature` into a second mounted table throws.

## Controls

Each composable returns a reactive object. Read its fields in templates
directly; `value` (and `useViews`' `mode`) is writable, so `v-model` binds
it.

| Composable                         | Fields                                                                                                                                                                                                                                                                                                                     |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useFilter(link, key)`             | `ready`, `key`, `label`, `type`, `placeholder`, `options`, `loadingOptions`, `value` (writable), `active`, `set(value)`, `clear()`, `range`. Binds the filter declared under `key`; any declared filter works, an `external` one is drawn only by you.                                                                     |
| `useSort(link)`                    | `ready`, `options` (every sortable column as `{ value, label }`), `value` (the sorted key, writable — writing keeps the direction), `direction`, `set(key, direction?)` (`"asc"` when omitted, `undefined` clears), `toggleDirection()`, `clear()`. With two or more sort levels, `value` and `direction` are `undefined`. |
| `useSearch(link, { debounceMs? })` | `ready`, `value` (the typed text, writable), `set(text)`, `clear()`. A typed term commits, trimmed, after `debounceMs` (300 ms by default) or when the box loses focus; `clear()` commits at once.                                                                                                                         |
| `usePagination(link)`              | `ready`, `page` and `limit` (writable), `totalPages`, `defaultLimit`, `pageSizeOptions`, `total` (`undefined` when the source cannot count), `fromIndex`, `toIndex`, `onPageChange(page)`, `onLimitChange(limit)`: the props of each kit's `PaginationFooter`. See [pagination](./pagination.md#draw-your-own-pager).      |
| `useViews(link)`                   | The view modes and the active row; see [custom layouts](./custom-layouts.md).                                                                                                                                                                                                                                              |

`useSort` binds a sort by one column. While a multi-sort holds two or more levels,
`value` and `direction` read `undefined`, as they do for an unsorted table; `set(key)`
replaces every level with that one, and `toggleDirection()` changes nothing. A
template ref on the table gives all of them, as `getView()?.sortLevels`.

`useFilter` options follow the definition: a static list as written,
`"auto"` as the distinct values the frontend data holds, or an async loader's
list once it resolves — `loadingOptions` is `true` until then. The loader
runs once per table, shared with the Filters popover.

`clear()` clears every state key of the filter, operator and range bounds
included. For `dateRange` and `numberRange`, `range` exposes `start`, `end`,
`setStart(value)` and `setEnd(value)`, so each end binds to its own input:

```vue
<script setup lang="ts">
import { type TableLink, useFilter } from "@adapttable/vue/features";

const props = defineProps<{ link: TableLink<unknown> }>();
// Declared as { key: "dueAt", type: "dateRange", external: true }.
const due = useFilter(props.link, "dueAt");

function setBound(end: "start" | "end", event: Event): void {
  const value = (event.target as HTMLInputElement).value || undefined;
  if (end === "start") due.range?.setStart(value);
  else due.range?.setEnd(value);
}
</script>

<template>
  <input
    type="date"
    aria-label="Due from"
    :value="due.range?.start"
    @change="setBound('start', $event)"
  />
  <input
    type="date"
    aria-label="Due until"
    :value="due.range?.end"
    @change="setBound('end', $event)"
  />
</template>
```

## What stays the same

- **URL state.** Values write the same parameters as the built-in controls:
  `f_<key>` for a filter (`From`/`To` or `Min`/`Max` suffixes for ranges),
  `sort`, and `q`.
- **Chips.** An active external filter keeps its chip; removing the chip
  clears your control.
- **Saved views** capture and restore external filters, the sort and the
  search ([saved views](./saved-views.md)).
- **The assistant.** An external filter keeps its catalog entry. When the
  agent calls `view.setFilters`, `view.setSortLevels` or `view.setSearch`, your
  controls show the new values ([assistant](./assistant.md)).

An `external` filter leaves the Filters popover and drawer, the AND/OR
builder, the header filter row and the header funnel. When every declared
filter is external, the Filters button is hidden.

## Related

[Filtering](./filtering.md) · [Sorting and search](./sorting.md) ·
[Custom layouts](./custom-layouts.md) · [API reference](./api.md)
