---
"@adapttable/angular": patch
"@adapttable/angular-aria": patch
"@adapttable/angular-cdk": patch
"@adapttable/angular-material": patch
"@adapttable/angular-unstyled": patch
"@adapttable/core": patch
"@adapttable/i18n": patch
"@adapttable/ng-bootstrap": patch
"@adapttable/ng-zorro": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/react": patch
"@adapttable/spartan": patch
"@adapttable/taiga-ui": patch
"@adapttable/vue": patch
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/radix": patch
"@adapttable/unstyled": patch
---

- Double-clicking anywhere in an editable cell opens its editor, also below the value in a tall row. With `editActivation: "click"` one click anywhere in the cell does.
- A paste or a fill into a column with a number, boolean or multi-select editor commits what typing the same text would: `42` is a number, `TRUE` is `true`, and `New, Hot` is the two choices. A cell whose editor cannot read the text keeps its value.
- Find in table keeps every letter you type: the match is selected and scrolled into view while the cursor stays in the box, and Enter and the arrows walk to a match and take focus there.
- An arrow key held with Alt, Ctrl or Cmd on a card, and any key held with Alt in a cell, stays the browser's: Alt+Left goes back.
- A paste into a select takes a choice by its value or by the label it shows, and a paste into a date, time or date-and-time editor takes only text that is one. Any other text leaves the cell as it is.
- A paste into a multi-select takes a choice whose own label holds a comma, such as "Research, Design".
- Keys typed into a text field or a list inside the table, such as a filter in a header, stay in that field: the arrows, Home and End move its cursor, and Ctrl+C, V and Z work on its own text.
- A `Date` stored as midnight UTC opens in the date editor on the day the table shows, west of Greenwich too.
- Enter and Escape that belong to a Japanese, Chinese or Korean input method leave a cell or row editor open.
- When a live change adds or removes rows above the focused cell, the focus and the selection stay on their rows, so Enter, a paste and a copy act on the row the reader chose. A sort that puts other rows between the selected ones clears the selection.
- Undo puts back the value a column stores: with an `editValue` and a `parseValue`, or a number or multi-select editor, `onCellEdit` receives the number or the list, not its text.
- An undo or a redo the host refuses is said to have failed and stays available, in all 20 languages. An undo of an edit in a new row reaches the row under the id the server gave it.
- Opening a `<details>` in a cell, or using a switch, a combobox or editable text there, no longer runs `onRowClick` as well.
- A paste or Ctrl+D over cells nobody can edit no longer calls `onPaste` or `onFill` with an empty list.
- A saved view's name, a renamed column, an open filter panel and, in Angular, the Columns and Views panels leave Enter and Escape to the input method too.
- In a grouped or tree React table, the keyboard, paste, fill, copy, find, the selection's figures and a range export act on the row you see. The table's row count and its scroll to a row follow the same rows.
- In an Angular table with groups, a tree or pinned rows, a cell command acts on the row you see: Enter, paste, fill, copy, find, the selection totals and an export of the selected range all follow the rows as drawn, and so do Tab from an editor and the scroll to a row in a long list.
- When a live sort, a filter or a refetch takes the row of an open cell editor off the page, `onEditCancel` receives the text that was typed.
- The arrow keys walk a menu, list or dialog opened over the table and leave the focused cell where it is.
- In React, undo follows a row that was given another id, and a paste into read-only columns no longer calls your handler with an empty list.
- A React table whose editable columns take only a paste or a fill is no longer told in development that its cells cannot be edited.
- A click on a control in a column header, or in a panel opened from it, is that control's own and selects no column.
