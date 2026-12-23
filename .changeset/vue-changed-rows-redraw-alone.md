---
"@adapttable/ant-design-vue": patch
"@adapttable/bootstrap-vue-next": patch
"@adapttable/element-plus": patch
"@adapttable/naive-ui": patch
"@adapttable/nuxt-ui": patch
"@adapttable/quasar": patch
"@adapttable/reka-ui": patch
"@adapttable/shadcn-vue": patch
"@adapttable/vue": minor
"@adapttable/vue-ark-ui": patch
"@adapttable/vue-headless-ui": patch
"@adapttable/vue-unstyled": patch
"@adapttable/vuestic-ui": patch
"@adapttable/vuetify": patch
---

A change to one row's data redraws that row alone in every Vue kit, on desktop and on phone cards, also with windowing, grouping, tree rows, row details, pinned rows or row styling. A host component that renders again redraws no row, a dragged row redraws only the rows whose marks change, and a table with `virtualizeColumns` keeps its rows while it scrolls down. One changed row among 100 phone cards takes 5 to 7 ms at 4× CPU slowdown instead of 10 to 28, and in a window of 1,000 rows 8 to 12 ms instead of 14 to 20.

**Breaking:** a change to a row needs a new row object, or a reactive one. Writing to a plain row object and handing over a new array that holds the same object no longer redraws the row in a table with one of those features: replace `row.score = 40` with a copy, `{ ...row, score: 40 }`.
