---
"@adapttable/vue": minor
---

Publish adapter sub-entries for headless row projection, grouping panel chrome, row reorder chrome and grouping mount so a plain table's first load does not pull that graph from the main adapter entry. Keep `mountGrouping`, `GroupingPanelChrome` and `RowReorderChrome` on `@adapttable/vue/adapter` via a thin runtime shell that re-exports the sub-entries without loading their chunks until imported.