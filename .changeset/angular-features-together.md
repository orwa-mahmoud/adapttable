---
"@adapttable/angular": minor
"@adapttable/taiga-ui": patch
"@adapttable/angular-aria": patch
"@adapttable/angular-cdk": patch
"@adapttable/angular-material": patch
"@adapttable/angular-unstyled": patch
"@adapttable/ng-bootstrap": patch
"@adapttable/ng-zorro": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/spartan": patch
---

Features of an Angular table work together the way they do on their own.

- With `filters()` and `headerFilters()` together, the filters panel of a desktop table opens on the condition builder; `filters(defs, { fields: true })` draws the fields there as well.
- The column menu opens the filters for its column, groups and ungroups beside `groupingPanel()`, and lists the reorder column to hide or pin.
- With cell navigation, Ctrl or Cmd with a click on a header selects the column, and so does a plain click on a header that does not sort.
- Exporting the selected rows follows `selection({ getId })`, nested rows included, and a right-click opens the menu of a child row.
- A source you build yourself keeps selection, pins and open details when a row's id changes, and its groups read the table's language.
- A narrow table gives up the columns that set `responsivePriority`, highest number first, and brings them back as it widens. In NG-ZORRO, pinned columns that do not fit stop sticking as well.
- Undo and redo write to the row an edit was made in, also after its id changed.
- A column marked `renameable` offers Rename in its header when you pass `columnMenu({ onRename })`.
- A custom layout counts its items per line again when you resize the items.
- In the Taiga UI kit, a multi-select cell saves its choices when the reader leaves it.
- `#tableFooter` draws between the rows and the pager.
- A host that holds the closed groups or the open branches as a plain list keeps an open cell draft when that list changes, and a branch whose children fail to load closes, so the next click asks again.
- An export under way keeps its progress, Cancel and Retry when you declare the features again.
- The pivot panel names each aggregation in the table's language.
- Enter saves a view under the name typed, and a view marked `readOnly` cannot be deleted.
- A select or multiple choice filter whose options do not load says so where the filter is, with the words of `labels.errorMessage`, and `injectFilterOptions` states the `error`.
- A `statusBar()` given with `provideAdaptTableFeatures()` shows its counts.
- The Retry button of a failed load rests while the retry is on its way.
- `icon` and `color` of row and bulk actions are drawn in the row, in its menu and in the selection bar: an icon may be a text glyph, and a red action takes the library's own danger look. Unstyled carries `data-color` for your stylesheet.
- `dirtyIndicators()` marks the cells a row save or a batch save has on its way.
- The context menu pins a column from its header and lets it go.
