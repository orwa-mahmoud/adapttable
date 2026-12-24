---
"@adapttable/core": patch
"@adapttable/vue": patch
"@adapttable/angular": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/chakra": patch
"@adapttable/antd": patch
"@adapttable/radix": patch
"@adapttable/base-ui": patch
"@adapttable/angular-unstyled": patch
"@adapttable/angular-material": patch
"@adapttable/ng-zorro": patch
"@adapttable/angular-aria": patch
"@adapttable/angular-cdk": patch
"@adapttable/taiga-ui": patch
"@adapttable/spartan": patch
"@adapttable/ant-design-vue": patch
"@adapttable/bootstrap-vue-next": patch
"@adapttable/element-plus": patch
"@adapttable/naive-ui": patch
"@adapttable/nuxt-ui": patch
"@adapttable/quasar": patch
"@adapttable/vue-unstyled": patch
"@adapttable/vuestic-ui": patch
"@adapttable/vuetify": patch
"@adapttable/react": patch
---

The first load and a dragged row look right in every kit.

- While rows load, MUI, Chakra, Radix and Base UI show their own table with one bar per column, inside the table's width. The placeholder table fills the width in Angular Unstyled, Material, Aria, CDK, Taiga UI and Spartan.
- On a phone the placeholders are the library's own cards, spaced like the cards that replace them. Element Plus draws its shimmer, and BootstrapVue Next's placeholder rows have its table's lines and padding.
- A row being dragged fades, and a line marks where it lands, in every Angular and Vue kit. In React, Vue and Angular the line shows over the handle, pinned cells and cells with a background of their own. A row keeps the shadow and opacity its `rowStyle` gives it.
- A failed load keeps its distance from the table's edge in Angular Aria and Angular CDK.
- In a table given a `source` too, a row lands on the side its line shows: dropped on the upper edge of a row further down, it goes above that row.
- A drop lands where that line is in a table given a `source` as well: on the upper edge of a row further down, the row goes above it.
- In React, the line that shows where a dragged row lands also crosses the handle and pinned cells.
- A row dragged over the middle of another in a flat list shows a line on the side it lands on, not a box around the row.
- MUI's loading table no longer makes the page scroll sideways.
- A row being dragged, or moved from the keyboard, stays in hand when a live change adds or removes rows above it, and a move whose row is gone is said to be cancelled.
- In every Vue kit, a key the page has already handled, or one that belongs to a word being composed, leaves a row where it is.
