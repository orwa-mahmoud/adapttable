---
"@adapttable/vue": patch
"@adapttable/angular": patch
"@adapttable/radix": patch
"@adapttable/mui": patch
"@adapttable/ant-design-vue": patch
"@adapttable/bootstrap-vue-next": patch
"@adapttable/element-plus": patch
"@adapttable/naive-ui": patch
"@adapttable/nuxt-ui": patch
"@adapttable/quasar": patch
"@adapttable/vuestic-ui": patch
"@adapttable/vuetify": patch
"@adapttable/angular-material": patch
"@adapttable/ng-bootstrap": patch
"@adapttable/ng-zorro": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/spartan": patch
"@adapttable/taiga-ui": patch
---

Headings, rows and page buttons line up.

- The current page is marked in the paging footer, and the page buttons sit at the end of the line, in every Vue and Angular kit.
- A heading follows its column's `align` in NG-ZORRO and Spartan, and starts where its cells start in Quasar, Vuestic UI and Taiga UI.
- Cells are centred in their row in Radix, Nuxt UI, Vuestic UI and the Bootstrap kits.
- A column-group toggle and a header's filter icon keep a small gap from the caption, and the filters button's icon keeps its gap in right-to-left tables.
- The `pager` part name is on the page buttons of every Angular kit.
