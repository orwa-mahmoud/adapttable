---
"@adapttable/angular": minor
"@adapttable/angular-aria": minor
"@adapttable/angular-cdk": minor
"@adapttable/angular-material": minor
"@adapttable/angular-unstyled": minor
"@adapttable/ng-bootstrap": minor
"@adapttable/ng-zorro": minor
"@adapttable/ngx-bootstrap": minor
"@adapttable/spartan": minor
"@adapttable/taiga-ui": minor
---

**Breaking:** a plain table loads only what it draws: 19 to 21 KiB less code in every kit (gzip, Material 81.0 → 61.3 KiB). The parts below come with a feature. `standardFeatures()` includes them (with it a table loads 9 to 11 KiB more than before, for what its features gained in this release), and `npx @adapttable/cli migrate-v6` adds them to your tables. The [upgrade guide](https://adapttable.orwamahmoud.com/angular/migrating-to-0-17/) shows each change before and after.

- **Address:** add `urlState({ key, adapter })` from `/url-state` to each table whose page, sort, search and filters a link should hold. It replaces `[urlKey]` and `[urlSync]`, and a table without it does not read `ADAPTTABLE_URL_ADAPTER`. Without it the view stays in memory, and nothing else tells you.
- **Phone cards:** add `cards()` from `/cards`. Without it the table scrolls sideways on a phone.
- **Search box:** add `search()` from `/search`.
- **Row checkboxes and row actions:** import `selection`, `bulkActions` and `rowPinning` from the kit's own entries, not from `@adapttable/angular/features`. `columnSelectionCheckbox()` and `selectionStats()` no longer add row checkboxes. `renderRowActions` needs `rowActions()` or `rowPinning()`.
- **Column layout:** add `columnLayout()` to a table that is given a layout and has no other layout feature.
- **Sorting is a list:** `sortLevels` and `setSortLevels` replace `sortBy`, `sortDir` and `setSort`. Older links and saved views still open sorted.
- **Features and kits of your own:** one that fills the status strip extends `statusBar()` or `selectionStats()`; one that sets `renderRowDetail`, `nestedTable`, `densityChooser` or `fullscreen` is written with `feature(id, { … })`; and a kit draws its Filters button from `filters()` and its header rename from `columnMenu()`.
