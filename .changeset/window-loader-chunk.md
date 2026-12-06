---
"@adapttable/react": minor
"@adapttable/angular": minor
---

A plain Vue or Angular table loads the row window when its painted row count calls for it, and keeps the rows it already has while that code loads. React stays direct unless the host composes `virtualize()`. `useTableVirtualization` is still imported from `@adapttable/react`. `useKeyedVirtualization`, `useTableVirtualization` and `KEYED_WINDOW_RENDER` are still imported from `@adapttable/react/adapter`, and those are the same values `@adapttable/react/window` exports. `useVirtualChromeBodyData` stays on `@adapttable/react/adapter`. On Angular, `injectKeyedVirtualization`, `injectKeyedVirtualizer`, `injectTableVirtualization` and `injectTableVirtualizer` are still imported from `@adapttable/angular`, and those are the same functions `@adapttable/angular/virtualize` exports. `virtualize` and `VirtualizeOptions` are still imported from `@adapttable/angular/features`, and `virtualize()` is the same function `@adapttable/angular/virtualize` exports.
