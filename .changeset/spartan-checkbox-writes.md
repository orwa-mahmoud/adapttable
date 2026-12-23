---
"@adapttable/spartan": patch
---

A row checkbox is written to only when its state changes, not on every render of the table. A row's action menu listens for renders and window resizes only while it is open.
