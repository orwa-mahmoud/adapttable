# @adapttable/ant-design-vue

## 0.3.3

### Patch Changes

- 6b3c64a: Spartan's stylesheet works without a Tailwind build, Angular tables no longer report a ResizeObserver loop, and Vue header filter triggers show an icon instead of label text. MUI sort headers are real buttons. `filterFields: true` shows the filter fields even with header filters on, and an editor written as `{ type: "number" }` resolves to the built-in editor. Exact peer pins on Angular Aria, ngx-bootstrap, Taiga UI and Quasar are now caret ranges.
- Updated dependencies [6b3c64a]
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
