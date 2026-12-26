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
"@adapttable/shadcn": patch
---

- Double-clicking anywhere in an editable cell opens its editor, also below the value in a tall row. With `editActivation: "click"` one click anywhere in the cell does.
- A paste or a fill commits what typing the same text would: `42` is a number in a number column, `TRUE` is `true`, and `New, Hot` is two choices. A select takes a choice by its value or by the label it shows, also a label that holds a comma, and a date or time editor takes only text that is one. Any other text leaves the cell as it is.
- Find in table keeps every letter you type: the match is selected and scrolled into view while the cursor stays in the box, and Enter and the arrows walk to a match and take focus there.
- An arrow key held with Alt, Ctrl or Cmd on a card, and any key held with Alt in a cell, stays the browser's: Alt+Left goes back.
- Keys typed into a text field or a list inside the table, such as a filter in a header, stay in that field: the arrows, Home and End move its cursor, and Ctrl+C, V and Z work on its own text.
- A `Date` stored as midnight UTC opens in the date editor on the day the table shows, west of Greenwich too.
- Enter and Escape that belong to a Japanese, Chinese or Korean input method stay with it: in a cell or row editor, a saved view's name, a renamed column, an open filter panel, React's command palette and assistant, and in Angular's Columns and Views panels.
- When a live change adds or removes rows above the focused cell, the focus and the selection stay on their rows, so Enter, a paste and a copy act on the row the reader chose. A sort that puts other rows between the selected ones clears the selection.
- Undo puts back the value a column stores: with an `editValue` and a `parseValue`, or a number or multi-select editor, `onCellEdit` receives the number or the list, not its text.
- An undo or a redo the host refuses is said to have failed and stays available, in all 20 languages. An undo reaches its row under the id the server gave it.
- Opening a `<details>` in a cell, or using a switch, a combobox or editable text there, no longer runs `onRowClick` as well.
- A paste or Ctrl+D over cells nobody can edit no longer calls `onPaste` or `onFill` with an empty list.
- In a React table with groups or a tree, and in an Angular table with groups, a tree or pinned rows, the keyboard, paste, fill, copy, find, the selection's figures and an export of the selected range act on the row you see. Scrolling to a row in a long list follows the same rows.
- When a live sort, a filter or a refetch takes the row of an open cell editor off the page, `onEditCancel` receives the text that was typed.
- The arrow keys walk a menu, list or dialog opened over the table and leave the focused cell where it is.
- A React table whose editable columns take only a paste or a fill is no longer told in development that its cells cannot be edited.
- A click on a control in a column header, or in a panel opened from it, is that control's own and selects no column.
- A click, a key or a drag in a dialog, a menu or a list opened from a header, a row, a card or a cell stays there: it sorts no column, opens no row, moves no column and leaves the focused cell where it is. A right-click in it opens the browser's own menu, so a filter's text field can paste.
- In React, Escape in a cell's select editor closes its open list, and the next one cancels the edit.
- Counted labels read right for one, two and many in every language: "1 Zelle kopiert" in German, "Show 1 more group" in English.
