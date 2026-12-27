---
"@adapttable/vue": patch
---

The keyboard stays in the table when a press moves, turns off or removes its own button. A moved or pinned row keeps the focus, a deleted row hands it to the next one, Undo and Redo hand it to each other, and clearing an empty view, retrying, loading the last rows or finishing a bulk action leave it in the table.
