---
"@adapttable/angular": minor
"@adapttable/ant-design-vue": patch
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/bootstrap-vue-next": patch
"@adapttable/chakra": patch
"@adapttable/core": minor
"@adapttable/element-plus": patch
"@adapttable/i18n": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/naive-ui": patch
"@adapttable/nuxt-ui": patch
"@adapttable/quasar": patch
"@adapttable/radix": patch
"@adapttable/react": minor
"@adapttable/reka-ui": patch
"@adapttable/shadcn": patch
"@adapttable/shadcn-vue": patch
"@adapttable/unstyled": patch
"@adapttable/vue": minor
"@adapttable/vue-ark-ui": patch
"@adapttable/vue-headless-ui": patch
"@adapttable/vue-unstyled": patch
"@adapttable/vuestic-ui": patch
"@adapttable/vuetify": patch
---

Your own types flow through a table's features.

- A callback written inside `features` knows the table's row, in React and in a Vue template: `editing((row) => save(row.id))`, `rowAppearance`, `cellSpan`, `grouping`, `rowDetail`, `tree`, `filters` and the rest need no annotation. `aggregate({ budget: "sum" }, { columns })` takes its row from the columns, and `exportCsv()`, `exportXlsx()` and `exportPdf()` compile on their own in any table.
- `getParentId` accepts `null` for a root row.
- `applyRowPatches` and the updater a row stream hands to `onPatch` return the kind of array they are given, so `useState(rows)` and its setter work with them as they are.
- Every entry exports the types its own functions take and return. React's `tree()` options are `TreeFeatureOptions`, from `@adapttable/react/features`, the name Vue and Angular use.
- A `groupFilter` or `groupSort` function that reads your own state, such as a threshold, is asked again when you hand over a new one, over the same rows.
- A tree says how many rows it holds without its header row, as every other table does, so a screen reader ends on "row 61 of 61".
- A development warning about a handler that threw, an export that was refused or filter options that did not load carries the error itself, with its stack.
- A `groupAggregates` function that reads your own state, such as a currency, gives new totals when you hand over a new one over the same rows. The same function reads no row again.
- In Vue and Angular, group totals, `groupFilter` and `groupSort` follow the refs or signals they read.
