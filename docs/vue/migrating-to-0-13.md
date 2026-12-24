# Migrate Vue tables to 0.13

`@adapttable/vue` 0.13 changes four things: a passed column layout is applied by
a layout feature, a row is drawn again when its object changes, header filters
own the filter fields, and the Columns menu marks its state with `data-active`.
Kits have version numbers of their own; the release that depends on the 0.13
binding has all four.

## Add the feature that applies a column layout

A kit table applies the hidden columns, order, pins and widths of
`columnLayout` or `defaultColumnLayout` when one of these features is composed:
`columnLayout()`, `columnMenu()`, `resizableColumns()`, `fitColumns()`,
`collapsibleColumnGroups()`, `contextMenu()` or `savedViews()`. A table with
none of them draws its declared columns under the layout's display names, and
says so in development.

The `collapsibleColumnGroups` table prop follows the same rule: beside
`columnGroups()` alone it draws no toggle. Compose `collapsibleColumnGroups()`,
which draws the headings and their toggles.

```bash
npx @adapttable/cli migrate-column-layout src
```

The command adds `columnLayout()` to each table that passes a layout and has no
such feature. It draws no control, so the table looks as it did. Each
table of a file is read on its own. A table whose features the command cannot
find is listed with its file, its line and the reason, and so is one whose features are
written in the template of a component without `<script setup>`, which cannot call
an import. `--check` lists the changes without writing them. The command does not see a table in a file that imports
nothing from a kit, or in a template joined from several strings.

```vue
<script setup lang="ts">
import { DataTable, type ColumnDef } from "@adapttable/vue-unstyled";
import { columnLayout } from "@adapttable/vue-unstyled/column-layout";

interface Person {
  id: string;
  name: string;
  email: string;
}

const rows: Person[] = [{ id: "ada", name: "Ada", email: "ada@example.com" }];
const columns: ColumnDef<Person>[] = [{ key: "name" }, { key: "email" }];
const layout = { hidden: ["email"] };
const features = [columnLayout()];
</script>

<template>
  <DataTable
    :data="rows"
    :columns="columns"
    :row-key="(person: Person) => person.id"
    :features="features"
    :default-column-layout="layout"
  />
</template>
```

## Replace a row to change it

Every table draws a row again when its object changes. A table with windowing,
grouping, tree rows, row details, pinned rows or row styling follows the same
rule as a plain one: writing to a plain row object and handing over a new array
that holds the same object leaves the row as it was drawn.

```diff
- rows.value[0].score = 40;
- rows.value = [...rows.value];
+ rows.value = rows.value.map((row, index) =>
+   index === 0 ? { ...row, score: 40 } : row
+ );
```

Reactive row objects need no change: a write to one redraws its row.

## Keep the filter fields in the panel

In a desktop table that composes `headerFilters()`, the filter panel holds the
AND/OR builder and leaves the fields to the column headers. Phone cards keep the
fields in the panel. `fields: true` draws them in the panel on desktop as well:

```diff
- const features = [filters<Person>(defs), headerFilters()];
+ const features = [filters<Person>(defs, { fields: true }), headerFilters()];
```

## Style the Columns menu by its state

The show and pin buttons of the Columns menu, and the fullscreen button, say what
a press does in their name and carry no `aria-pressed`. A stylesheet that marks
them reads `data-active`:

```diff
- [data-adapttable-part="column-menu-pin"][aria-pressed="true"] {
+ [data-adapttable-part="column-menu-pin"][data-active] {
    color: rebeccapurple;
  }
```
