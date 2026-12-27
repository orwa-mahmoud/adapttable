---
"@adapttable/vue": patch
---

A Vue table follows what the app declares now:

- Rows and columns added to or removed from the app's own `ref([])`, with `push`, `splice` or an index assignment.
- `useFilter`, `useSort`, `useSearch`, `usePagination` and `useViews` in the component that also draws the table.
- The handlers and options of `rowReorder()`, `views({ modes })`, `rowActions([...])` and `groupAggregates` when they are declared again, also while a question is open.
- A feature added to a table on screen starts with its own options, and a filter's loaded choices stay while its loader runs again.
- After `KeepAlive`, a term typed just before the page left filters the table. After a retried load, a windowed table scrolls on.
