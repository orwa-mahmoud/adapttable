---
"@adapttable/angular": patch
"@adapttable/angular-aria": patch
"@adapttable/angular-cdk": patch
"@adapttable/angular-material": patch
"@adapttable/ant-design-vue": patch
"@adapttable/base-ui": patch
"@adapttable/bootstrap-vue-next": patch
"@adapttable/chakra": patch
"@adapttable/core": patch
"@adapttable/element-plus": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/naive-ui": patch
"@adapttable/ng-bootstrap": patch
"@adapttable/ng-zorro": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/nuxt-ui": patch
"@adapttable/quasar": patch
"@adapttable/radix": patch
"@adapttable/reka-ui": patch
"@adapttable/shadcn-vue": patch
"@adapttable/spartan": patch
"@adapttable/taiga-ui": patch
"@adapttable/vue": patch
"@adapttable/vue-ark-ui": patch
"@adapttable/vue-headless-ui": patch
"@adapttable/vuestic-ui": patch
"@adapttable/vuetify": patch
---

Headings, rows, selection and page buttons line up.

- A selected row is tinted in its library's own colours, pinned cells included. The selection bar lines up with the toolbar and spaces its actions, and the checkbox column stays as narrow as its checkbox.
- The current page is marked in the paging footer, and the page buttons sit at the end of the line, in every Vue and Angular kit. The `pager` part name is on the page buttons of every Angular kit.
- A heading follows its column's `align` in NG-ZORRO and Spartan, and starts where its cells start in Quasar, Vuestic UI and Taiga UI.
- Cells are centred in their row in Radix, Nuxt UI, Vuestic UI and the Bootstrap kits, and a merged cell has a lighter fill.
- A column-group toggle and a header's filter icon keep a small gap from the caption, in right-to-left tables too.
- Row menus open under their button, stay on the page and list one action per line.
- With several sorted columns a screen reader hears every one of them, "Sorted by Name, ascending. Sorted by Age, descending", when a level is added, turned around or removed.
