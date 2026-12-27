---
"@adapttable/ai-react": patch
"@adapttable/angular": patch
"@adapttable/core": patch
"@adapttable/react": minor
---

A table that holds its own state tells your handler about it.

- In React, `selection({ onSelectionChange })` without `selectedIds` is called with the rows selected at the start and after every change, once each. In React and Angular, `onCollapsedGroupIdsChange` and `onExpandedIdsChange` are called after every change when you leave out the matching ids. The React hooks `useSelection`, `useGroupCollapse` and `useTreeExpansion` tell their handler of every change too.
- `useTableChrome` and `useDataTable` with `bulkActions` start from `defaultSelectedIds`.
- The table agent's `bridge.publish` is called when a column is hidden, moved or pinned and when the selection changes, in React as in Vue and Angular. A feature follows the table's commits with `useTableRuntime().subscribe`.
- React: `densityChooser()` keeps the density a reader picks in the address, so a reload, a shared link and a saved view bring it back. The table prop `defaultDensity` names the one it starts at.
- React: `rowDetail` and `nestedTable` take `expandedRowIds` and `onExpandedRowIdsChange`, `tree` takes `defaultExpandedIds`, and `grouping` takes `defaultCollapsedGroupIds`.
- React: `useSavedViews` returns `error`, why the last change to the views was not kept.
- An assistant drawn inside the table, on the session from `useFeatureState(TABLE_AGENT_STATE)`, finishes its answer when the table draws again.
