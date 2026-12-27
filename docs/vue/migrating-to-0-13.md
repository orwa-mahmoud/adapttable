# Migrate Vue tables to 0.13

In 0.13 a plain table is smaller, because three more parts are features: the
table state in the address bar, the search box and the phone cards. A sort is
one list of levels everywhere. Kits have version numbers of their own; the
release that depends on the 0.13 binding has every change on this page. Links
and saved views written by 0.12 open the same view.

## Keep the address: compose `urlState()`

A table without `urlState()` keeps its page, sort, search and filters in memory.
It no longer writes them to the address bar, so a reload or a shared link opens the
default view, and nothing in the code points to it. Every table whose view belongs in
the address composes `urlState()`; the command below adds it.

## Run the command

```bash
npx @adapttable/cli migrate-v6 src
```

It gives every table the features it needs to look and work as it did, moves
the address props into `urlState()`, and rewrites the old sort calls, in script
files and in `.vue` components. It names each place it leaves, with the file,
the line and the reason, such as a table whose features are written in the
template of a component without `<script setup>`, which cannot call an import.
`--check` lists the changes without writing them. The command does not see a
table in a file that imports nothing from a kit.

## Compose the address, the search box and the cards

| Feature      | Import                        | What it brings                                           |
| ------------ | ----------------------------- | -------------------------------------------------------- |
| `urlState()` | `@adapttable/<kit>/url-state` | The view in the address bar: page, sort, search, filters |
| `search()`   | `@adapttable/<kit>/search`    | The search box                                           |
| `cards()`    | `@adapttable/<kit>/cards`     | One card per row on a phone, and the **Sort by** select  |

`standardFeatures()` includes all three. A table without them keeps its view in
memory, has no search box, and scrolls sideways on a phone. A development build
names the missing feature when the table is given something only that feature
reads.

```diff
  <script setup lang="ts">
  import { DataTable } from "@adapttable/vue-unstyled";
+ import { cards } from "@adapttable/vue-unstyled/cards";
+ import { search } from "@adapttable/vue-unstyled/search";
+ import { urlState } from "@adapttable/vue-unstyled/url-state";

- const features = [selection()];
+ const features = [urlState({ key: "people" }), search(), cards(), selection()];
  </script>

  <template>
    <DataTable
      :data="rows"
      :columns="columns"
      :row-key="rowKey"
      :features="features"
-     url-key="people"
    />
  </template>
```

| 0.12                               | 0.13                                                |
| ---------------------------------- | --------------------------------------------------- |
| `url-key="people"`                 | `urlState({ key: "people" })`                       |
| `:url-adapter="adapter"`           | `urlState({ adapter })`                             |
| `:url-sync="false"`                | leave `urlState()` out                              |
| `:url-sync="false"` and the preset | `standardFeatures({ urlState: false })`             |
| `url-key="people"` and the preset  | `standardFeatures({ urlState: { key: "people" } })` |

`searchable`, `searchPlaceholder` and `searchDebounceMs` configure `search()`.
`mobileBreakpoint`, `forceMobile`, `sortByOptions`, a column's `mobileLabel` and
`hideOnMobile`, and the `card` slot configure `cards()`.

A table given a `source` needs `urlState()` only for state the table itself keeps
in the address: `densityChooser()`, `findInTable()`, `rowPinning()`,
`savedViews()` and `views()`. The source composables keep their own `urlKey`,
`urlAdapter` and `urlSync`.

The `defaults` a `nestedTable()` passes hold no `urlSync`. Spreading them needs no
change; code that reads `defaults.urlSync` leaves it out.

## Compose three features in place of props

| 0.12                        | 0.13                                              |
| --------------------------- | ------------------------------------------------- |
| `<DataTable multi-sort>`    | `multiSort()` from `/multi-sort`                  |
| `<DataTable fit-columns>`   | `fitColumns()` from `/fit-columns`                |
| `collapsible-column-groups` | `collapsibleColumnGroups()` from `/column-groups` |

## Read and set the sort as a list

`sortLevels` holds the sort and `setSortLevels` sets it, on a source, a table, a
query and in `defaults`. A one-column sort is a list of one level, and an empty
list is no sort.

| 0.12                                          | 0.13                                                                 |
| --------------------------------------------- | -------------------------------------------------------------------- |
| `source.value.sortBy`, `source.value.sortDir` | `source.value.sortLevels[0]?.key`, `source.value.sortLevels[0]?.dir` |
| `source.value.setSort("name", "desc")`        | `source.value.setSortLevels([{ key: "name", dir: "desc" }])`         |
| `source.value.setSort(undefined)`             | `source.value.setSortLevels([])`                                     |
| `:defaults="{ sortBy: 'name' }"`              | `:defaults="{ sortLevels: [{ key: 'name', dir: 'asc' }] }"`          |
| `query.sortBy`, `query.sortDir`               | `query.sortLevels[0]?.key`, `query.sortLevels[0]?.dir`               |

A link reads `sort=name:asc`, or `sort=name:asc,age:desc` for several columns.
A 0.12 link with `sortBy` and `sortDir` opens with its sort.

## Add the feature that applies a column layout

A kit table applies the hidden columns, order, pins, widths and names of
`columnLayout` or `defaultColumnLayout` when one of these features is composed:
`columnLayout()`, `columnMenu()`, `resizableColumns()`, `fitColumns()`,
`collapsibleColumnGroups()`, `contextMenu()` or `savedViews()`. A table with
none of them draws its columns as they are declared, and says so in development. `columnLayout()` draws no control, so a table that gains
it looks as it did.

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

## Compose `selection()` for row checkboxes

`columnSelectionCheckbox()` and `selectionStats()` work on the selected cells and
add no column of row checkboxes. A table that wants one composes `selection()` or
`bulkActions()`:

```diff
+ import { selection } from "@adapttable/vue-unstyled/selection";

- const features = [columnSelectionCheckbox(), selectionStats()];
+ const features = [selection(), columnSelectionCheckbox(), selectionStats()];
```

The command adds `selection()`, so the table keeps its checkboxes. Take it out
where they were not wanted.

Both features come from the kit's own entries, which bring its checkbox. The
factories of the same names on `@adapttable/vue/features` select rows and draw
none:

```diff
- import { selection } from "@adapttable/vue/features";
+ import { selection } from "@adapttable/vue-unstyled/selection";
```

The command moves the imports. It names a `feature(id, { … })` that sets
`selectable`, `selectedIds` or `onSelectionChange`: compose the kit's
`selection()` in its place.

## Take row actions and row pins from the kit

`rowActions()` and `rowPinning()` bring the row's buttons and menu, from the kit's
`/row-actions` and `/row-pinning` entries. The factories of the same names on
`@adapttable/vue/features` draw none:

```diff
- import { rowActions, rowPinning } from "@adapttable/vue/features";
+ import { rowActions } from "@adapttable/vuetify/row-actions";
+ import { rowPinning } from "@adapttable/vuetify/row-pinning";
```

The command moves the imports. It names a table that takes `rowActions`, `onAddRow`,
`onDuplicateRow`, `onDeleteRow` or `confirmDeleteRow` as a prop: pass it to
`rowActions()`.

## Take collapsible column groups from the kit

The toggle of `collapsibleColumnGroups()` is the kit's, from its `/column-groups`
entry. The factory on `@adapttable/vue/features` draws a plain button:

```diff
- import { collapsibleColumnGroups } from "@adapttable/vue/features";
+ import { collapsibleColumnGroups } from "@adapttable/vuetify/column-groups";
```

The command moves the import.

## Extend the kit's strip and filters

The strip below the table comes with `statusBar()` or `selectionStats()`, and the
filter engine with `filters()` or `headerFilters()`. A feature of your own that fills
the `STATUS_BAR` slot, or sets `filterEngine`, extends one of them. The command names
each one that stands alone:

```diff
- myFeature([slotRender(STATUS_BAR, draw)]);
+ extendFeature(statusBar(), [slotRender(STATUS_BAR, draw)]);
```

`filterTreeFn` works without a feature. A column with a `filter` in a table that
composes neither filter feature is named in the development console.

## Name the assistant's sort by its new key

The capability `"view.setSort"` is `"view.setSortLevels"`, and takes
`{ levels: [{ key, dir }] }`; an empty list clears the sort. The command renames
the key wherever a file names it. An agent table's `apply.setSort(key, dir)` is
`apply.setSortLevels(levels)`, and the agent context's `pinnedRows` takes
`{ top, bottom }`, two lists of row ids.

## A kit of your own

A kit built on `@adapttable/vue/adapter` hands its cards to a feature made with
`createAdapterCardsFeature()`. The surface slot `Mobile` is replaced by
`controls`, and `TableChromeSlots.Card` by the `card` prop of
`MobileCardsChrome`.

Its row checkbox comes with its selection features, all from
`@adapttable/vue/adapter`:

- `selection()` is `createAdapterSelectionFeature(draw)`.
- `bulkActions()` adds `selectionCheckboxDraw(draw)` to the fills it passes to
  `extendFeature`. Without it rows are selectable and no checkbox is drawn, and a
  development build says so.
- `draw` takes `SelectionCheckboxDrawProps`: the props of the `SelectionCheckbox`
  control, and `mobile`, which is true on a card.
- The table spreads `featureRowControls(shell, () => ({ layout, classNames }))` into its
  controls in place of its own `SelectionCheckbox` and `RowActions`. Add `dir` for a kit
  that places its menu itself.
- `rowActions()` and `rowPinning()` each add `rowActionsDraw(RowActions)` with
  `extendFeature`.

Its toggle for column groups goes to
`createAdapterCollapsibleColumnGroupsFeature(toggle)`, in place of the
`ColumnGroupToggle` control. A kit that draws its own header calls
`tableHeaderRows(parts)`.

A `FilterEngine` written by hand also provides `createTableFilters`, from
`@adapttable/core/binding`.
