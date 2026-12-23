---
"@adapttable/angular": patch
"@adapttable/core": patch
"@adapttable/react": patch
"@adapttable/vue": patch
---

Copied cells and exported files hold what the table shows.

- A column that names only its `key` keeps its value's type in a file: Excel sums a number and shows a boolean as `TRUE`, and a negative number in a CSV is `-5`. A formula column's numbers are numbers in Excel too. A custom cell in Vue and Angular receives the value itself. Excel keeps 15 digits of a number, so a long numeric id needs `exportValue: (row) => String(row.id)`.
- `rowsToCsv`, `buildTableXlsx`, `buildTablePdf` and `buildExportTable` write the value of such a column as well.
- Copying a date writes the day the cell shows. Several choices are copied and exported as a list, `New, Hot`, which pastes back as the same choices.
- A PDF of a right-to-left table draws numbers, prices, percentages and dates the way they read, and `-5` keeps its sign in front. An Arabic sentence with a number in it stays whole in a left-to-right cell.
