---
"@adapttable/ai": patch
"@adapttable/core": patch
---

The agent offers a cell edit only where the table can make it. With `editing()`
alone and `commit: "stage"` it no longer asks the reader about an edit that then
fails, and development says to set `commit: "immediate"` or compose
`batchEditing()`.
