---
"@adapttable/core": patch
"@adapttable/react": patch
"@adapttable/vue": patch
"@adapttable/angular": patch
---

A column that names only its `key` keeps its value's type in a file: Excel sums a number and shows a boolean as `TRUE`, and a negative number in a CSV is `-5`. A formula column's numbers are numbers in Excel too. A custom cell in Vue and Angular receives the value itself. The table looks the same. Excel keeps 15 digits of a number, so a long numeric id needs `exportValue: (row) => String(row.id)`.
