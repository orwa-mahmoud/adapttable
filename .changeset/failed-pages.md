---
"@adapttable/core": patch
"@adapttable/react": patch
---

- An infinite server list keeps the rows it has loaded when the next page
  fails, with the error and Retry under them.
- The pager of a cursor source offers the pages it can open: those visited and
  the next one. "Page 2 of 28" still names them all when the server counts its
  rows.
