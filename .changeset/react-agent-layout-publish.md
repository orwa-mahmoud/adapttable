---
"@adapttable/ai-react": patch
"@adapttable/react": patch
"@adapttable/core": patch
---

The table agent's `bridge.publish` is called when a column is hidden, moved or pinned and when the selection changes, as in Vue and Angular, so a panel beside the table shows the table as it is. A feature follows the table's commits with `useTableRuntime().subscribe`.
