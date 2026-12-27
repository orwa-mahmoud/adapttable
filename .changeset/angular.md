---
"@adapttable/angular": minor
---

Rows, trees and groups:

- `tree({ selectDescendants: true })` ticks a whole branch with its parent, open or folded, and marks a parent of which only some rows are ticked, in the table and on the cards.
- `rowReorder()` moves the rows of a tree: among their siblings, and under another parent through `onTreeMove`, by drag, keyboard and menu. A row held by the keyboard ends its move when it leaves the data.
- Select all takes every row a tree or a grouped table shows, and `selection({ getId })` marks rows, cards and group checkboxes by the same ids.
- A group's caption breaks between words, never inside one, so its row keeps its height.

Editing:

- A column's own editor, `editor: { type: "custom", render }`, opens in the cell, the row form and the batch: `render` returns a component or a template.
- A cell and a row form open within the press that opens them, so fast typing after Enter, Tab or Edit loses no letter.
- A row's form keeps the focus in the field being typed in, and the row keeps its height and column widths.
- A screen reader hears why a field was refused, on the field itself. A blank column name says what is wrong and lets the focus go on.
- A letter typed in an editor builds no row or card again.

Layout, server rendering and development:

- With `fitColumns()`, the expand, reorder, selection and actions columns take the width their controls need, so none covers another. The buttons of the Actions column stand apart.
- On a phone, `columnMenu()` keeps the Columns menu above the cards: hiding, moving and renaming a column change their fields.
- The side panel speaks the language of the UI library, and two tables on a page each tie their tabs to their own panel.
- With `virtualize()`, a server render holds the first rows or cards of a phone list, a tree, a grouped table or an infinite list, and the browser keeps them. An app that closes with a windowed table on the page ends without an error.
- A server render opens no `injectRowPatchStream` connection.
- Development says where `defaults` go when a table has a `source`, and names the filters whose `"auto"` choices it cannot derive.
