---
"@adapttable/angular": patch
---

- With `fitColumns()`, the expand, reorder, selection and actions columns take the width their controls need, so none covers another. The buttons of the Actions column stand apart.
- Select all on a grouped table selects every row it shows, and `selection({ getId })` marks rows, cards and group checkboxes by the same ids.
- The side panel speaks the language of the UI library, and two tables on a page each tie their tabs to their own panel.
- A server render opens no `injectRowPatchStream` connection.
- Development says where `defaults` go when a table has a `source`, and names the filters whose `"auto"` choices it cannot derive.
- On a phone, `columnMenu()` keeps the Columns menu above the cards: hiding, moving and renaming a column change their fields.
- A group's caption breaks between words, never inside one, so its row keeps its height.
- With `virtualize()`, a server render holds the first rows or cards of a phone list, a tree, a grouped table or an infinite list, and the browser keeps them. An app that closes with a windowed table on the page ends without an error.
- The Retry button of a failed load has its own line below the error message.
