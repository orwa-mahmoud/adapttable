---
"@adapttable/vue": patch
"@adapttable/naive-ui": patch
"@adapttable/nuxt-ui": patch
"@adapttable/quasar": patch
"@adapttable/vuetify": patch
---

Vue tables draw and scroll with less work: a column's cell attributes are built once for all its rows, a windowed table redraws only the rows a scroll brings in, and a desktop table no longer builds its cards. `@adapttable/vue/adapter` gains `tableCellProps` for kits that draw their own cells.
