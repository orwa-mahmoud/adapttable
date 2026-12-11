# @adapttable/vue-headless-ui

## 0.2.3

### Patch Changes

- 6b3c64a: Spartan's stylesheet works without a Tailwind build, Angular tables no longer report a ResizeObserver loop, and Vue header filter triggers show an icon instead of label text. MUI sort headers are real buttons. `filterFields: true` shows the filter fields even with header filters on, and an editor written as `{ type: "number" }` resolves to the built-in editor. Exact peer pins on Angular Aria, ngx-bootstrap, Taiga UI and Quasar are now caret ranges.
- Updated dependencies [6b3c64a]
- Updated dependencies [9c97e3d]
  - @adapttable/vue@0.12.0

## 0.2.2

### Patch Changes

- @adapttable/vue@0.11.2

## 0.2.1

### Patch Changes

- @adapttable/vue@0.11.1

## 0.2.0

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

## 0.1.5

### Patch Changes

- Updated dependencies [067648a]
  - @adapttable/vue@0.10.2

## 0.1.4

### Patch Changes

- Updated dependencies [1ca751d]
  - @adapttable/vue@0.10.1

## 0.1.3

### Patch Changes

- Updated dependencies [c30bc2e]
- Updated dependencies [c30bc2e]
  - @adapttable/vue@0.10.0

## 0.1.2

### Patch Changes

- 61b6f95: The README no longer names a fixed release version. The Headless UI and Reka UI READMEs list their column menu, command and assistant sections as top-level sections, ahead of the upstream links.
- Updated dependencies [61b6f95]
  - @adapttable/vue@0.9.1

## 0.1.1

### Patch Changes

- 89fc463: The column header's rename button is a quiet pencil after the column name, and it opens a compact editor: the field, a primary Save and a quiet Cancel on one row. Column-menu pin buttons show a pin in every kit. `ColumnMenuButtonProps` gains optional `variant` (`"primary"` or `"quiet"`) and `compact`, which each kit maps to its own button.
- Updated dependencies [89fc463]
- Updated dependencies [fc4d824]
  - @adapttable/vue@0.9.0

## 0.1.0

### Minor Changes

- 3c53f83: Add `@adapttable/vue-headless-ui`, a Vue kit built with Headless UI components. It renders the table, cards, filters, menus, popovers, dialogs, tabs and choices with `@headlessui/vue` and supports RTL, mobile cards and the standard feature entries.
