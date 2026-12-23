# Migrate Vue tables to 0.13

`@adapttable/vue` 0.13 changes two things: a passed column layout is applied by
a layout feature, and a row is drawn again when its object changes. Kits have
version numbers of their own; the release that depends on the 0.13 binding has
both changes.

## Add the feature that applies a column layout

A kit table applies the hidden columns, order, pins and widths of
`columnLayout` or `defaultColumnLayout` when one of these features is composed:
`columnLayout()`, `columnMenu()`, `resizableColumns()`, `fitColumns()`,
`collapsibleColumnGroups()`, `contextMenu()` or `savedViews()`. A table with
none of them draws its declared columns under the layout's display names, and
says so in development.

```bash
npx @adapttable/cli migrate-column-layout src
```

The command adds `columnLayout()` to each table that passes a layout and has no
such feature. It draws no control, so the table looks as it did. A table whose
features the command cannot find is listed with its line, and `--check` lists
the changes without writing them.

```vue
<script setup lang="ts">
import type { ColumnLayoutState } from "@adapttable/core";
import { DataTable, type ColumnDef } from "@adapttable/vue-unstyled";
import { columnLayout } from "@adapttable/vue-unstyled/column-layout";

interface Person {
  id: string;
  name: string;
  email: string;
}

const rows: Person[] = [{ id: "ada", name: "Ada", email: "ada@example.com" }];
const columns: ColumnDef<Person>[] = [{ key: "name" }, { key: "email" }];
const layout: Partial<ColumnLayoutState> = { hidden: ["email"] };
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
