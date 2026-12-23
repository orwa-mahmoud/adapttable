---
"@adapttable/ai-react": patch
"@adapttable/angular": patch
"@adapttable/core": patch
"@adapttable/react": patch
---

A table that holds its own state tells your handler about it.

- In React, `selection({ onSelectionChange })` without `selectedIds` is called with the rows selected at the start and after every change, once each. In React and Angular, so are `onCollapsedGroupIdsChange` and `onExpandedIdsChange` when you leave out the matching ids.
- `useTableChrome` and `useDataTable` with `bulkActions` start from `defaultSelectedIds`.
- The table agent's `bridge.publish` is called when a column is hidden, moved or pinned and when the selection changes, in React as in Vue and Angular. A feature follows the table's commits with `useTableRuntime().subscribe`.
