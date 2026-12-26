# Upgrading from v5

In v6 a plain table is smaller, because three more parts are features: the
table state in the address bar, the search box and the phone cards. A table
composes the ones it uses. A sort is one list of levels everywhere. This guide
covers `@adapttable/core` 6, `@adapttable/react` 4 and the eight React kits at 6.
Links and saved views written by v5 open the same view in v6.

## Keep the address: compose `urlState()`

A table without `urlState()` keeps its page, sort, search and filters in memory.
It no longer writes them to the address bar, so a reload or a shared link opens the
default view, and nothing in the code points to it. Every table whose view belongs in
the address composes `urlState()`; the command below adds it.

## Run the codemod

```bash
npx @adapttable/cli migrate-v6 src
```

It gives every table the features it needs to look and work as it did, moves
the address props into `urlState()`, and rewrites the old sort calls. It names
each place it leaves, with the file, the line and the reason. `--check` reports
without writing and exits non-zero when a file would change. A second run changes
nothing. A file whose tables keep their view in memory and gain no feature gets a
one-line comment that says so, which is what the second run reads.

A table is left to you when the file does not show what it is given: props
spread from elsewhere, a `features` prop that may be absent, or two tables that
share one list and need different features.

## Address, search and cards are features

| Feature      | Import                        | What it brings                                           |
| ------------ | ----------------------------- | -------------------------------------------------------- |
| `urlState()` | `@adapttable/<kit>/url-state` | The view in the address bar: page, sort, search, filters |
| `search()`   | `@adapttable/<kit>/search`    | The search box                                           |
| `cards()`    | `@adapttable/<kit>/cards`     | One card per row on a phone, and the **Sort by** select  |

```diff
  import { DataTable } from "@adapttable/mantine";
+ import { cards } from "@adapttable/mantine/cards";
+ import { search } from "@adapttable/mantine/search";
+ import { urlState } from "@adapttable/mantine/url-state";

  <DataTable
    data={people}
    columns={columns}
    rowKey={(row) => row.id}
+   features={[urlState(), search(), cards()]}
  />
```

[`standardFeatures()`](./features.md#the-standard-preset--one-import-for-a-good-table)
includes all three, so a table that composes the preset gains nothing by hand.

A table without them keeps its view in memory, has no search box, and scrolls
sideways on a phone. A development build says so once when the table is given
something only a missing feature reads, and names the feature and its import.

### The address props are options of `urlState()`

| v5                               | v6                                                  |
| -------------------------------- | --------------------------------------------------- |
| `urlKey="people"`                | `urlState({ key: "people" })`                       |
| `urlAdapter={adapter}`           | `urlState({ adapter })`                             |
| `urlSync={false}`                | leave `urlState()` out                              |
| `urlSync={false}` and the preset | `standardFeatures({ urlState: false })`             |
| `urlKey="people"` and the preset | `standardFeatures({ urlState: { key: "people" } })` |

```diff
- <DataTable data={people} urlKey="people" features={[selection()]} … />
+ <DataTable
+   data={people}
+   features={[urlState({ key: "people" }), selection()]}
+   …
+ />
```

A table given a `source` needs `urlState()` only for state the table itself
keeps in the address: `densityChooser()`, `findInTable()`, `rowPinning()`,
`savedViews()` and `views()`. The source hooks keep `urlKey`, `urlAdapter` and
`urlSync`, and work as before.

The `defaults` a `nestedTable()` passes hold no `urlSync`. Spreading them needs no
change; code that reads `defaults.urlSync` leaves it out.

### Search and card props stay props

`searchable`, `searchPlaceholder` and `searchDebounceMs` configure `search()`.
`renderCard`, `mobileBreakpoint`, `forceMobile`, `sortByOptions` and a column's
`mobileLabel` and `hideOnMobile` configure `cards()`. They take effect when the
table composes the feature.

`forceMobile={false}` needs no `cards()`: a table without cards is a table at
every width.

## A sort is a list of levels

`sortLevels` holds the sort and `setSortLevels` sets it, on a source, a table, a
query, a view and in `defaults`. A one-column sort is a list of one level, and an
empty list is no sort.

| v5                                               | v6                                                          |
| ------------------------------------------------ | ----------------------------------------------------------- |
| `source.sortBy`, `source.sortDir`                | `source.sortLevels[0]?.key`, `source.sortLevels[0]?.dir`    |
| `source.setSort("name", "desc")`                 | `source.setSortLevels([{ key: "name", dir: "desc" }])`      |
| `source.setSort("name")`                         | `source.setSortLevels([{ key: "name", dir: "asc" }])`       |
| `source.setSort(undefined)`                      | `source.setSortLevels([])`                                  |
| `defaults={{ sortBy: "name", sortDir: "desc" }}` | `defaults={{ sortLevels: [{ key: "name", dir: "desc" }] }}` |
| `query.sortBy`, `query.sortDir`                  | `query.sortLevels[0]?.key`, `query.sortLevels[0]?.dir`      |
| `engine.dispatch({ type: "setSort", key, dir })` | `engine.dispatch({ type: "setSortLevels", levels })`        |
| `engine.configure({ sortBy, sortDir })`          | `engine.configure({ sortLevels })`                          |

`useDataTable` returns `table.sortLevels` in place of `table.sortBy` and
`table.sortDir`, and `useTableContextMenu` takes `sortLevels`. A custom header's own
`sortDir` stays: it is that column's direction. A header shows its place in the sort
when two or more columns are sorted.

A [source written by hand](./custom-table-source.md) offers `sortLevels` and
`setSortLevels(levels)`; the codemod names each one it finds.

A link reads `sort=name:asc` for one column and `sort=name:asc,age:desc` for
several. A v5 link with `sortBy` and `sortDir` opens with its sort, and so does a
saved view that holds one. An endpoint that reads the query string itself reads
`sort`; [`parseTableQuery`](./server-queries.md) reads both forms.

## A passed column layout needs a layout feature

The hidden columns, order, pins, widths and names of `columnLayout` or
`defaultColumnLayout` apply when the table composes `columnLayout()`,
`columnMenu()`, `resizableColumns()`, `fitColumns()`,
`collapsibleColumnGroups()`, `contextMenu()` or `savedViews()`. `columnLayout()`
draws no control:

```diff
+ import { columnLayout } from "@adapttable/mantine/column-layout";

  <DataTable
    defaultColumnLayout={{ hidden: ["notes"] }}
+   features={[columnLayout()]}
    …
  />
```

## Row checkboxes come from `selection()`

`columnSelectionCheckbox()` and `selectionStats()` add no column of row
checkboxes. A table that wants them composes `selection()` or `bulkActions()`:

```diff
- features={[columnSelectionCheckbox(), selectionStats()]}
+ features={[selection(), columnSelectionCheckbox(), selectionStats()]}
```

The codemod adds `selection()`, so the table keeps its checkboxes. Take it out
where they were not wanted.

## Row buttons and checkboxes come from the kit

`selection()`, `bulkActions()`, `rowActions()` and `rowPinning()` bring the kit's
checkboxes, buttons and row menu, from the kit's own entries. The factories of the
same names on `@adapttable/react/features` draw none:

```diff
- import { rowActions, selection } from "@adapttable/react/features";
+ import { rowActions } from "@adapttable/mantine/row-actions";
+ import { selection } from "@adapttable/mantine/selection";
```

In Ant Design, `grouping()` and `groupingPanel()` also come from the kit, at
`@adapttable/antd/grouping` and `@adapttable/antd/grouping-panel`. The shared ones
draw the rows ungrouped there.

The codemod moves the imports in a file that names one kit, and names the others.
The headless `useDataTable` keeps its own selection.

## Notices of features that cannot run

The root carries `data-adapttable-notices` in a table that composes `virtualize()`,
`rowPinning()`, `grouping()`, `exportCsv()`, `editing()`, `rowEditing()`,
`batchEditing()`, `statusBar()` or `selectionStats()`. An `editable` column with no
editing feature is named in the development console instead.

## Agent context and capabilities

| v5                                                          | v6                                                       |
| ----------------------------------------------------------- | -------------------------------------------------------- |
| capability `"view.setSort"` with `{ key, dir }`             | `"view.setSortLevels"` with `{ levels: [{ key, dir }] }` |
| an agent table's `apply.setSort(key, dir)`                  | `apply.setSortLevels(levels)`                            |
| `sortBy`, `sortDir` in the context view and `view.describe` | `sortLevels`                                             |
| `pinnedRows` of any shape in `buildAgentContext`'s `view`   | `pinnedRows: { top, bottom }`, two lists of row ids      |

The codemod renames the capability key wherever a file names it as a string. A
model that still sends `{ key, dir }` is understood. The compiler names a
`pinnedRows` of another shape.

## A feature that reads the table's runtime

A feature of your own whose provider calls `useTableRuntime()` adds
`TABLE_RUNTIME_RENDER` to its `renders`, both from `@adapttable/react/adapter`:

```diff
  const rowCounter = {
    id: "row-counter",
    provider: RowCounter,
+   renders: [TABLE_RUNTIME_RENDER],
  };
```

Without it the hook reads an empty table: no rows, no labels and no view. The codemod
names each call in a file that does not use `TABLE_RUNTIME_RENDER`.

## A kit of your own

A kit built on `@adapttable/react/adapter` hands its cards to a feature:

| v5                                                                                     | v6                                                                                                                                        |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `KitTable.body` draws the table or the cards                                           | `KitTable.body` draws the table; the card list is a `cards()` of the kit's own, from `createAdapterCardsFeature({ Cards, SortChoice })`   |
| `createToolbar({ SortSelect, … })`                                                     | `createSortChoice({ SortSelect, Button })`, passed as `SortChoice`                                                                        |
| `createToolbar({ Search, … })`                                                         | `createAdapterSearchFeature(SearchField)`, the kit's `search()`                                                                           |
| `searchValue`, `setSearchValue` and `getSearchInputProps()` on the `table` a kit reads | the input attributes `search()` hands the field; the headless `useDataTable` keeps all three                                              |
| `RowActions` of `createDesktopTable` and `createMobileCards`                           | `createAdapterRowActionsFeature(RowActions)` and `createAdapterRowPinningFeature(RowActions)`                                             |
| `Checkbox` of `createDesktopTable`                                                     | `createAdapterSelectionFeature(Checkbox)` and `createAdapterBulkActionsFeature({ Checkbox, BulkBar })`                                    |
| `KitRowActionsProps`                                                                   | `RowActionButtonsProps`                                                                                                                   |
| a paint's `group` takes the header cell                                                | it takes the shared group-header style as its second argument                                                                             |
| `createToolbar({ FiltersButton, filtersPopover, … })`                                  | `createFiltersControl({ FiltersButton, filtersPopover })`, passed to `createAdapterFiltersFeature` as `FiltersControl`, a required member |
| `TableChrome.featureNotices` in every table                                            | filled by the features a notice is about; empty with `statusBar()` or `selectionStats()` alone                                            |
| `filterChips`, `activeFilterCount` and `filterLabels` on the `table` a kit reads       | read by the parts `filters()` draws; the headless `useDataTable` keeps all three                                                          |

A `virtualize`, `rowPinning`, `grouping`, `exportCsv` or editing feature the kit
builds from core's factory, and not from the binding's, adds
`FEATURE_NOTICES_RENDER` from `@adapttable/react/adapter` to its `renders`.

A `FilterEngine` written by hand also provides `createTableFilters`, from
`@adapttable/core/binding`.
