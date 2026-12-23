---
"@adapttable/core": patch
---

An export the table sends to a server (`fetchAll` or `request`) carries the nested AND/OR filters and the complete multi-sort chain as `query.filterTree` and `query.sortLevels`, so the file holds the rows on screen, in their order. No export query, `onExportAll` included, sends a filter condition that is still waiting for a value.
