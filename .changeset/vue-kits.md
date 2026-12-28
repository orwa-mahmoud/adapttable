---
"@adapttable/bootstrap-vue-next": patch
"@adapttable/naive-ui": patch
"@adapttable/nuxt-ui": patch
"@adapttable/shadcn-vue": patch
"@adapttable/vue-unstyled": patch
"@adapttable/vuestic-ui": patch
---

- The action buttons of a table row stand 4 px apart.
- A select opened on a value that is not one of its choices shows that value instead of an empty box.
- Naive UI: the "No results" and "No data" views stand clear of the table's frame, with the space Naive UI gives its own empty table, and the find bar stays on one spaced line.
- Nuxt UI: the density toggle changes the spacing of the rows on screen at once.
- shadcn-vue: an open filters popover, drawer or header filter leaves the screen with its table when `KeepAlive` puts the page away.
- shadcn-vue: a table with a filters drawer logs no Vue warning in development.
- Vuestic UI: the Retry button on a failed load is written in the alert's own colour, light and dark.
