---
"@adapttable/angular": patch
"@adapttable/core": minor
"@adapttable/react": patch
"@adapttable/vue": patch
---

- `hideOnMobile` and `hideOnDesktop` hold in a React table that lets the reader arrange columns, move by cell, find, export or draw a tree. Arrow keys, find, the range figures and pinned columns follow the columns on screen.
- An exported file holds the same columns on a phone and on a desktop in every framework. An export of your own can name the columns on screen through `ExportContext.rangeColumns`.
- With `headerFilters()`, a phone card list has the filter fields in the Filters panel in React and Angular, as in Vue: cards have no header cells to hold them. A table that changes between cards and rows follows.
- In a custom view layout, `noResults` is true only while there are no rows to show.
- In React, a phone card keeps the columns that `responsivePriority` gives up in a narrow table, as in Vue and Angular.
