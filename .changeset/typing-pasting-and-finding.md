---
"@adapttable/angular": patch
"@adapttable/core": patch
"@adapttable/ng-bootstrap": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/react": patch
"@adapttable/vue": patch
---

- Double-clicking anywhere in an editable cell opens its editor, also below the value in a tall row. With `editActivation: "click"` one click anywhere in the cell does.
- A paste or a fill into a column with a number, boolean or multi-select editor commits what typing the same text would: `42` is a number, `TRUE` is `true`, and `New, Hot` is the two choices. A cell whose editor cannot read the text keeps its value.
- Find in table keeps every letter you type: the match is selected and scrolled into view while the cursor stays in the box, and Enter and the arrows walk to a match and take focus there.
- An arrow key held with Alt, Ctrl or Cmd on a card, and any key held with Alt in a cell, stays the browser's: Alt+Left goes back.
- A paste into a select takes a choice by its value or by the label it shows, and a paste into a date, time or date-and-time editor takes only text that is one. Any other text leaves the cell as it is.
- Keys typed into a text field or a list inside the table, such as a filter in a header, stay in that field: the arrows, Home and End move its cursor, and Ctrl+C, V and Z work on its own text.
- A `Date` stored as midnight UTC opens in the date editor on the day the table shows, west of Greenwich too.
- In an Angular table with groups, a tree or pinned rows, a cell command acts on the row you see: Enter, paste, fill, copy, find, the selection totals and an export of the selected range all follow the rows as drawn, and so do Tab from an editor and the scroll to a row in a long list.
