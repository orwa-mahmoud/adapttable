---
"@adapttable/ant-design-vue": minor
"@adapttable/bootstrap-vue-next": minor
"@adapttable/element-plus": minor
"@adapttable/naive-ui": minor
"@adapttable/nuxt-ui": minor
"@adapttable/quasar": minor
"@adapttable/reka-ui": minor
"@adapttable/shadcn-vue": minor
"@adapttable/vue": minor
"@adapttable/vue-ark-ui": minor
"@adapttable/vue-headless-ui": minor
"@adapttable/vue-unstyled": minor
"@adapttable/vuestic-ui": minor
"@adapttable/vuetify": minor
---

`columnLayout()` applies the layout a table is given: the hidden columns, order,
pins and widths of `columnLayout` or `defaultColumnLayout`. It draws no control.
Import it from `@adapttable/<kit>/column-layout`, or from
`@adapttable/vue/features`.

**Breaking:** a kit table applies those parts of a passed layout only when a
layout feature is composed — `columnLayout()`, the columns menu, resizing,
fitting, collapsible column groups, the context menu or Saved Views. A table
with none of them draws its declared columns under the layout's display names,
and says so in development. Add `columnLayout()` to its `features` to apply the
layout. The `collapsibleColumnGroups` table prop draws its toggles beside
`columnGroups()` only with one of those features;
`collapsibleColumnGroups()` brings the headings, the toggles and the layout.
