---
"@adapttable/vue": patch
---

A table with a pinned column no longer widens itself while it sits idle. Its minimum width counts the expand, reorder, selection and actions columns at their reserved widths, so the actions column stops growing frame after frame and the browser stops reporting ResizeObserver loop errors.
