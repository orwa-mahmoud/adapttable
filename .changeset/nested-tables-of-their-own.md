---
"@adapttable/core": patch
"@adapttable/ai": patch
"@adapttable/react": patch
"@adapttable/antd": patch
---

A table drawn in a row of another one is its own: it takes no selection, editing,
row detail or other feature of the outer table. Two tables with the same row ids
no longer open inside each other without end.
