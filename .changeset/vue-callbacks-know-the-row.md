---
"@adapttable/vue": patch
"@adapttable/ant-design-vue": patch
"@adapttable/bootstrap-vue-next": patch
"@adapttable/element-plus": patch
"@adapttable/naive-ui": patch
"@adapttable/nuxt-ui": patch
"@adapttable/quasar": patch
"@adapttable/reka-ui": patch
"@adapttable/shadcn-vue": patch
"@adapttable/vue-ark-ui": patch
"@adapttable/vue-headless-ui": patch
"@adapttable/vue-unstyled": patch
"@adapttable/vuestic-ui": patch
"@adapttable/vuetify": patch
---

A callback written in a template's `features` knows the table's row: `:features="[editing((row) => save(row.id))]"` type-checks with no type argument, and so do `rowAppearance`, `cellSpan`, `grouping`, `rowDetail`, `tree`, `filters`, the families and the preset. `aggregate({ budget: "sum" }, { columns })` takes its row from the columns, so it fits `groupAggregates` as written.
