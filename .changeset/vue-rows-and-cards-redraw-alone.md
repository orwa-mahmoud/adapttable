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

A change to one row's data redraws that row alone, on desktop and on phone
cards, in every Vue kit, and a host component that renders again redraws no
row. This holds for a table without windowing, grouping, tree rows, row
details, pinned rows or row styling. One changed row among 100 phone cards
takes 5 to 7 ms at 4× CPU slowdown instead of 10 to 28.
