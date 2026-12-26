---
"@adapttable/angular": minor
---

- `injectTableData` filters its rows by the `filters` it is given without an `engine` option. `injectTableDataLean` takes the same options and builds filters only with the `engine` it is handed; the kits' tables use it, so a table without the filters feature carries no filter engine.
- `@adapttable/angular/adapter` exports `AdaptTableRegion`, `AdaptStatusBar` and `AdaptSelectionStatsBar`, the plain parts a kit can use as they are.
- A `sparklineColumn` in a table draws with its own `kind`, `width`, `height`, `color` and `label`.
- The table's root element lists the composed features that cannot run in `data-adapttable-notices`, with or without a status bar.
- `@adapttable/angular/adapter` holds what the kits share: the inputs of a filter header row (`AdaptFilterHeaderRowModel`), a header filter's state (`injectHeaderFilterTrigger`), a context menu's (`injectLiveContextMenu`), and directives for the find box, the command box and native sheets, menus and panels.
