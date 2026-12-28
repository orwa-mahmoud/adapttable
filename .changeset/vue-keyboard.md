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

The keyboard and screen readers:

- The keyboard stays where the reader works once a press is done: in the pager, on a moved or pinned row, on the row after a deleted one, and beside Undo, Redo, Print, Export, "Clear all", saved views, column pins, filter conditions and a saved batch of edits.
- A row that moves as live data arrives keeps the focus of its open editor, checkbox or button. When live data removes the row, the focus goes to the same control of the row now in its place.
- The side panel's arrow keys take the keyboard to the tab they open, and follow a right-to-left table.
- Ctrl+K opens the palette of the table the reader is in, and of the first table on the page while the focus is in none.
- While a filters panel has the keyboard, Ctrl+K opens the palette over it and Ctrl+F opens nothing behind it.
- A screen reader hears where a moved row went: "Row moved from 1 to 2".
- An arrow key draws the two rows the focus moves between, whatever is on screen.
- Ant Design Vue, BootstrapVueNext and Element Plus: the command palette opens with the keyboard in its search field, and closing it gives the keyboard back.
