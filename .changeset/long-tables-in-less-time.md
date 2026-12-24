---
"@adapttable/angular": patch
"@adapttable/core": patch
"@adapttable/react": patch
"@adapttable/vue": patch
---

Long tables sort, filter, group and export in less time.

- On 100,000 rows: turning a page of a sorted table 98 → 3 ms, turning the sort around 101 → 20 ms, a first sort by name 98 → 69 ms, a text filter 28 → 5 ms, grouping by one column 35 → 9 ms, a pivot 53 → 23 ms. A `rowKey` written inline no longer builds the rows again on every render.
- Checklist counts are kept while the rows, filters and search stay the same: with four checklists over 50,000 rows, ten page turns take 7 ms of counting instead of 120 ms.
- 20 pinned rows at the end of 50,000 rows take 2 µs a render instead of 5 ms. When two rows share an id, every part of the table names the first one.
- A PDF of 1,000 rows with long notes takes 28 ms instead of 900, and an Excel sheet of 4,500 rows 6 ms instead of 9, byte for byte the same.
- A total of decimal amounts stays exact while rows change: amounts that all become 0 total 0, not 2.8e-17.
- The cells a burst of live updates marked fade together: 200 changed rows redraw the table once, not 200 times.
- With cell navigation, a focus move or a keystroke reads no row id again while the rows are the same.
- A windowed table on a live feed lets go of the sizes it measured for rows that left.
- In a windowed custom layout, a focus move or a selection no longer reads every row.
