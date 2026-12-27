# Vue table header filters

Use compact column filter controls over the same Vue filter model, including operator and field layouts.

These examples use `@adapttable/vue-unstyled`. Import matching feature paths
from your selected adapter so its own kit renders the controls. See
[Vue installation and providers](./getting-started.md).

`FilterHeaderControl` renders one compact search, select, boolean, range or
multi-choice control. `FilterHeaderRow` places those controls in a second
header row under the columns you supply. Import either from the native root
or `/header-filters`. The `headerFilters()` feature, whose options are
`HeaderFiltersOptions`, draws a funnel button and a popover in each header.
`headerFilters({ closeOnSelect: true })` closes a popover once a complete
choice is made, such as a select's value; by default it stays open.

`FilterHeaderControlOptions<TRow>` extends `FilterHeaderControlProps<TRow>`
with an optional `menuClassName` for multi-choice menus. The row accepts
`FilterHeaderRowProps<TRow>`; its `classNames` follow `FilterHeaderClassNames`.

Both shared inputs accept an optional `dir` (`"ltr"` or `"rtl"`). Pass the
table's current direction when a kit portals its compact controls. The row
forwards direction to every `Control` slot and its native row. Omission stays
undefined so standalone controls can preserve their inherited direction.

The compact components read and request writes through the supplied source.
Use the same source as the rest of your table so URL state, chips and host
acceptance stay coordinated. A compact select uses the neutral list-valued
filter representation; a range with no selected operator starts at a lower
bound. Multi-choice filters use a native disclosure; Escape closes it and
returns focus to its summary.

The examples on this page import from `@adapttable/vue`. A kit installs the
binding with it, and an application that imports the binding by name lists it
as well: `pnpm add @adapttable/vue`.

```vue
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
```

`useTableData` builds the source the row writes to. Give it the same `filters`
the row draws: it filters `data` by them, and `runtime.defs` and
`runtime.registry` are the definitions and filter types to hand the row. A
source built with `useFrontendData` filters only through its own `filterFn`.

The row receives projected visible columns, optional start/end column spacers,
cell styles, pin edges and sticky attributes from its caller. Enable only the
selection, reorder, expansion and actions pads that your table actually
renders. It hides when `enabled` is false or no definitions are supplied.
Mobile cards use standalone controls rather than a table-header row.

The row and cells expose `filter-header-row` and `filter-header-cell`.
`filter-header-input` targets the real input/select, a range-pair wrapper or
the multi-choice summary; `filter-header-menu` targets its choices fieldset.
The matching `filterHeaderRow`, `filterHeaderCell`, `filterHeaderInput` and
`filterHeaderMenu` class hooks style those same elements. Funnel buttons use
`filterHeaderTrigger`.

For custom kits, `useFilterHeaderControl` returns a computed
`FilterHeaderControlModel` whose `kind` identifies the text, select, multi,
range or custom-content branch. `FilterHeaderControlChrome` requires the
Search, Select, Range and Multi callbacks in `FilterHeaderSlots`. They receive
`FilterHeaderSearchProps`, `FilterHeaderSelectProps`, `FilterHeaderRangeProps`
and `FilterHeaderMultiProps`; select and multi choices use `FilterHeaderOption`.
`FilterHeaderChrome` requires the Control callback in
`FilterHeaderRowSlots<TRow>`, mounting each field in its own component scope.
The binding supplies structure and never substitutes a native control for a
missing slot.

## Explore the implementation

Use the [Vue live demo](https://adapttable.orwamahmoud.com/vue/demo/) to switch
adapters and the [Vue Feature Lab](https://adapttable.orwamahmoud.com/vue/demo/all-options/)
to compose features. The [feature index](./features.md) lists native imports and
[API reference](./api.md) documents the binding and controlled contracts.
