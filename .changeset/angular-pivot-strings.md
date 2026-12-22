---
"@adapttable/angular": patch
---

An Angular pivot is about 4.2 KB smaller (gzip): the native pivot panel with its table goes from 96.2 to 92.2 KiB. `pivotTableModel` and the pivot panel resolve the base strings and the pivot's own, as the React and Vue pivots do, and no longer every English string of the table.
