---
"@adapttable/angular": patch
"@adapttable/core": patch
"@adapttable/react": patch
"@adapttable/vue": patch
---

A server that answers with groups is drawn in full. Rows that arrive inside a
group can be selected and edited, and groups that only count their rows no
longer read as an empty table. A
source that declares `supports: { grouping: true }` no longer says grouping is
unavailable while its first groups load.
