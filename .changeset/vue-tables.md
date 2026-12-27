---
"@adapttable/vue": minor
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

Rows, cells and groups:

- `tree({ selectDescendants: true })` ticks a whole branch with its parent, open or folded, in the table and on cards, and marks a parent of which only some rows are ticked. A branch whose rows are being fetched carries `data-loading` on its control, for a style of your own.
- Copy, paste and fill act where the reader clicked last, also when the click lands on the text of an editable cell. Dragging over that text selects.
- A table inside a row keeps to itself: Ctrl+F opens the find bar of the table the reader is in.
- A grouped table, which shows every row, offers no page size. A long column name breaks inside its chip in the grouping panel, and the chip is as tall as its buttons.
- A failed load shows the message the server sent, in small text under "We couldn't load this data." A kit of your own gets it as `detail` in its `Error` slot.
- A server source that supports grouping says nothing of grouping being unavailable while its groups load.
- The Saved views menu draws its line only under saved views.
- The row checkbox keeps its room in a table whose columns fit their container.
- `classNames` reach the same parts in every kit, the filters drawer and its buttons and the row move controls included.
