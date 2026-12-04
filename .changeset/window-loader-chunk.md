---
"@adapttable/react": minor
"@adapttable/angular": minor
---

A plain table no longer downloads the row window in its first load. The window code loads when the measured row count calls for it. `useKeyedVirtualization` and `useTableVirtualization` are imported from `@adapttable/react/window` (`useTableVirtualization` is still re-exported from `@adapttable/react`). `KEYED_WINDOW_RENDER` is imported from `@adapttable/react/features`. `useVirtualChromeBodyData` stays inside that window code.
