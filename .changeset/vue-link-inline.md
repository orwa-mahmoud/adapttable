---
"@adapttable/vue": patch
---

`useFilter`, `useSort`, `useSearch`, `usePagination` and `useViews` work in the component that also draws the table with its features, columns or `row-key` written in the template. They redraw it only when what they show changes; before, such a page redrew without end.
