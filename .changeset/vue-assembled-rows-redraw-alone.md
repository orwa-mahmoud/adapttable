---
"@adapttable/vue": minor
---

A Vue table with windowing, grouping, tree rows, row details, pinned rows or
row styling draws a changed row alone, as a plain table does. One changed row in
a window of 1,000 takes 8 to 12 ms at 4× CPU slowdown instead of 14 to 20, and
among phone cards 8 to 11 ms instead of 17 to 20.

A change to a row needs a new row object, or a reactive one. Writing to a plain
row object and handing over a new array that holds the same object no longer
redraws the row in these tables: replace `row.score = 40` with a copy,
`{ ...row, score: 40 }`.
