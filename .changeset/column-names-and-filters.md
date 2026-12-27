---
"@adapttable/core": patch
"@adapttable/react": patch
"@adapttable/vue": patch
"@adapttable/angular": patch
---

- A formula column without a `header` shows its key as words: `unitTotal` reads "Unit Total".
- A pivot table's column headers name each aggregation in the table's language, as the pivot panel does: "Sum Amount" in English, "Summe Betrag" with `labels: { selectionSum: "Summe" }` passed to `pivotTableModel`.
- A filter listed in `filters` for a column that reads its value through `i18n` matches and offers that column's values when the row has no field under the filter's own key, and `options: "auto"` lists the choices the column shows.
- A `groupFilter` or `groupSort` function that reads your own state, such as a threshold, is asked again when you hand over a new one, over the same rows. Taking the function away shows every group again, in the order of the rows.
- In React, a `sparklineColumn` keeps the header given in its `column` options.
- Sorting a column that names only its key no longer logs "has no sortable value" in development. The warning still names a column whose value cannot sort.
- A server table whose filters need no counts sends no `facets` field, and `serverFilterKeys(...)` logs no `supports.facets` warning for it.
- An infinite list with a multi-select or AND/OR filter keeps its loaded rows and its place when something else in the URL changes, such as a column width or another table's page.
- Collapsing every group, or pinning many rows, works when the list is too long for the URL: the table keeps it until the next change, and says so in development. A reload or a shared link does not have it.
- A filter too long for the URL stays on the table when a column is hidden, the sort changes or another table changes the URL.
- A tree branch loaded on demand loads again when it is opened after a refresh that left its children out.
- With `routerUrlAdapter`, a second change made before the route has changed keeps the first: sorting and then turning the page leaves both in the URL.
- With `routerUrlAdapter`, a change that leaves the URL as it is, such as loading more of an infinite list, starts no navigation.
- A table beside a router leaves the router's own data in the history entry, which Vue Router, React Router and Next.js read on Back and Forward.
- A column width dragged just before leaving a page is not written onto the next page's address.
- A column takes the whole width it is resized to when the text of another column needs more room than that column has.
- A page of a server table asked for just before leaving a screen is not written onto the next page's address.
- Two browser tabs, or a table's menu and your own `useSavedViews`, keep each other's saved views: a change is made to the stored list as it is now.
- The saved-views controller names a change the store or the browser's storage refused, and a list that did not load, in the `error` of its snapshot.
- A saved view keeps a filter, a column layout or folded groups too long for the URL, and gives them back. In Angular, `injectSavedViews` follows the URL backend given by `ADAPTTABLE_URL_ADAPTER`.
- `collapsedRender` of a column group can return an element, as its type says, and a large integer (`bigint`).
- A computed column shows a `bigint`, and leaves the cell of an invalid date empty instead of failing.
- `buildFormulaColumns` names every column that takes part in a loop in `cycles`.
