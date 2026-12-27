---
"@adapttable/core": patch
"@adapttable/react": patch
"@adapttable/vue": patch
---

Development warnings name the line that fixes them: `defaults` given to a table
that has a `source`, `options: "auto"` on a server table, a number column that
sorts by its formatted text, and a filter that reads a key no row has.
