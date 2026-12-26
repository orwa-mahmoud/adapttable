# Migrate Angular tables to 0.17

In 0.17 a plain table is smaller, because three more parts are features: the
table state in the address bar, the search box and the phone cards. A sort is
one list of levels everywhere. Kits have version numbers of their own; the
release that depends on the 0.17 binding has every change on this page. Links
and saved views written by 0.16 open the same view.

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
the address inputs into `urlState()`, and rewrites the old sort calls. It edits a
component and its template file together, and declares `features` in a component
that had none. It names each place it leaves, with the file, the line and the
reason. `--check` lists the changes without writing them. It does not see a table
in a file that imports nothing from a kit, or in a template joined from several
strings.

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
+ import { cards } from "@adapttable/angular-unstyled/cards";
+ import { search } from "@adapttable/angular-unstyled/search";
+ import { urlState } from "@adapttable/angular-unstyled/url-state";

  @Component({
    template: `
      <adapt-data-table
        [data]="people"
        [columns]="columns"
        [rowKey]="rowKey"
        [features]="features"
-       urlKey="people"
      />
    `,
  })
  export class PeopleComponent {
-   readonly features = [selection()];
+   readonly features = [
+     urlState({ key: "people" }),
+     search(),
+     cards(),
+     selection(),
+   ];
  }
```

| 0.16                               | 0.17                                                |
| ---------------------------------- | --------------------------------------------------- |
| `urlKey="people"`                  | `urlState({ key: "people" })`                       |
| `[urlSync]="false"`                | leave `urlState()` out                              |
| `[urlSync]="false"` and the preset | `standardFeatures({ urlState: false })`             |
| `urlKey="people"` and the preset   | `standardFeatures({ urlState: { key: "people" } })` |

An adapter provided through `ADAPTTABLE_URL_ADAPTER` or
`provideAdaptTableRouterUrl()` serves `urlState()` as it is.

`searchable`, `searchPlaceholder` and `searchDebounceMs` configure `search()`.
`renderCard`, `mobileBreakpoint`, `forceMobile`, `sortByOptions` and a column's
`mobileLabel` and `hideOnMobile` configure `cards()`.

A table given a `[source]` needs `urlState()` only for state the table itself
keeps in the address, such as `densityChooser()`, `findInTable()`,
`rowPinning()`, `savedViews()` and `views()`. The source functions keep their own
`urlKey`, `urlAdapter` and `urlSync`.

The `defaults` of a nested table hold no `urlSync`: remove
`[urlSync]="defaults().urlSync"` from its template.

## Read and set the sort as a list

`sortLevels` holds the sort and `setSortLevels` sets it, on a source, a table, a
query and in `defaults`. A one-column sort is a list of one level, and an empty
list is no sort.

| 0.16                                  | 0.17                                                         |
| ------------------------------------- | ------------------------------------------------------------ |
| `source().sortBy`, `source().sortDir` | `source().sortLevels[0]?.key`, `source().sortLevels[0]?.dir` |
| `table.sortBy()`, `table.sortDir()`   | `table.sortLevels()[0]?.key`, `table.sortLevels()[0]?.dir`   |
| `source().setSort("name", "desc")`    | `source().setSortLevels([{ key: "name", dir: "desc" }])`     |
| `source().setSort(undefined)`         | `source().setSortLevels([])`                                 |
| `[defaults]="{ sortBy: 'name' }"`     | `[defaults]="{ sortLevels: [{ key: 'name', dir: 'asc' }] }"` |
| `query.sortBy`, `query.sortDir`       | `query.sortLevels[0]?.key`, `query.sortLevels[0]?.dir`       |

A link reads `sort=name:asc`, or `sort=name:asc,age:desc` for several columns.
A 0.16 link with `sortBy` and `sortDir` opens with its sort.

## Add the feature that applies a column layout

A kit table applies the hidden columns, order, pins, widths and names of
`[columnLayout]` or `[defaultColumnLayout]` when one of these features is
composed: `columnLayout()`, `columnMenu()`, `resizableColumns()`,
`fitColumns()`, `collapsibleColumnGroups()`, `contextMenu()` or `savedViews()`.
A table with none of them draws its columns as they are declared, and says so in
development. `columnLayout()` draws no control, so a table
that gains it looks as it did. `injectDataTable` applies the layout it is given,
with no feature.

```diff
+ import { columnLayout } from "@adapttable/angular-unstyled/column-layout";

- readonly features = [selection()];
+ readonly features = [columnLayout(), selection()];
```

The migrated component:

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { columnLayout } from "@adapttable/angular-unstyled/column-layout";
import { selection } from "@adapttable/angular-unstyled/selection";

interface Person {
  id: string;
  name: string;
  notes: string;
}

@Component({
  selector: "app-people",
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="people"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="features"
      [defaultColumnLayout]="layout"
    />
  `,
})
export class PeopleComponent {
  readonly people: Person[] = [{ id: "ada", name: "Ada", notes: "Remote" }];
  readonly columns: ColumnDef<Person>[] = [{ key: "name" }, { key: "notes" }];
  readonly rowKey = (person: Person) => person.id;
  readonly features = [columnLayout(), selection()];
  readonly layout = { hidden: ["notes"] };
}
```

## Keep the filter fields in the panel

In a desktop table that composes `filters()` and `headerFilters()`, the filters
panel holds the AND/OR builder and leaves the fields to the column headers. Phone
cards keep the fields in the panel. `fields: true` draws them in the panel on
desktop as well:

```diff
- readonly features = [filters<Person>(defs), headerFilters()];
+ readonly features = [filters<Person>(defs, { fields: true }), headerFilters()];
```

## Style the Columns menu by its state

The show and pin buttons of the Columns menu say what a press does in their name
and carry no `aria-pressed`. A stylesheet that marks them reads `data-active`:

```diff
- [data-adapttable-part="column-menu-item"] button[aria-pressed="true"] {
+ [data-adapttable-part="column-menu-item"] button[data-active] {
    color: rebeccapurple;
  }
```

## Take row checkboxes from the kit's `selection()`

`selection()` and `bulkActions()` bring the row checkboxes, from the kit's own
entries: the factories of the same names on `@adapttable/angular/features` draw
none. `columnSelectionCheckbox()` and `selectionStats()` add no column of row
checkboxes.

```diff
- import { selection } from "@adapttable/angular/features";
+ import { selection } from "@adapttable/ng-zorro/selection";

- readonly features = [columnSelectionCheckbox()];
+ readonly features = [selection(), columnSelectionCheckbox()];
```

The command moves the imports and adds `selection()` where a table had the
checkboxes. It names a `feature(id, { selectable: true })` or
`feature(id, { bulkActions })`: compose the kit's factory in its place.

## Take row pins from the kit

The buttons that pin a row come with the kit's `rowPinning()`. The factory on
`@adapttable/angular/features` pins rows and draws none:

```diff
- import { rowPinning } from "@adapttable/angular/features";
+ import { rowPinning } from "@adapttable/angular-material/row-pinning";
```

The command moves the import. It names a feature written by hand that sets
`rowActions`: compose the kit's `rowActions()` in its place.
`[renderRowActions]` replaces the actions that `rowActions()` or `rowPinning()`
supplies, so a table that passes it composes one of the two.

## Compose `filters()` for the Filters button

The Filters button and its popover come with the kit's `filters()`. A patch such as
`feature("mine", { filters })` draws none by itself:

```diff
- readonly features = [feature("mine", { filters: definitions })];
+ readonly features = [filters(definitions)];
```

The command names such a patch in a file without the kit's `filters()`. A column's
`filter` in a table with neither `filters()` nor `headerFilters()` draws no filter, as
before, and the development console says so.

## Extend the kit's status strip

The strip below the table comes with `statusBar()` or `selectionStats()`. A
feature of your own that fills the `STATUS_BAR` slot extends one of them; by
itself it draws nothing, and a development build says so. The command names each
one:

```diff
- myFeature([slotRender(STATUS_BAR, () => Mine)]);
+ extendFeature(statusBar(), [slotRender(STATUS_BAR, () => Mine)]);
```

A feature object written by hand that sets `renderRowDetail` or `nestedTable` opens no
row; compose `rowDetail()` or `nestedTable()`, or build it with
`feature("row-detail", { … })`.

A table with an `editable` column and neither an editing feature nor a strip
lists no `edit-without-writer` in `data-adapttable-notices`; the development
console names `editing()`.

## Name the assistant's sort by its new key

The capability `"view.setSort"` is `"view.setSortLevels"`, and takes
`{ levels: [{ key, dir }] }`; an empty list clears the sort. The command renames
the key wherever a file names it. An agent table's `apply.setSort(key, dir)` is
`apply.setSortLevels(levels)`, and the agent context's `pinnedRows` takes
`{ top, bottom }`, two lists of row ids.

## A kit of your own

A kit built on `@adapttable/angular/adapter` makes its `cards()` with
`cardsFeature({ list, sortChoice })`. `TableView.sortSelect` is replaced by
`TableView.sortByOptions` and `TableView.cards`, and the shell's protected
`sortBy` and `sortDirection` live on `AdaptSortChoiceHost`.

Its row checkbox extends `AdaptSelectionCheckboxHost` and joins `selection()` and
`bulkActions()` through `withSelectionCheckbox(feature, Checkbox)`, in place of the
`checkbox` slot of `AdaptDesktopSlots` and `AdaptMobileSlots`.

Its row buttons and menu extend `AdaptRowActionsHost`, in place of the `rowActions`
slot of `AdaptDesktopSlots` and `AdaptMobileSlots`. `rowActionsFeature` builds the
kit's `rowActions()`, and `withRowActionButtons` gives `rowPinning()` the same
buttons.

Its header rename control comes with the kit's `columnMenu()`, which fills
`COLUMN_HEADER_RENAME` in place of `AdaptDesktopSlots.headerRename`.
`AdaptColumnHeaderRename` takes one `props` input, with `columnKey`, `name`, `labels`,
`onRenameColumn` and a `children` template, in place of its separate inputs, its
`onRename` and its projected content.

Its filters feature fills `FILTERS_CONTROL` with a component that extends
`AdaptFiltersControlHost` and has the `#filtersTrigger` and `#filtersForm` templates.
`FiltersViewInput` takes no `form` or `trigger`.

`TableRowDetail` has a `panel`, the component that draws one open row.

A view built over `injectDataTable` and drawn with `AdaptDesktopStructure` takes its
resize handles, and the shift of pinned columns past the rails, from
`injectDataTableLean` and the layout features.

A `FilterEngine` written by hand also provides `createTableFilters`, from
`@adapttable/core/binding`.
