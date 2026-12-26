---
"@adapttable/vue": minor
"@adapttable/ant-design-vue": patch
"@adapttable/bootstrap-vue-next": patch
"@adapttable/element-plus": patch
"@adapttable/naive-ui": patch
"@adapttable/nuxt-ui": patch
"@adapttable/quasar": patch
"@adapttable/reka-ui": patch
"@adapttable/shadcn-vue": patch
"@adapttable/vue-ark-ui": patch
"@adapttable/vue-headless-ui": patch
"@adapttable/vue-unstyled": patch
"@adapttable/vuestic-ui": patch
"@adapttable/vuetify": patch
---

Vue tables answer as the React and Angular ones do.

- `selection({ getId })` selects rows from their checkboxes, their group and a custom view, and an export of the selected rows writes them.
- A row that gets a new id keeps its selection, pin and open detail, in a table over `useServerData` or any source built outside it too. Undo and redo follow it, and a batch save clears its changed marks.
- A server-rendered table hydrates with the page the server drew, then follows the page's address.
- A server source with a `total` offers "select all matching" and reaches every page.
- `columnMenu()` offers a rename only with `onRename`, the callback that keeps the new name.
- `editHistory({ onChange })` hands the history to your own undo control: on mount and whenever it can undo or redo. With row or batch editing and no `editing()`, the table edits as usual and offers no undo.
- Enter and Escape that end a composed word stay with the input method, in the assistant and in Safari too. `isComposingKey(event)`, on `@adapttable/vue/adapter`, tells such a key.
- "All matching" stays selected when a row gets a new id and when the app hands the same selected ids in a new list, and selecting it is said to a screen reader.
- A boolean cell saves on the tick, and focus goes back to its cell.
- A custom layout counts its items per line again when the host resizes the items, so the arrow keys keep to the lines on screen.
- `window.print()` called from a button prints every row of a windowed table.
- `useFilter`, `useSort`, `useSearch`, `usePagination` and `useViews` hold a value from the moment it is set, so one handler can set it, read it and change it again.
- A sparkline column keeps the header given in its `column` options.
- A live feed the app closes reports `closed`, and opens again when its address or `enabled` changes.
- A select or multiple choice filter whose options do not load says so where the filter is, with the words of `labels.errorMessage`. `classNames.filterOptionsError` styles the line.
- A relative date filter offers its days by name, with a number box for "last" and "next" days. The two bounds of a range filter are named From and To, in the header row too, a text filter shows its `placeholder`, and the empty choice of a select filter reads All.
- A narrow table gives up the columns that set `responsivePriority`, highest number first; the cards keep every field.
- `batchEditing()` outlines a changed cell, in a high-contrast theme too, and there the grouping panel keeps its frame.
- A sort by several columns is announced level by level. Moving or sizing a column with the keyboard says where it went, or how wide it is, and the phone's sort button says what a press does, such as "Sort descending".
- A row held by the pointer or the keyboard stays held while live rows arrive around it.
- Focus stays in the table when a filter chip, a grouping chip, a saved view, a condition of the AND/OR builder, a pivot field, the selection bar or the batch bar goes away. It returns to the row when its editing ends, and to where the reader was once a change of the assistant is decided.
- `getView().neutralTable` shows a search, filter, sort or page change as soon as the action returns, together with the rows of the same view.
- A pivot field keeps the focus as its buttons move it, so pressing one again moves the same field on.
- A row or batch save that ends while `KeepAlive` has put the table away counts: the table comes back with the edit closed and its undo recorded, or with the draft and the error when the host refused.
- `useTableVirtualization` rests while `KeepAlive` has put its component away, and asks for no more rows.
- In row and batch editing each open field is named by its column, such as "Edit cell: Price".
- The command palette keeps the active command in view, and a screen reader hears when nothing matches.
- The assistant's receipt says each change in words to a screen reader, and its arrow points the way the table reads.
- `useSavedViews()` returns `error`: why the last change was not kept, or the list did not load.
- A column layout or editing feature added to or taken from `features` applies at once.
- A windowed table counts the real height of the rows it drew first, in Naive UI and Nuxt UI too.
- A tree branch that is loading keeps its spinner, and a failed load closes it, when the app passes a new `onLoadChildren` meanwhile.
- Tab enters a windowed custom layout wherever it is scrolled.
- The column menu groups by a column when `groupingPanel()` is composed, and `contextMenu()` offers "Filter column" when `filters()` is composed and opens its panel; `onFilter` still takes over.
- The command palette clears the filters of the AND/OR builder.
- In development, a table says when columns are marked `editable` without an edit handler and when a filter's options do not load.
- `DataTable` takes `onRowsChange`, `prefetch` and `onClearFilters`.
- `sortByOptions` sets the choices of the sort select, on desktop tables too.
- `filters(defs, { extraChips, filterLabels })` adds chips of your own and names the filter chips.
- `headerFilters({ closeOnSelect: true })` closes a column's filter once a choice is made.
- The `toolbarStart` and `toolbarEnd` slots draw at the two ends of the toolbar.
- With `cellNavigation()`, Ctrl+End and the announced row count stop at the last row drawn when a group or a tree branch is closed.
- With `dirtyIndicators()`, the row or card of a changed cell carries `data-dirty` until its save resolves, and a changed cell flashes in windowed, grouped, tree, pinned-row, spanned and detail-row tables too.
- A composed feature that cannot run says so: the root lists the active kinds in `data-adapttable-notices`, and the status strip prints each notice when `statusBar()` or `selectionStats()` is composed.
- `statusBar()` shows the row range before anything is selected. A group's checkbox names its group: "Select all: Asia". A sparkline's line is 1.25 wide over a 25% fill.
- `useTableData` filters its rows by the `filters` it is given without an `engine` option, and a checklist counts only the rows an advanced filter keeps.
- `@adapttable/vue/adapter` gains `funnelGlyph`, `pinGlyph`, `FUNNEL_PATH` and `PIN_PATH`.
- The `multiSort`, `fitColumns` and `collapsibleColumnGroups` table props are deprecated in favour of the features of the same name.
- The Saved views menu says "Saved views could not be updated", in all 20 languages, when a view could not be saved or deleted; `labels.savedViewsError` changes the words and `classNames.viewsError` styles the line. `SavedViewsPanel` shows the same line when it is given the `error` of `useSavedViews()`.
