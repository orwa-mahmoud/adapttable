---
"@adapttable/cli": minor
---

`adapttable migrate-column-layout [paths...] [--check]` prepares Vue and Angular
code for the release where a passed column layout is applied by a layout
feature. It adds `columnLayout()` to each table that passes a layout without
such a feature, and lists the tables it cannot settle.
