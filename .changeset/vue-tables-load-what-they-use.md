---
"@adapttable/vue": minor
"@adapttable/ant-design-vue": minor
"@adapttable/bootstrap-vue-next": minor
"@adapttable/element-plus": minor
"@adapttable/naive-ui": minor
"@adapttable/nuxt-ui": minor
"@adapttable/quasar": minor
"@adapttable/reka-ui": minor
"@adapttable/shadcn-vue": minor
"@adapttable/vue-ark-ui": minor
"@adapttable/vue-headless-ui": minor
"@adapttable/vue-unstyled": minor
"@adapttable/vuestic-ui": minor
"@adapttable/vuetify": minor
---

- Phone cards and the toolbar's sort choice come with `cards()`, from the kit's `/cards` entry. Add it to `features` to
  draw cards on a phone; without it the table scrolls sideways there. `standardFeatures()` includes it. A plain table
  loads about 1.4 to 2 KB less (gzip). `npx @adapttable/cli migrate-v6` adds it.
- The search field comes with `search()`, from the kit's `/search` entry. Add it to `features` to draw the field; without
  it the table can still be searched through its source. `standardFeatures()` includes it. A plain table loads about 0.4
  to 0.9 KB less (gzip). `npx @adapttable/cli migrate-v6` adds it.
- The view in the address comes with `urlState()`, from the kit's `/url-state` entry. `urlState({ key, adapter })` replaces
  the table props `url-key` and `url-adapter`, and each may be a ref. Without it the view lives in memory, so
  `:url-sync="false"` goes. `standardFeatures()` includes it; `standardFeatures({ urlState: false })` leaves it out. Saved
  views work without it, in memory. `npx @adapttable/cli migrate-v6` does it.
- A kit of your own built on `@adapttable/vue/adapter` passes its row controls as `controls` in place of the `Mobile`
  surface slot, and its card as the `card` prop of `MobileCardsChrome`, through `createAdapterCardsFeature()`. Its search
  field moves from the `Search` surface slot to `createAdapterSearchFeature()`.
- The code that places pinned columns, and the headers over column groups, load with the features that use them. A
  plain table loads about 1 KB less (gzip). Import `collapsibleColumnGroups()` from the kit's `/column-groups` entry:
  the one on `@adapttable/vue/features` draws a plain button as its toggle.
- The display names of a passed column layout apply with a layout feature, as its pins, widths and order do. Add
  `columnLayout()` from the kit's `/column-layout` entry to a table that is given names and composes none.
- A kit of your own gives its column-group toggle to `createAdapterCollapsibleColumnGroupsFeature()` in place of the
  `ColumnGroupToggle` control, and a kit that draws its own header hands it to `tableHeaderRows()`.
- A table whose source asks for groups, or brings them, and that composes neither `grouping()` nor `groupingPanel()`
  says so in development.
- Row checkboxes come with the kit's `selection()` and `bulkActions()`, from its `/selection` and `/bulk-actions`
  entries. `columnSelectionCheckbox()` and `selectionStats()` add no row checkboxes: add `selection()` where a table
  wants both. `npx @adapttable/cli migrate-v6` adds it.
- A kit of your own gives its checkbox to `createAdapterSelectionFeature()` for `selection()` and to
  `selectionCheckboxDraw()` for `bulkActions()`, and its table spreads `featureRowControls()` into its controls in place
  of its own `SelectionCheckbox` and `RowActions`.
- Row action buttons and menus come with the kit's `rowActions()` and `rowPinning()`, from its `/row-actions` and
  `/row-pinning` entries. The ones from `@adapttable/vue/features` draw no buttons.
  `npx @adapttable/cli migrate-v6` moves the imports.
- The code that filters rows and counts a checklist's values comes with `filters()` and `headerFilters()`, and the status
  strip's figures and notices with `statusBar()` and `selectionStats()`. A plain table loads about 0.6 KB less (gzip). A
  `filterTreeFn` works without a feature. A column's `filter` with no filters feature is named in the development console.
- A feature of your own that fills the status strip extends `statusBar()` or `selectionStats()`, and one that sets
  `filterEngine` extends `filters()` or `headerFilters()`.
- Sorting is a list of levels: `sortLevels` and `setSortLevels([{ key, dir }])` replace `sortBy`, `sortDir` and
  `setSort(key, dir)` on sources, view states and `useDataTable()`, and `defaults` takes `sortLevels`. A sort by one column
  is one level, and `setSortLevels([])` clears it. The address holds `sort=name:asc`; links and saved views in the older
  form still open sorted. `npx @adapttable/cli migrate-v6` rewrites the calls.
- The table props `multi-sort`, `fit-columns` and `collapsible-column-groups` are gone: add `multiSort()`, `fitColumns()` or
  `collapsibleColumnGroups()` to `features`. `npx @adapttable/cli migrate-v6` does it.
