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

A Vue table follows what the app declares now:

- Rows and columns added to or removed from the app's own `ref([])`, with `push`, `splice` or an index assignment.
- `useFilter`, `useSort`, `useSearch`, `usePagination` and `useViews` in the component that also draws the table.
- The handlers and options of `rowReorder()`, `views({ modes })`, `rowActions([...])` and `groupAggregates` when they are declared again, also while a question is open.
- A feature added to a table on screen starts with its own options, and a filter's loaded choices stay while its loader runs again.
- After `KeepAlive`, a term typed just before the page left filters the table. After a retried load, a windowed table scrolls on.
- A page drawn on a server is the page the browser shows first: pinned rows stand in their place, and row actions, "Add row", Undo and Redo are there, turned off until the page is live. Resize handles and column checkboxes keep their place too. A load-more list starts at its first rows, and a link with `?find=` opens the find bar without a hydration warning.
