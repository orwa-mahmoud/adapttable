---
"@adapttable/angular": patch
"@adapttable/core": patch
"@adapttable/react": patch
"@adapttable/vue": patch
"@adapttable/ai": patch
---

Copied cells and exported files hold what the table shows.

- A column that names only its `key` keeps its value's type in a file: Excel sums a number and shows a boolean as `TRUE`, and a negative number in a CSV is `-5`. A formula column's numbers are numbers in Excel too. A custom cell in Vue and Angular receives the value itself. Excel keeps 15 digits of a number, so a long numeric id needs `exportValue: (row) => String(row.id)`.
- `rowsToCsv`, `buildTableXlsx`, `buildTablePdf` and `buildExportTable` write the value of such a column as well.
- A copied date, and a date in a CSV, is its day, with its time when it has one: `2026-03-15 09:30`. Several choices are copied and exported as a list, `New, Hot`, which pastes back as the same choices.
- In React, exporting a grouped or tree table with `virtualize()` writes every row, not the ones on screen.
- A PDF of a right-to-left table draws numbers, prices, percentages and dates the way they read, and `-5` keeps its sign in front. An Arabic sentence with a number in it stays whole in a left-to-right cell.
- A cell whose accessor returns `null`, `undefined` or an empty text is empty everywhere: in find, copy, exports, the status bar, filter choices, group captions, pivot headings and to the assistant. `formatValue`, `exportValue` and `groupValue` still name it.
