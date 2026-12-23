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
- Enter and Escape that belong to a Japanese, Chinese or Korean input method leave a React cell or row editor open.
- A saved view's name, a renamed column and an open filter panel leave Enter and Escape to the input method too.
- In a grouped or tree React table, the keyboard, paste, fill, copy, find, the selection's figures and a range export act on the row you see. The table's row count and its scroll to a row follow the same rows.
