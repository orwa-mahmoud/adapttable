---
"@adapttable/core": patch
---

`AVG`, `MIN` and `MAX` leave empty cells out instead of counting them as zero, so
a formula and the table's own average agree. A formula with thousands of nested
brackets is reported as an error instead of stopping the page. A pasted cell
whose text starts with a quote keeps its quotes and its own row, and filling down
from `001`, `002` goes on with `003`.
