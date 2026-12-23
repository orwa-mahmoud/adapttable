---
"@adapttable/core": patch
---

Sorting a column that names only its key no longer logs "has no sortable value" in development, and neither does a first row without a value. The warning still names a column whose value cannot sort.
