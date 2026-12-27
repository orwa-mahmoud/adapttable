---
"@adapttable/core": patch
---

Numbers, formulas and files:

- Totals, averages, pivots and formulas show `0.3` for `0.1 + 0.2`.
- `AVG`, `MIN` and `MAX` leave empty cells out, a formula that reads another
  follows a row changed in place, and thousands of nested brackets are an error
  message instead of a stopped page.
- A column of `bigint` values sorts, filters and totals exactly, and exports its
  digits.
- A number is pasted with its separators or in Arabic digits, as `1,234.5` or
  `12,5`, when it reads one way only.
- A pasted cell keeps its quotes and its own row, and filling down from `001`,
  `002` goes on with `003`.
- A grouped file names each group when the column it is grouped by is hidden.
- Excel files hold long texts up to the cell limit, dates before March 1900 as
  text, and sheet names Excel accepts.
