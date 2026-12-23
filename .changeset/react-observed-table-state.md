---
"@adapttable/core": patch
"@adapttable/react": patch
"@adapttable/angular": patch
---

A table that holds its own state tells your handler about it. In React, `selection({ onSelectionChange })` without `selectedIds` is called with the rows selected at the start and after every change, once each. In React and Angular, so are `onCollapsedGroupIdsChange` and `onExpandedIdsChange` when you leave out the matching ids.
