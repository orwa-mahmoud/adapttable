---
"@adapttable/react": patch
---

`useTableChrome` and `useDataTable` with `bulkActions` start from `defaultSelectedIds`: those rows are selected on the first draw, and `onSelectionChange` is told them instead of an empty list.
