---
"@adapttable/angular": minor
"@adapttable/angular-aria": minor
"@adapttable/angular-cdk": minor
"@adapttable/angular-material": minor
"@adapttable/angular-unstyled": minor
"@adapttable/ng-bootstrap": minor
"@adapttable/ng-zorro": minor
"@adapttable/ngx-bootstrap": minor
"@adapttable/spartan": minor
"@adapttable/taiga-ui": minor
---

**Breaking:** a plain Angular table loads only what it draws. Each part below
comes with a feature from its own entry. `standardFeatures()` includes them, and
`npx @adapttable/cli migrate-v6` adds them to the tables of an app.

- Phone cards come with `cards()` from `@adapttable/<kit>/cards`. A table
  without it scrolls sideways on a phone. Add it where a table uses
  `renderCard`, `mobileBreakpoint`, `forceMobile`, `sortByOptions`, a column's
  `mobileLabel` or `hideOnMobile`, or the `cards` mode of `views()`.
- The status strip's figures and notices come with `statusBar()` and
  `selectionStats()`. A feature of your own that fills the `STATUS_BAR` slot
  extends one of them. The names in `data-adapttable-notices` come with the
  features that can be refused: `virtualize()`, `grouping()`, `rowPinning()`,
  the exports and the editing features. An `editable` column in a table with
  none of them is named in the development console.
- Open rows come with `rowDetail()` and `nestedTable()`. A feature object of
  your own that sets `renderRowDetail` or `nestedTable` takes
  `feature("row-detail", { ... })` instead.
- The search box comes with `search()` from `@adapttable/<kit>/search`. A table
  without it still answers a search its host sets. Add it to every table that
  shows the box or passes `searchPlaceholder` or `searchDebounceMs`.
- Row selection comes with the kit's own `selection()` and `bulkActions()`, from
  `@adapttable/<kit>/selection` and `@adapttable/<kit>/bulk-actions`. Import
  them from the kit, not from `@adapttable/angular/features`.
  `columnSelectionCheckbox()` and `selectionStats()` add no row checkboxes: add
  `selection()` where a table wants both.
- A sort is a list of levels: `table.sortLevels()` and
  `source().setSortLevels([{ key, dir }])` replace `sortBy`, `sortDir` and
  `setSort(key, dir)`, and `defaults` takes `sortLevels`. Links and saved views
  with the earlier parameters open sorted as they were saved.
- Row action buttons and menus come with the kit's own `rowActions()` and
  `rowPinning()`, from `@adapttable/<kit>/row-actions` and
  `@adapttable/<kit>/row-pinning`. Import `rowPinning()` from the kit, not from
  `@adapttable/angular/features`. `renderRowActions` needs one of the two.
- Pinned columns, dragged widths, sizing to content, header renames and
  spanning headers come with `columnLayout()`, `columnMenu()`,
  `resizableColumns()` and `columnGroups()`. A table that uses one already
  composes it. Add `columnLayout()` where a table is given a `columnLayout` or
  `defaultColumnLayout` and uses none of them. In a kit of your own,
  `AdaptDesktopSlots.headerRename` is gone: fill `COLUMN_HEADER_RENAME` from the kit's `columnMenu()`, and
  `AdaptColumnHeaderRename` takes one `props` input.
- Grouped rows come with `grouping()` or `groupingPanel()`, and tree rows with
  `tree()`. A source whose `groupBy` asks for groups draws flat rows without
  them, and says so in development.
- A table's address comes with `urlState()` from `@adapttable/<kit>/url-state`.
  `urlState({ key, adapter })` replaces the inputs `[urlKey]` and `[urlSync]`;
  a table without it keeps its view in memory, as `[urlSync]="false"` did. Add
  it to every table whose search, sort, filters or page a link should hold. An
  adapter provided with `ADAPTTABLE_URL_ADAPTER` is read only by a table that
  has it. `standardFeatures({ urlState: false })` leaves it out.
- A feature written by hand that sets `densityChooser: true` or
  `fullscreen: true` brings the code for it with `feature(id, { … })`.
- The Filters button and its popover come with the kit's `filters()`.
  `headerFilters()` draws filters in the header alone. A kit of your own fills
  the `FILTERS_CONTROL` slot from its filters feature with a component over
  `AdaptFiltersControlHost`; `FiltersViewInput` has no `form` or `trigger`.
