---
"@adapttable/vue": patch
---

`useTableData` filters its rows by the `filters` it is given without an `engine` option, so a table built by hand with `FilterHeaderRow` filters as the reader types.
