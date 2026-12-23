---
"@adapttable/core": patch
"@adapttable/react": patch
---

Cell navigation keeps its one Tab stop when a page change, a filter or a hidden column removes the active cell: the nearest cell left takes over. Before, the table was left with no cell in the Tab order.
