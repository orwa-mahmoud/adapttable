---
"@adapttable/core": patch
"@adapttable/react": patch
---

A table on its first page no longer scrolls the page back when it turns into cards. `scrollResetKeys` reads an infinite list as page one, so the switch from a paged desktop to cards that load more is not a view change; leaving a later page for cards still scrolls back, because the rows return to the start.
