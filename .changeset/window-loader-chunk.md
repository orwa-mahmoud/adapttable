---
"@adapttable/react": minor
"@adapttable/angular": minor
---

A plain table no longer downloads the row window in its first load. The window code loads when the measured row count calls for it. `useKeyedVirtualization`, `useTableVirtualization` and `KEYED_WINDOW_RENDER` are imported from `@adapttable/react/window`. `useVirtualChromeBodyData` stays inside that window code. On Angular, `virtualize` and the window injectors are imported from `@adapttable/angular/virtualize`.
