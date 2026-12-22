---
"@adapttable/core": patch
---

Sorting, filtering, grouping, pivoting and turning a page take less time on long tables. On 100,000 rows: turning a page of a sorted table 98 → 3 ms, turning the sort around 101 → 20 ms, a first sort by name 98 → 69 ms, a text filter 28 → 5 ms, grouping by one column 35 → 9 ms, a pivot 53 → 23 ms. A `rowKey` written inline no longer builds the rows again on every render.
