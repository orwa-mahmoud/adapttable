---
"@adapttable/core": patch
"@adapttable/react": patch
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/radix": patch
"@adapttable/shadcn": patch
"@adapttable/unstyled": patch
---

A callback written inside `features` knows the table's row: `editing((row) => save(row.id))`, `rowAppearance`, `cellSpan`, `grouping`, `rowDetail`, `tree`, `filters` and the rest need no annotation. `exportCsv()`, `exportXlsx()` and `exportPdf()` compile on their own in any table. `aggregate({ budget: "sum" }, { columns })` takes its row from the columns, so it fits `groupAggregates` as written.
