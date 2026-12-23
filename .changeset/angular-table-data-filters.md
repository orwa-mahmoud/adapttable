---
"@adapttable/angular": minor
---

`injectTableData` filters its rows by the `filters` it is given without an `engine` option, using the built-in filter engine. `injectTableDataLean` takes the same options and builds filters only with the `engine` it is handed; the kits' tables use it, so a table without the filters feature carries no filter engine.
