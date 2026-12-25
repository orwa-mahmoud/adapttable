# @adapttable/ant-design-vue

## 0.4.3

### Patch Changes

- @adapttable/vue@0.12.2

## 0.4.2

### Patch Changes

- Updated dependencies [218c3e1]
  - @adapttable/vue@0.12.1

## 0.4.1

### Patch Changes

- 6cccaab: A row action's confirmation closes completely when its table is hidden by
  `<KeepAlive>`, so the table never comes back with a half-closed dialog.

## 0.4.0

### Minor Changes

- c3ebaac: A table can leave its pager out with `pager={false}` and keep paging, and a page can draw the kit's own pager anywhere: every kit exports `PaginationFooter`, fed by `usePagination(link)` in React and Vue or `injectPagination(link)` in Angular.
- c3ebaac: One API across React, Vue and Angular. Feature factories take an options object: `cellSpan(getCellSpan, { appearance })`, `print(onPrint, { button })`, `rowDetail(render, { defaultExpandedRowIds })` and `nestedTable(nested, { defaultExpandedRowIds })`. Spanning column headers draw when the table composes `columnGroups()` or `collapsibleColumnGroups()`, which every kit exports from its `/column-groups` entry; without either, the leaves share one header row. `EditingOptions` types the options of `editing`, `rowEditing` and `batchEditing` in every binding.
  
  Names follow one rule: a hook `useX` takes `UseXOptions`, an Angular `injectX` takes `XInjectOptions`. React's `flattenReactColumnTree` is `flattenColumns`; Angular's `injectRowSelection` is `injectSelection`, `injectTableEditHistory` is `injectEditHistory`, `filterOptionsFor` is `injectFilterOptions`, and every `inject*` takes `{ injector }`. Kit machinery (pin styles, row-pin and row-action keys, shortcuts, filter-chrome helpers) lives on each binding's `/adapter` entry. Every binding's main entry serves the same core names, and Vue gains `useTableData`, `useTableVirtualization`, `useHighlight`, `useEditConflict`, `useBulkActionRunner` and the media composables. `npx @adapttable/cli migrate-v5 src` rewrites the renamed and moved imports.

### Patch Changes

- 6b3c64a: Spartan's stylesheet works without a Tailwind build, Angular tables no longer report a ResizeObserver loop, and Vue header filter triggers show an icon instead of label text. MUI sort headers are real buttons. `filterFields: true` shows the filter fields even with header filters on, and an editor written as `{ type: "number" }` resolves to the built-in editor. Exact peer pins on Angular Aria, ngx-bootstrap, Taiga UI and Quasar are now caret ranges.
- c3ebaac: Smaller and faster tables. A table without column groups ships no header planner (175 of 197 measured tables are 227 to 742 B gzip smaller), every Vue kit table is 0.6 to 0.7 KiB gzip smaller, Angular draws 1,000 phone cards in 1.3 s instead of 6.3 s, and a keystroke filters 50,000 rows in 3.1 ms instead of 8.2 ms.
- Updated dependencies [6b3c64a]
- Updated dependencies [db6abf3]
- Updated dependencies [c3ebaac]
- Updated dependencies [c3ebaac]
- Updated dependencies [c3ebaac]
- Updated dependencies [9c97e3d]
  - @adapttable/vue@0.12.0

## 0.3.2

### Patch Changes

- @adapttable/vue@0.11.2

## 0.3.1

### Patch Changes

- @adapttable/vue@0.11.1

## 0.3.0

### Minor Changes

- edcffb6: `filtersDeclared(widgets, specs)` is the named opt-in beside `filtersWith`: it builds the filter engine from the specs the caller passes and nothing else. `filters` and `filtersWith` keep the engines they already use. Core exports `filterEngineForDeclared`; every kit's `filters` entry exports `filtersDeclared`. A filter whose type is missing from the declared list warns once, matches every row, and draws no field or chip.

### Patch Changes

- a2c5387: New entries `@adapttable/vue/adapter/headless-rows`, `@adapttable/vue/adapter/grouping-panel`, `@adapttable/vue/adapter/row-reorder` and `@adapttable/vue/adapter/grouping-mount`. A plain Vue table no longer loads the grouping, row reorder or headless row code: the Vue Unstyled table's first load is 1.8 KiB smaller. `@adapttable/vue/adapter` still exports every name it did.
- Updated dependencies [99880dc]
- Updated dependencies [edcffb6]
- Updated dependencies [bfe0c9a]
- Updated dependencies [1fd13dd]
- Updated dependencies [a2c5387]
- Updated dependencies [4c13cc9]
- Updated dependencies [3788322]
- Updated dependencies [1e669e0]
  - @adapttable/vue@0.11.0

## 0.2.4

### Patch Changes

- Updated dependencies [067648a]
  - @adapttable/vue@0.10.2

## 0.2.3

### Patch Changes

- Updated dependencies [1ca751d]
  - @adapttable/vue@0.10.1

## 0.2.2

### Patch Changes

- Updated dependencies [c30bc2e]
- Updated dependencies [c30bc2e]
  - @adapttable/vue@0.10.0

## 0.2.1

### Patch Changes

- cbef136: README examples declare a column by its `key` alone and add a `header` or `accessor` only where the caption or the cell value differs from what the key gives.
- Updated dependencies [61b6f95]
  - @adapttable/vue@0.9.1

## 0.2.0

### Minor Changes

- 4a8227a: New Vue kit, `@adapttable/ant-design-vue`: the AdaptTable data table drawn with Ant Design Vue 4 components, with the same 41 canonical feature factories, public parts and focused entry points as the other Vue kits. Menus gain arrow-key navigation and the filter drawer and assistant sheet gain a focus trap, because Ant Design Vue's `Menu` and `Drawer` do not provide them. The CLI detects `ant-design-vue` and scaffolds this kit, and the Vue showcase has its landing, feature pages and order desk.

### Patch Changes

- Updated dependencies [89fc463]
- Updated dependencies [fc4d824]
  - @adapttable/vue@0.9.0
