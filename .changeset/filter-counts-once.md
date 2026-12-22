---
"@adapttable/core": patch
"@adapttable/vue": patch
---

Checklist counts are kept while the rows, filters and search stay the same, so turning a page or sorting a table with filters no longer counts every row again. With four checklists over 50,000 rows, ten page turns take 7 ms of counting instead of 120 ms.
