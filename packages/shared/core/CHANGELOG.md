# @adapttable/core

## 6.1.0

### Minor Changes

- 47c8391: The keyboard focus stays where the reader works: in the pager on the last and
  first page, and after "Clear all", undo and redo, export, print, moving a saved
  view, pinning a row or a column, folding a column group and adding a filter
  condition. The page no longer scrolls when a row is pinned.
  When live data removes the row the keyboard is in, the focus goes to the row in
  its place.
- cb92e70: Renaming a saved view to a name another view has keeps the field open and says
  why, in all 20 languages (`labels.viewNameTaken`).
- 04af413: - `tree({ selectDescendants: true })` ticks a whole branch with its parent, open
    or folded, and marks a parent of which only some rows are ticked.
  - Select all on a tree takes every row it shows, not its top level alone.

### Patch Changes

- 47c8391: The assistant:
  
  - A panel beside the table shows the write that waits for the reader with the
    session alone, as in the README. Undo, progress and "always allow" work there
    too.
  - A streamed reply carries `sessionId`, `pin` and `continueWithResults`, so a
    turn that asks for its results gets them.
  - The agent offers a cell edit only where the table can make it: with
    `editing()` alone, set `commit: "immediate"`, or compose `batchEditing()`.
  - Answering an approval, stopping or undoing a turn, or taking a permission back
    keeps the keyboard in the panel.
  - Setting the filters replaces the ones in force, so the agent can drop one and
    an undo takes back the one it added.
- c31741d: - The open column menu carries the same `data-adapttable-part` names in every Angular kit, so one stylesheet reaches all of them.
  - Every kit outlines a pinned column's button when the system uses high-contrast colors.
  - Escape in a header filter gives the focus back to its button inside a shadow root too.
- 47c8391: Development warnings name the line that fixes them: `defaults` given to a table
  that has a `source`, `options: "auto"` on a server table, a number column that
  sorts by its formatted text, and a filter that reads a key no row has.
- 47c8391: Filters:
  
  - Options that load on their own arrive even when the filters change while they
    are on their way, and in React's strict mode.
  - A number or date filter moved from a list operator to another drops the list
    from the chips and the address.
  - In the filter tree, a relative date or a true-or-false condition filters by the
    value it shows from the start, and an operator the column does not have is left
    out instead of read as another.
- 6f0d066: A table drawn in a row of another one is its own: it takes no selection, editing,
  row detail or other feature of the outer table. Two tables with the same row ids
  no longer open inside each other without end.
- 47c8391: Numbers, formulas and files:
  
  - Totals, averages, pivots and formulas show `0.3` for `0.1 + 0.2`.
  - `AVG`, `MIN` and `MAX` leave empty cells out, a formula that reads another
    follows a row changed in place, and thousands of nested brackets are an error
    message instead of a stopped page.
  - A column of `bigint` values sorts, filters and totals exactly, and exports its
    digits.
  - A number is pasted with its separators or in Arabic digits, as `1,234.5` or
    `12,5`, when it reads one way only.
  - A pasted cell keeps its quotes and its own row, and filling down from `001`,
    `002` goes on with `003`.
  - A grouped file names each group when the column it is grouped by is hidden.
  - Excel files hold long texts up to the cell limit, dates before March 1900 as
    text, and sheet names Excel accepts.
- 1bd11f7: With several tables on a page, or a table nested in a row, one of them answers:
  Ctrl+F, Ctrl+K, a right click and a press on a row are the innermost table's.
- a8e4859: ngx-bootstrap and Taiga UI: the command palette opens with the keyboard in its search field, from the toolbar and from an open filters panel.
- 47c8391: Panels on a phone:
  
  - React's column menu stands above the cards too: hiding, order and names act on
    the cards' fields, and its buttons are large enough for a finger.
  - The Columns and Saved views panels open where there is room and stay inside the
    screen, at their full width, left to right and right to left.
- 47c8391: Rows and cells:
  
  - Going back from a filtered list to page 3 of a server table lands on page 3.
  - Leaving a cell unchanged hands back the value the row holds: a date keeps its
    time and an empty value stays `null`.
  - A select editor shows what the cell holds when it is none of the choices, and a
    refused field of a row form or a batch tells a screen reader why.
  - A pivot's measure columns sort by their figures, and windowed columns cover the
    screen at the width they declare.
  - A table that keeps `useRowReorder` switched off no longer redraws without end.
  - A row that leaves the data while it is being moved ends the move, and a sort on
    a column that is gone is no longer read out.
  - A date and time editor opens on what an API sends, `2026-08-13T14:05:00Z` or a
    day alone, instead of empty.
  - Ctrl+V and the arrow keys stay in the table they are pressed in, also with a
    table nested in a row, and a copy after Tab is of the cell now focused.
  - Merged cells copy as one, and a paste or a fill writes nothing into the cells
    under them.
  - Selecting, filling and resizing by drag go on while live data updates values.
- a9b4a8e: - React: a list with `virtualize()` holds its first screenful of rows, cards or groups in the page a server sends.
  - Ctrl+K pressed in a dialog of the page's own stays there, and opens no table's command palette behind it.
  - MUI: a table without a `ThemeProvider` above it no longer reports a missing theme in the console.
- e68576f: Tables with server data:
  
  - An infinite list keeps the rows it has loaded when the next page fails, with
    the error and Retry under them.
  - The pager of a cursor source offers the pages it can open: those visited and
    the next one. "Page 2 of 28" still names them all when the server counts its
    rows, and a page that has lost its rows gives way to the last one.
  - A server that answers with groups is drawn in full: the rows inside a group
    are selected and edited like any other, and groups that only count their rows
    are shown. A parent goes by the rows inside its nested groups.
  - A request the table replaced no longer prints "Uncaught (in promise) AbortError"
    in the console. A failure of the server still does.
- e61cee7: The keyboard works in a table mounted inside a shadow root: a cell opens ready to
  type in, and the focus stays where the reader works.

## 6.0.1

### Patch Changes

- 944f93e: The package pages list every feature with its import and its guide, beside clips of the table at work.

## 6.0.0

### Major Changes

- 5c6d883: A table's sort is one list, `sortLevels`, and `setSortLevels` sets it. `setSort`, `sortBy` and `sortDir` are gone. `npx @adapttable/cli migrate-v6` rewrites your code.
  
  - `source.setSort("name", "desc")` is `source.setSortLevels([{ key: "name", dir: "desc" }])`, and an empty list clears the sort.
  - `defaults: { sortBy: "name" }` is `defaults: { sortLevels: [{ key: "name", dir: "asc" }] }`.
  - A sort by one column is a list of one level. A query handler that reads `query.sortBy` and `query.sortDir` reads `query.sortLevels[0]`.
  - The address holds `sort=name:desc`. Links and saved views with `sortBy` and `sortDir` still open sorted, and `parseTableQuery` reads both forms. A backend that parses the query string itself reads `sort`.
  - The engine takes `{ type: "setSortLevels", levels }`, and `createTableEngine` takes `defaults.sortLevels`.
  - `@adapttable/ai`: the capability `view.setSort` is `view.setSortLevels`, with `{ levels: [{ key, dir }] }`, so an assistant can sort by several columns. The context, the observation and `view.describe` give `sortLevels`. A backend or a policy that names the capability uses the new name.
  - `@adapttable/ai`: the context's `pinnedRows` takes only `{ top, bottom }`, two lists of row ids.
  - A sort by several columns blocks dragging rows, as a sort by one does.
  - A `FilterEngine` you write by hand adds the member `createTableFilters`, exported from `@adapttable/core/binding`. An engine made by `createFilterEngine` has it.
  - The defaults a nested table is handed (`NestedTableDefaults`) have no `urlSync`: a table keeps its view in memory unless it composes `urlState()`. Remove a binding such as `[urlSync]="d.urlSync"`.
  - `coreColumnSelectionCheckbox()` and `coreSelectionStats()` work on the selected cells and add no row checkboxes. Compose `coreSelection()` or `coreBulkActions()` for them.
  - `@adapttable/core/binding`: `nextSortLevels`, `sortLevelOf` and `readSortLevels` take the place of `nextSort`, `headerSortDir` and `readSortDir`. `PARAM_SORT_BY` and `PARAM_SORT_DIR` are on `@adapttable/core/query`.

### Minor Changes

- 5cdc4b0: The assistant's button is a 56 px circle in every kit, and `assistantButtonStyle` on `@adapttable/react/adapter` and `@adapttable/vue/adapter` gives a kit of your own the same size. A change that waits for approval shows as a dot on the button's corner. On a phone the assistant keeps clear of the screen's edge in seven Vue kits.
  
  "No results" sits in the middle of the table with its clear button below in eight Angular kits, BootstrapVue Next, Vuestic UI, Element Plus and Quasar. Naive UI's row menu opens over the cards instead of being cut off by their list.
  
  With header filters on, the table's header stays in place in every kit when no row matches, and while the rows of a changed filter load: the filter stays open with the cursor in it. "No results" with its "Clear all", or placeholder rows, show where the rows were.
  
  - In Arabic, Farsi, Hebrew and Urdu the arrow in an approval, and in the receipt of what the assistant did, points from the old value to the new one.
  - While the assistant waits for an answer, its box is named "Your answer" and its button "Answer" in React.
  - In a right-to-left page, the small corner of a message's bubble is beside the one who said it, in React and Vue.
  - A proposal taller than the assistant scrolls within its own height, clear of the message box, and a long conversation has one scroll bar. A long error or value wraps, and the **New messages** button stands in the middle.
  - In Angular CDK, Material and NG-ZORRO, an assistant on a right-to-left page opens its sheet from that side without a `dir` of its own.
  - **Vue**: choosing an example puts the cursor in the message box.
  - In every React kit, Retry is disabled while the retry it started is under way.
- d534915: Your own types flow through a table's features.
  
  - A callback written inside `features` knows the table's row, in React and in a Vue template: `editing((row) => save(row.id))`, `rowAppearance`, `cellSpan`, `grouping`, `rowDetail`, `tree`, `filters` and the rest need no annotation. `aggregate({ budget: "sum" }, { columns })` takes its row from the columns, and `exportCsv()`, `exportXlsx()` and `exportPdf()` compile on their own in any table.
  - `getParentId` accepts `null` for a root row.
  - `applyRowPatches` and the updater a row stream hands to `onPatch` return the kind of array they are given, so `useState(rows)` and its setter work with them as they are.
  - Every entry exports the types its own functions take and return. React's `tree()` options are `TreeFeatureOptions`, from `@adapttable/react/features`, the name Vue and Angular use.
  - A development warning about a handler that threw, an export that was refused or filter options that did not load carries the error itself, with its stack.
  - A `groupAggregates` function that reads your own state, such as a currency, gives new totals when you hand over a new one over the same rows. The same function reads no row again. A column's own `calculate` does the same.
  - In Vue and Angular, group totals, `groupFilter` and `groupSort` follow the refs or signals they read.
- 5cdc4b0: The `cards` view and `forceMobile` fit as many equal cards in a line as the table's own width allows: four at 1440 px, three at 1024 and one on a phone, in every kit. Windowing, group headings, reordering and the arrow keys follow the grid, and a tree keeps one card to a line. The cards of a nested group step in by its level, as a tree's cards do. For a kit of your own, `cardListStyle` on each binding's `./adapter` entry is the style of that list.
- d534915: - `hideOnMobile` and `hideOnDesktop` hold in a React table that lets the reader arrange columns, move by cell, find, export or draw a tree. Arrow keys, find, the range figures and pinned columns follow the columns on screen.
  - An exported file holds the same columns on a phone and on a desktop in every framework. An export of your own can name the columns on screen through `ExportContext.rangeColumns`.
  - With `headerFilters()`, a phone card list has the filter fields in the Filters panel in React and Angular, as in Vue: cards have no header cells to hold them. A table that changes between cards and rows follows.
  - In a custom view layout, `noResults` is true only while there are no rows to show.
  - In React, a phone card keeps the columns that `responsivePriority` gives up in a narrow table, as in Vue and Angular.
- 069559c: A long plain list draws only the rows or cards on screen, with no feature to add: in React from 500 rows on a desktop and 100 on a phone, in Angular from 1,000 and 500. At 1,000 rows on a processor slowed four times, first rows come 2.6 to 4.8 times sooner in React and 3.5 to 8 times sooner in Angular. Paged tables, grouped rows, trees and rows a server sends draw as they did, and Ant Design windows with `virtualize()`. The browser's own Find sees only the rows on screen; `virtualize(false)` draws every row.
  
  - The code that windows, about 14 KiB gzip in React and 11 KiB in Angular, stays out of a plain table's first load in every bundler and loads when a list needs it. Angular's window injectors have an entry of their own, `@adapttable/angular/window`, and `@adapttable/angular` exports them as before.
  - A long Vue table draws its first screenful while that code loads, keeps the reader's place and focus when the window takes over, and still prints every row. A windowed Vuetify table in a height-limited box stops when the wheel does.
  - Scrolling a windowed Angular table takes 7.7 ms of script instead of 9.8 for a step over 1,000 rows of 10 columns, at 4× CPU slowdown.
  - In React, a windowed list that empties and fills again goes on following its scroll box, and windowed columns start behind a loading view.
  - A windowed table in a closed tab or another hidden place draws one screenful instead of every row, in React, Vue and Angular, and an Angular app with a windowed table on the page closes without an error.
  - In React and Angular, Tab enters a windowed custom layout wherever it is scrolled.
  - In React and Angular, an infinite list inside `maxHeight` loads a page as its own box is scrolled near the end, and a page too short for the box brings the next.
  - An infinite tree stops loading by itself when a page only adds rows under a closed one, and **Load more** asks for the next.
  - In React, the rows of a tree windowed by `virtualize()` keep their number as it is scrolled, so Enter, paste, fill, find and a drag act on the row you see. In React, Vue and Angular a screen reader hears each row's place among all of them, and in React and Angular a drag in such a tree lands where you drop it.
  - In React and Angular, a windowed grouped table keeps each row's measured height with that row, so rows of different heights stay where they are as it scrolls. React measures the group rows too.
  - In React, a pinned total below the rows is a place of its own for the arrow keys, and in Angular pinned totals are not part of the grid.
  - **Ant Design**: printing a table with `virtualize()` prints every loaded row, grouped, as a tree or flat, also from `window.print()` in a script.
  - A layout of your own from `views()` prints every loaded row beside `virtualize()`, in React, Vue and Angular: while the page is printed, `view.virtual.lines` holds every line.
- 5cdc4b0: A right-click menu opens at the pointer and stays inside the window, at every scroll position and in right-to-left tables. It takes focus when it opens, walks with the arrow keys and closes on Escape in every kit, and Chakra UI draws it with its own `Menu`. In Angular its entries act on the row as it is now, and the menu closes when that row is gone.
  
  For a kit of your own: `placeMenuAtPoint`, on each binding's `./adapter` entry and `@adapttable/core/binding`, does the placing, and `useMenuKeyboard`, on `@adapttable/react/adapter`, gives that keyboard to a menu drawn in a plain element.
  
  - Base UI draws the right-click menu, the row menu and the move menu with its own `Menu`.
  - In React, a right-click menu that stays open while its row changes hands your entry the row as it reads now, and closes when the row is gone.
  - In React, a right-click menu opens on a tree's child rows and on tables that select by an id of their own, and hands your entry the row that was pressed.
  - In React, a header's right-click menu pins and unpins its column.
  - In React, a right-click, or a press and hold, on a phone card opens that row's menu.
- 93e3c64: A row's 3-dot menu opens as one column of named actions beside its button, without stretching the row, and closes on a press outside. In the unstyled kits the new `rowActionsList` class styles that list. For a kit of your own, `floatMenu` on each binding's `./adapter` entry puts the open list of a native `<details>` menu beside its button and closes it on a press outside.
  
  In every Vue kit:
  
  - The menu shows each action's icon beside its label.
  - A row or bulk action whose `color` is `"red"`, `"danger"` or `"error"` is drawn in the library's danger colour, in the row and in the menu.
  - A bulk action's icon shows in Reka UI, Ark UI and Headless UI too.
  - Vuetify's menu says why an action is blocked, under its label.
  - `classNames.rowActionsList` styles the open list. The `row-actions-list` part is on that list too, except in Naive UI, Quasar and Vuetify, where the list keeps the `row-actions-menu` part and also takes `classNames.rowActionsMenu`.
  - Choosing an action hands focus back to the menu's button, in Naive UI, Vuetify and Unstyled too.
- d534915: Server sources page by cursor, follow the table's mode and write their query.
  
  - A cursor source that cannot count its rows has a working pager in the paged mode: it reads "Page 2 of 3" for the pages visited plus the next one, and Next stops at the last page. A link to a page whose token is gone opens page 1. A `TableSource` of your own can set `pageCount` for the same pager.
  - `paginationMode="infinite"` on the table makes a server or query source load more instead of drawing a pager. A source given its own `paginationMode` keeps it, and a source of your own can follow the table through the optional `requestPaginationMode` method of `TableSource`.
  - A multi-column sort reaches the endpoint of a query source: `useQuerySource` sends `sortLevels`, as `useServerData` does.
  - `serializeTableQuery(query)` writes the query a server source hands your handler as a query string: page, search, sort, filters, the filter tree, grouping, aggregates and the cursor. `parseTableQuery` of `@adapttable/server` reads it back.
  - A React table hidden while its request runs, as in a kept tab, asks for its rows again when it is shown.
  - An infinite server list keeps the pages it has loaded when the next one fails. Retry, or scrolling on once the error is cleared, asks for the failed page again and adds it below.
  - A live change of the last loaded page, made while the next page of an infinite server list loads, updates that page in place.
  - A React table drawing a source you built (`useServerData`, or `useFrontendData` outside the table) moves its selection, pins, open details and drafts with a row that `rekeyRow` gives a new id.
  - In React, an infinite list keeps the pages it has loaded when a router hands the table a new `urlAdapter` for each address.
  - In Angular, a row of an infinite server list keeps its selection, pin and draft when a live feed gives it a new id.

### Patch Changes

- d534915: - The code of a table with `tableAgent()` is smaller: 42.2 to 35.5 KiB gzip in React and 39.9 to 35.4 in Vue.
  - The assistant sets a filter of your own type with the values that type stores.
  - When a browser grants the microphone but cannot record it, dictation reports an error instead of a refusal, and the microphone is released.
  - The assistant finds an operator, a column or a choice by name in a browser set to Turkish.
  - Dictation restarted right after it was stopped keeps listening, and Stop and a removed table both release the microphone.
  - Stop pressed while the browser asks for the microphone is kept: nothing is recorded once the reader allows it.
  - In Vue, the assistant makes every change of an answer, such as a filter and then a sort, and saves every row it edits or deletes in one step. A capability of your own can make several changes in a row.
  - When a request is refused or cannot reach the backend, the assistant says it could not answer and what to try, in all 20 languages. `assistant.errorCode` is `request-failed`, `assistant.error` holds the message, and the console the full error. A message written by your own transport or backend is shown as it is.
  - When an undo is refused, the assistant says so in plain words, in all 20 languages. `assistant.errorCode` is then `undo-failed`.
  - When a connection breaks or Stop is pressed after the assistant changed the table, the panel shows what it did, with Undo.
  - The assistant reads the nested columns of a server table, and a cell its column leaves empty as empty.
  - In Vue and Angular, the assistant selects the rows it names, and runs a bulk action on your own ids, in a table with `selection({ getId })`.
  - In React and Angular, the assistant's receipt shows the change of a cell it filled in or cleared, as it does in Vue.
- d534915: `batchEditing(onBatchEdit, options)` takes `EditingOptions<TRow>`, as `editing` and `rowEditing` do: `validateRow`, the edit observers and the rest take effect in batch mode, and the compiler names a misspelled option.
  
  - In React, a row saved as one or in a batch is marked unsaved until your handler has saved it, and is one step for undo beside `editing()`.
  - A row or a batch is no longer asked about its own save: a live value that says what the reader typed, also in another spelling such as 1,300 and 1300, is no conflict.
  - A row form or a batch closes when its save succeeds, also when the handler or the columns are written inline and the table renders while the save runs.
  - When a batch save fails after the app has taken some of the rows, a retry sends each row as it reads now.
  - A row deleted through `applyRowPatches` no longer counts as unsaved or failed.
  - With `dirtyIndicators()`, a cell loses its changed mark once your handler has saved it, also when its row was given another id while it was saving.
- d534915: - A formula column without a `header` shows its key as words: `unitTotal` reads "Unit Total".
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
- 4ff2e7b: An export the table sends to a server (`fetchAll` or `request`) carries the nested AND/OR filters and the complete multi-sort chain as `query.filterTree` and `query.sortLevels`, so the file holds the rows on screen, in their order. No export query, `onExportAll` included, sends a filter condition that is still waiting for a value.
- d534915: Copied cells and exported files hold what the table shows.
  
  - A column that names only its `key` keeps its value's type in a file: Excel sums a number and shows a boolean as `TRUE`, and a negative number in a CSV is `-5`. A formula column's numbers are numbers in Excel too. A custom cell in Vue and Angular receives the value itself. Excel keeps 15 digits of a number, so a long numeric id needs `exportValue: (row) => String(row.id)`.
  - `rowsToCsv`, `buildTableXlsx`, `buildTablePdf` and `buildExportTable` write the value of such a column as well.
  - A copied date, and a date in a CSV, is its day, with its time when it has one: `2026-03-15 09:30`. Several choices are copied and exported as a list, `New, Hot`, which pastes back as the same choices.
  - In React, exporting a grouped or tree table with `virtualize()` writes every row, not the ones on screen.
  - A PDF of a right-to-left table draws numbers, prices, percentages and dates the way they read, and `-5` keeps its sign in front. An Arabic sentence with a number in it stays whole in a left-to-right cell.
  - A cell whose accessor returns `null`, `undefined` or an empty text, in a column without a renderer of its own, stays empty for find, copy, exports, the status bar and the assistant. `formatValue` or `exportValue` gives it a text.
- 06a3513: The fill handle continues a decimal series: 0.1, 0.2, 0.3 fills 0.4, 0.5, 0.6 instead of repeating, and no filled value carries binary noise such as 0.30000000000000004.
- 8214422: `ROUND` in a table formula rounds halves away from zero, as spreadsheets do: `ROUND(-2.5, 0)` is `-3`, not `-2`. It also rounds a decimal as it is written, so `ROUND(1.005, 2)` is `1.01`, not `1`. A multiplied amount follows the same rule: `ROUND(4.5 * 0.15, 2)` is `0.68`.
  
  A formula tells an empty cell from a zero: `=qty = ""` is `FALSE` when `qty` is 0.
- 54e9ab7: Cell navigation keeps its one Tab stop when a page change, a filter or a hidden column removes the active cell: the nearest cell left takes over.
- 96476e1: A column's header filter button and its overlay are announced as "Filters: Name", so a screen reader tells the button from the column's sort button.
  
  - The two boxes of a range filter in the header are named "Age From" and "Age To".
  - The multiple choice in a header's filter row is named with what is chosen, "Status: Active", so a screen reader hears what the closed menu shows.
- 23b155b: A table that follows its UI library's language no longer downloads the assistant's strings unless it composes the assistant or the approval strip: about 2.3 KB less per language (gzip). With either feature the two halves load side by side and the table changes language once. `@adapttable/i18n/table-labels` serves `loadTableLabels` and `@adapttable/i18n/assistant-labels` serves `loadAssistantLabels`; `loadLabels`, `@adapttable/i18n/catalog` and `@adapttable/i18n/locales/<tag>` stay complete. A kit loads through `useKitLocaleLabels` and `withAssistantLocaleLabels`, new on `@adapttable/react/adapter` and `@adapttable/vue/adapter`.
- 57c879c: The first load and a dragged row look right in every kit.
  
  - While rows load, MUI, Chakra, Radix and Base UI show their own table with one bar per column, inside the table's width. The placeholder table fills the width in Angular Unstyled, Material, Aria, CDK, Taiga UI and Spartan.
  - On a phone the placeholders are the library's own cards, spaced like the cards that replace them. Element Plus draws its shimmer, and BootstrapVue Next's placeholder rows have its table's lines and padding.
  - A row being dragged fades, and a line marks where it lands, in every Angular and Vue kit. In React, Vue and Angular the line shows over the handle, pinned cells and cells with a background of their own. A row keeps the shadow and opacity its `rowStyle` gives it.
  - A failed load keeps its distance from the table's edge in Angular Aria and Angular CDK.
  - In a table given a `source` too, a row lands on the side its line shows: dropped on the upper edge of a row further down, it goes above that row.
  - MUI's loading table no longer makes the page scroll sideways.
  - A row being dragged, or moved from the keyboard, stays in hand when a live change adds or removes rows above it, and a move whose row is gone is said to be cancelled.
  - In every Vue kit, a key the page has already handled, or one that belongs to a word being composed, leaves a row where it is.
  - A row dragged over the middle of another in a flat list shows a line on the side it lands on, not a box around the row.
- d534915: Long tables sort, filter, group and export in less time.
  
  - On 100,000 rows: turning a page of a sorted table 98 → 3 ms, turning the sort around 101 → 20 ms, a first sort by name 98 → 69 ms, a text filter 28 → 5 ms, grouping by one column 35 → 9 ms, a pivot 53 → 23 ms. A `rowKey` written inline no longer builds the rows again on every render.
  - Checklist counts are kept while the rows, filters and search stay the same: with four checklists over 50,000 rows, ten page turns take 7 ms of counting instead of 120 ms.
  - 20 pinned rows at the end of 50,000 rows take 2 µs a render instead of 5 ms. When two rows share an id, every part of the table names the first one.
  - A PDF of 1,000 rows with long notes takes 28 ms instead of 900, and an Excel sheet of 4,500 rows 6 ms instead of 9, byte for byte the same.
  - A total of decimal amounts stays exact while rows change: amounts that all become 0 total 0, not 2.8e-17.
  - The cells a burst of live updates marked fade together: 200 changed rows redraw the table once, not 200 times.
  - Moving the focus or typing with cell navigation, and selecting in a windowed custom layout, no longer reads every row.
  - A windowed table on a live feed lets go of the sizes it measured for rows that left.
- 5cdc4b0: Menus and filter panels open in place and read clearly.
  
  - Column menus, saved views and row menus stay inside the page in MUI, ng-bootstrap and ngx-bootstrap.
  - A header filter opens over its own column in Unstyled, Vue Unstyled and Headless UI, and on a solid surface in Base UI. Chakra keeps the filter button on the caption's line, and Vuestic UI's header buttons read as the header.
  - In Unstyled and shadcn, the row move menu and the multiple choice of a header's filter row open above the table, so a short scroll box does not clip them, and close on a press outside. The move menu closes once a destination is chosen, and a press outside its question keeps the row where it is.
  - In Mantine, MUI, Ant Design, Radix, Unstyled and shadcn, the command palette opens above an open filters panel, Columns menu or header filter.
  - **Chakra**: menus, filters, dialogs and tooltips show while the table is fullscreen. **Radix**: in a fullscreen table they open above the sticky header and the assistant.
  - **Base UI**: a header filter and an action's tooltip open above pinned columns and the sticky header.
  - In Angular, the command palette opens above the menu, card or drawer it was opened from in Unstyled, Angular Aria, Taiga UI and both Bootstrap kits, an approval dialog above the assistant, and a select's list above the filter drawer in Taiga UI.
  - **Taiga UI and ngx-bootstrap**: menus open while the table is fullscreen.
  - The filter drawer's title and buttons sit on one line in Element Plus, NG-ZORRO, Taiga UI and ngx-bootstrap.
  - In NG-ZORRO, the Columns and saved views buttons open their menu on the first click after an Escape pressed elsewhere in the page closed it.
  - A filter with nothing chosen says so in MUI, Mantine and Ant Design.
  - The Columns menu shows a dash for a column with no total yet, so its first operation can be chosen.
  - A saved view's name starts at the row's edge and keeps its line on a narrow panel, with the delete buttons in one column.
  - Base UI's command palette opens in the kit's own dialog above its backdrop, lists one command to a line, and closes on a press outside.
  - A blocked row action or menu entry does not run when it is clicked in Chakra.
  - Renaming a saved view in the panel puts the cursor in the name on React 18.
  - The filter tree names a relative date's count in the reader's language, in React and Angular.
  - In React, a select or multiple choice filter whose options do not load says so where the filter is, with the words of `labels.errorMessage`, and `useFilterOptions` returns the `error`.
  - In React, Enter saves a view under the name typed, and a view that cannot be changed offers neither Delete nor saving over it.
  - In React, changing a filter in the table's own filter panel scrolls back to the top with `scrollToTopOnChange`.
  - A filter tree with a date, a list or an object as its value can be built on each render: the table keeps its selection and its scroll position while the value is the same.
  - A select filter set to a number shows that option in Ant Design.
  - In Ant Design, a click or Enter in a header filter or on its button, or on your own `headerActions`, leaves the column's sort as it is.
  - MUI's multiple choice filter shows and keeps a value from a link or a saved view that its options do not list.
  - The buttons beside a saved view say which view they act on: "Delete view: Overdue".
  - A select's list opens above the pinned rows and the header in Vuestic UI.
  - In Headless UI, a select's list and a menu end inside the screen on a phone.
  - In React and Angular, the Escape that closes a header filter leaves a dialog around the table open.
- 5e18fb7: A paste or fill runs `validate` and `validateRow`: refused cells are left out, reported to `onValidationFail`, and not counted in the announcement. Undo returns the stored value in a column with a `sortValue`, and in one whose `editValue` shows the field as it is.
- b8b08b8: The controls of a React table say more to a screen reader, and the keyboard stays in the table.
  
  - A group's toggle and its checkbox name their group ("Collapse group: Asia", "Select all: Asia"), the density button its value ("Density: Compact"), and each field of a row or batch being edited its column ("Edit cell: Price").
  - The Columns and Saved views buttons announce a dialog. A column's eye and pin say their state once, in their name: a stylesheet that reads `aria-pressed` on them reads `data-active` instead.
  - Moving a column with the arrow keys says where it stands now, "Price moved to 3 of 8", and resizing one says its new width, in all 20 languages.
  - A sort by several columns is announced level by level: "Sorted by Name, ascending. Sorted by Age, descending".
  - The number of selected rows is announced as it changes.
  - The command palette scrolls the highlighted command into view and says when no command matches.
  - On a phone, the sort direction button shows the direction it is named after.
  - The multiple choice in a header row opens a dialog named after its column, and MUI's text filter box is named after its filter.
  - Removing a filter chip, a grouping or a saved view, clearing the selection and closing find keep the keyboard focus in the table.
  - Focus also stays near after a condition of the AND/OR builder or a pivot field is removed, a batch is saved or dropped, and a row's editing ends, also while a select's list is open. A pivot field keeps the focus as its buttons move it, and focus returns to where the reader was once a change of the assistant is decided.
  - One Escape closes one layer: a select's open list before the Columns menu or header filter around it, the command palette before a panel under it, and the Columns or Saved views menu before a dialog around the table.
  - A command of the palette can move the focus, and the focus stays where the command puts it.
  - The Columns, Saved views, Filters and header filter panels take the focus when they open in Ant Design, Mantine, MUI, Unstyled and shadcn, so Tab goes on inside them, and Escape gives it back to their button.
  - The row move menu is walked with the arrow keys in Ant Design, Unstyled and shadcn, and the question before a move opens with the focus on the answer that keeps the row, in Mantine too.
  - Unstyled and shadcn's row actions menu gives the focus back to its button when an entry is chosen.
  - In Unstyled and shadcn, the row move menu closes after a move, and a press outside cancels its question. The menu and the choices of a header's filter row are no longer cut off by a short table.
  - A server-rendered React table with `fullscreen()` hydrates without a mismatch.
  - Ant Design's row actions menu takes the focus when it opens, is walked with the arrow keys and gives the focus back to its button. Its entries are 44 px targets on a card.
  - The Saved views menu says "Saved views could not be updated", in all 20 languages, when a view could not be saved or deleted; `labels.savedViewsError` changes the words and `classNames.viewsError` styles the line in Unstyled and shadcn. `SavedViewsPanel` shows the same line when it is given the `error` of `useSavedViews`.
- cd0edbb: A table that holds its own state tells your handler about it.
  
  - In React, `selection({ onSelectionChange })` without `selectedIds` is called with the rows selected at the start and after every change, once each. In React and Angular, `onCollapsedGroupIdsChange` and `onExpandedIdsChange` are called after every change when you leave out the matching ids. The React hooks `useSelection`, `useGroupCollapse` and `useTreeExpansion` tell their handler of every change too.
  - `useTableChrome` and `useDataTable` with `bulkActions` start from `defaultSelectedIds`.
  - The table agent's `bridge.publish` is called when a column is hidden, moved or pinned and when the selection changes, in React as in Vue and Angular. A feature follows the table's commits with `useTableRuntime().subscribe`.
  - React: `densityChooser()` keeps the density a reader picks in the address, so a reload, a shared link and a saved view bring it back. The table prop `defaultDensity` names the one it starts at.
  - React: `rowDetail` and `nestedTable` take `expandedRowIds` and `onExpandedRowIdsChange`, `tree` takes `defaultExpandedIds`, and `grouping` takes `defaultCollapsedGroupIds`.
  - React: `useSavedViews` returns `error`, why the last change to the views was not kept.
  - An assistant drawn inside the table, on the session from `useFeatureState(TABLE_AGENT_STATE)`, finishes its answer when the table draws again.
- d534915: A React table does less work each time it draws.
  
  - Typing in the search box, selecting a row or scrolling a windowed table no longer forces a layout. Mantine, Radix and Base UI follow the table's own width as well, so a column that grows turns horizontal scrolling on at once.
  - Ant Design draws a selected row once instead of twice, and no longer redraws its rows while you type in the search box.
  - Chakra mounts a row's action tooltips and menu when they first open: a table with three inline actions on 100 rows keeps no hidden portals, where it kept 300.
  - A custom view layout no longer measures its items after every render.
  - Features written inline, `features={[selection()]}`, no longer draw every row and card again each time the host component renders: only the rows that changed do.
  - A table renders once, not twice, for its first update after it mounts.
  - A plugin written inline, `features={[myPlugin()]}`, keeps its export writers, editors, filter types, commands, menu items and panels when the host component renders again.
  - The marks of `useChangedCellFlash` appear and clear in an app built with the React Compiler.
  - An open row detail draws what your latest render says when nothing else about its row changed, as happens in an app built with the React Compiler. A `summaryRow` that reads your own state, such as a currency, does so too.
- 5cdc4b0: Headings, rows, selection and page buttons line up.
  
  - A selected row is tinted in its library's own colours, pinned cells included. The selection bar lines up with the toolbar and spaces its actions, and the checkbox column stays as narrow as its checkbox.
  - The current page is marked in the paging footer, and the page buttons sit at the end of the line, in every Vue and Angular kit. The `pager` part name is on the page buttons of every Angular kit.
  - A heading follows its column's `align` in NG-ZORRO and Spartan, and starts where its cells start in every kit, editable cells included.
  - A sortable heading reads like the plain headings beside it, in every Angular kit and in Nuxt UI, Quasar and Naive UI.
  - Cells are centred in their row in Radix, Nuxt UI, Vuestic UI and the Bootstrap kits, and a merged cell has a lighter fill.
  - A column-group toggle and a header's filter icon keep a small gap from the caption, in right-to-left tables too.
  - A tree says how many rows it holds without its header row, so a screen reader ends on "row 61 of 61".
  - Once every matching row is selected, the selection bar and the status bar count them all: "16 selected".
- 96476e1: Opening or closing the side panel leaves the table as it is, with its rows, scroll position and focus. In Vue, a feature of your own that publishes `SIDE_PANEL_MODEL` gets the table laid out beside its panel, as a table with `sidePanel()` does.
  
  - In a right-to-left table the arrow keys move between the side panel's tabs the way they point.
- d534915: - Double-clicking anywhere in an editable cell opens its editor, also below the value in a tall row. With `editActivation: "click"` one click anywhere in the cell does.
  - A paste or a fill commits what typing the same text would: `42` is a number in a number column, `TRUE` is `true`, and `New, Hot` is two choices. A select takes a choice by its value or by the label it shows, also a label that holds a comma, and a date or time editor takes only text that is one. Any other text leaves the cell as it is.
  - Find in table keeps every letter you type: the match is selected and scrolled into view while the cursor stays in the box, and Enter and the arrows walk to a match and take focus there.
  - An arrow key held with Alt, Ctrl or Cmd on a card, and any key held with Alt in a cell, stays the browser's: Alt+Left goes back.
  - Keys typed into a text field or a list inside the table, such as a filter in a header, stay in that field: the arrows, Home and End move its cursor, and Ctrl+C, V and Z work on its own text.
  - A `Date` stored as midnight UTC opens in the date editor on the day the table shows, west of Greenwich too.
  - Enter and Escape that belong to a Japanese, Chinese or Korean input method stay with it: in a cell or row editor, a saved view's name, a renamed column, an open filter panel, React's command palette and assistant, and in Angular's Columns and Views panels.
  - When a live change adds or removes rows above the focused cell, the focus and the selection stay on their rows, so Enter, a paste and a copy act on the row the reader chose. A sort that puts other rows between the selected ones clears the selection.
  - Undo puts back the value a column stores: with an `editValue` and a `parseValue`, or a number or multi-select editor, `onCellEdit` receives the number or the list, not its text.
  - An undo or a redo the host refuses is said to have failed and stays available, in all 20 languages. An undo reaches its row under the id the server gave it.
  - Opening a `<details>` in a cell, or using a switch, a combobox or editable text there, no longer runs `onRowClick` as well.
  - A paste or Ctrl+D over cells nobody can edit no longer calls `onPaste` or `onFill` with an empty list.
  - In a React table with groups or a tree, and in an Angular table with groups, a tree or pinned rows, the keyboard, paste, fill, copy, find, the selection's figures and an export of the selected range act on the row you see. Scrolling to a row in a long list follows the same rows.
  - When a live sort, a filter or a refetch takes the row of an open cell editor off the page, `onEditCancel` receives the text that was typed.
  - The arrow keys walk a menu, list or dialog opened over the table and leave the focused cell where it is.
  - A React table whose editable columns take only a paste or a fill is no longer told in development that its cells cannot be edited.
  - A click on a control in a column header, or in a panel opened from it, is that control's own and selects no column.
  - A click, a key or a drag in a dialog, a menu or a list opened from a header, a row, a card or a cell stays there: it sorts no column, opens no row, moves no column and leaves the focused cell where it is. A right-click in it opens the browser's own menu, so a filter's text field can paste.
  - In React, Escape in a cell's select editor closes its open list, and the next one cancels the edit.
  - Counted labels read right for one, two and many in every language: "1 Zelle kopiert" in German, "Show 1 more group" in English.

## 5.0.0

### Major Changes

- 9c97e3d: `@adapttable/core`'s main entry now carries only what an application uses, and importing all of it
  costs 21.8 KiB gzip instead of 48.7 KiB. CSV building and the export writers moved to
  `@adapttable/core/export`, `resolveLabels` to `@adapttable/core/locale`, `createTableEngine` to `@adapttable/core/engine`, `createIncrementalView` and the aggregation values (`aggregate`, `aggregationModel`, `resolveAggregatable` and the rest) to `@adapttable/core/grouping`, and binding machinery
  (grouping panel controller, row-action keys, approval helpers and the rest) to
  `@adapttable/core/binding`. Types stay on the main entry. `npx @adapttable/cli migrate-v5 src`
  rewrites the imports; [Upgrading from v4](https://adapttable.orwamahmoud.com/react/migrate-from-v4/)
  lists every move.
- c3ebaac: Grouping keys are a list, outermost first, everywhere a table states them: the source, the view state, the server query, `defaults.groupBy`, the engine and the AI table contract. The URL keeps `?groupBy=team,status`. `@adapttable/server` checks every key against its schema, and the agent's `view.setGroupBy` groups by several keys and undoes every level.

### Minor Changes

- c3ebaac: A table can leave its pager out with `pager={false}` and keep paging, and a page can draw the kit's own pager anywhere: every kit exports `PaginationFooter`, fed by `usePagination(link)` in React and Vue or `injectPagination(link)` in Angular.

### Patch Changes

- 6b3c64a: Spartan's stylesheet works without a Tailwind build, Angular tables no longer report a ResizeObserver loop, and Vue header filter triggers show an icon instead of label text. MUI sort headers are real buttons. `filterFields: true` shows the filter fields even with header filters on, and an editor written as `{ type: "number" }` resolves to the built-in editor. Exact peer pins on Angular Aria, ngx-bootstrap, Taiga UI and Quasar are now caret ranges.
- db6abf3: A negative number now reads minus first in right-to-left tables. Pinned columns that do not fit the scroll box stop sticking instead of covering each other, and stick again when the box grows; a Vue table with a pinned column scrolls inside its own box. React page buttons say "Go to page N", and ngx-bootstrap's filters card opens above or below its trigger without errors.

## 4.5.1

### Patch Changes

- cb94bea: Write dates as the day and time the reader sees. CSV export, print, PDF, find-in-table and the screen-reader cell text no longer move a local-midnight date to the previous day east of UTC or an evening to the next day west of it, and print, PDF and XLSX show times in local time instead of UTC. A date built at UTC midnight keeps exporting as that UTC day.

## 4.5.0

### Minor Changes

- 698b60d: React's and Angular's scroll-back follow one rule: `tableTopScrollDelta(top, offset, gap)` on `@adapttable/core/binding` returns how far to scroll so the table sits `gap` below the sticky chrome, or nothing when its top is in view. React's behaviour is unchanged.

### Patch Changes

- d3bb936: A table on its first page no longer scrolls the page back when it turns into cards. `scrollResetKeys` reads an infinite list as page one, so the switch from a paged desktop to cards that load more is not a view change; leaving a later page for cards still scrolls back, because the rows return to the start.

## 4.4.0

### Minor Changes

- 30dcbab: `@adapttable/core/incremental-flat` is a filtered and sorted snapshot for a patch log that never groups. `createFlatIncrementalView`, `configureFlatIncrementalView`, `applyFlatRowPatches` and `applyFlatRowPatchLog` build no groups or totals. A named `groupBy`, a summary row, or an aggregate spec is refused. An empty `groupBy` is no grouping, the same check `createIncrementalView` uses. The extra-filter bag is that snapshot's bag. `createIncrementalView` is unchanged.
- edcffb6: `filtersDeclared(widgets, specs)` is the named opt-in beside `filtersWith`: it builds the filter engine from the specs the caller passes and nothing else. `filters` and `filtersWith` keep the engines they already use. Core exports `filterEngineForDeclared`; every kit's `filters` entry exports `filtersDeclared`. A filter whose type is missing from the declared list warns once, matches every row, and draws no field or chip.
- bfe0c9a: Infinite scroll no longer shows a rows-per-page control and keeps `page` and `limit` out of the URL: each load adds the developer's `defaults.limit` rows, and a reload starts at the top. Paged tables keep their rows-per-page control and URL params.
- 1e669e0: A long infinite table windows on its own above a measured row count when it holds the full filtered set and is neither grouped nor a tree: Vue desktops from 1,000 rows. The count follows the layout the table paints; a cards view stays direct at any width, since no phone layout windows by default, and a host view that replaces the body stays direct. React stays direct unless the host composes `virtualize()`. Vue phones and Angular stay direct. A paged table, and a source that already owns its page, stay direct. `virtualize()` and `virtualize(false)` still decide. The browser's Find does not see rows that are not mounted; the table's own find searches the data.

### Patch Changes

- c9219ea: Reduce the JavaScript used to read and write group aggregation state in URLs.
- dfb01e1: Prepare move menus faster in large grouped and tree tables. Grouped move menus can handle hundreds of thousands of rows.
- 1fd13dd: Browser print includes every loaded row in windowed tables and card lists. Closing the print preview returns to the same position in the list.
- 2fba883: Reuse the localized column path resolver across table rendering and the row engine.
- 1cc5816: Reduce the JavaScript needed to download CSV from local and server-backed tables.
- c800fde: Filter command matches in one pass, reducing allocations as users search the command palette.

## 4.3.0

### Minor Changes

- ef7e656: Expose prepared body row entries and card position attributes through `@adapttable/core/binding`.

### Patch Changes

- 067648a: Windowed Vue and Angular tables report the full dataset size and visible row or card positions to assistive technology, including when all data is loaded.
- e01f8fd: Speed up nested sorting, checklist options, and localized selection statistics. Reduce row window allocations and the time spent preparing print and spreadsheet output.
- 27f0501: Server tables derive URL filter keys and facets with less startup code. The English preset keeps its label groups in the locale chunk, reducing startup code in split bundles.
- f5a6b28: Windowed React tables and card lists report the full dataset size and visible row positions to assistive technology, including when all data is loaded.
- 4ceb45f: Large React tables render desktop rows and mobile cards with less startup work and retained memory. Responsive layout changes reuse the prepared rows and keep the table's view state.

## 4.2.0

### Minor Changes

- c30bc2e: `views()` adds view modes to a table: the built-in `table` and `cards`, which shows the kit's cards at every width, and layouts of your own drawn in place of the body. A custom layout gets keyboard navigation, selection, an active row kept in the URL, and windowing for large data with `virtualize()`; the assistant sees the mode and the active row.
- c30bc2e: Draw a table's filter, sort and search controls anywhere on the page. A filter marked `external` leaves the built-in filter UI, and a table link binds your own controls to the table: `useFilter`, `useSort` and `useSearch` in React and Vue, `injectFilter`, `injectSort` and `injectSearch` in Angular. The URL, chips, saved views and the assistant follow the same values.
- 564ebe8: React's and Angular's toolbar sort select follow one rule: `toolbarSortOptions(sortByOptions, isMobile, derived)` on `@adapttable/core/binding` returns the host's `sortByOptions` on any layout, otherwise the options the sortable columns derive on the mobile card layout, and none on desktop. React's toolbar reads it; its behaviour is unchanged.

## 4.1.0

### Minor Changes

- ea5761c: React, Vue and Angular warn about a duplicate column key with the same development message, from one check: `warnDuplicateColumnKeys(columns)` on `@adapttable/core/binding`.
- 93bf6f1: Row reorder reports positions in your data while a search or filter hides rows. On a table given `data`, React and Angular now pass `onRowReorder(from, to, row)` the row's index in that array, as Vue does, so `applyRowReorder(rows, from, to)` moves the row that was dragged, and a pointer drop lands on the edge its drop line shows. The table engine gains `rowIndex(rowKey)`.

## 4.0.0

### Major Changes

- 35abf7a: Angular toolbar controls read the state their feature publishes. `injectDensityToolbar`, `injectFullscreenToolbar`, `injectExportToolbar`, `injectPrintToolbar` and `injectUndoRedoToolbar` return the control's state as a signal, and every toolbar entry receives `ToolbarEntrySlotProps` (labels and class map) in place of core's `ToolbarExtrasSlotProps`. Saved views and the Columns menu are toolbar entries (`SAVED_VIEWS_ENTRY`, `COLUMN_MENU_ENTRY` on the new `@adapttable/angular/toolbar` entry) that each kit adds beside its menu, so every kit's template draws one toolbar outlet fed `toolbarEntry`, and the table view no longer carries `toolbarExtras`, `savedViews`, `columnMenu` or `columnMenuProps`. Inside a slot component, `[adaptSlot]` draws in that component's table when `[adaptSlotTable]` is left out. `adapttable migrate-v4` reports the removed names.
- 1bf65dd: A React table runs its column layout, grouping, tree, selection, row actions, pins, expansion, editing and edit history as chrome stages, each after the stages whose values it reads, so the order follows from what each feature reads and writes rather than a fixed list. Find marks its matches from its own stage. `CHROME_EXTRA_SLOT_ORDER`, `HistoryLiveGate`, `EDIT_HISTORY_LIVE` and its props and draw types are removed; `EDIT_HISTORY_STAGE`, `ChromeStageKey` and `LiveStagePhase` name the new pieces, and `adapttable migrate-v4` reports the removed names.
- ee0f202: High-contrast rules load with the features that draw them. Every table adds the base rules (focus, validation, pinned edges) to the page's one stylesheet; cell navigation, find, the editing features, saved views, the side panel, the command palette and the grouping panel each add their own, so a plain table carries 1.2 kB of rules instead of 2.1 kB. A feature, or a host plugin, carries its rules in a `contrast` field.
  
  `FORCED_COLORS_CSS` is removed, and `@adapttable/react/adapter` no longer exports `ForcedColorsStyle` or `ensureForcedColorsStyles`: `FeatureProviders` mounts the rules. `mountForcedColorsStyles` in the Vue and Angular bindings takes a reader of the composed features.
- 536aa89: Live-update conflict handling loads when the first edit opens. A table that edits carries a small holder instead of the conflict store, about 0.5 KiB gzip less in every framework, and the store arrives before any conflict can. `createDeferredEditConflictStore` and `loadEditConflictStore` replace `createEditConflictStore` on `@adapttable/core/binding` and `@adapttable/core/editing`; the main-entry alias is gone.
- 04d741f: `mobileIdentityColumns` is gone from the table props, the `useDataTable` options and `visibleColumns`, whose signature is `visibleColumns(columns, layout)`: `hideOnMobile` decides what a card shows. `sameRows` is gone in favour of `sameItems`, `SHELL_LIVE_STAGE_ORDER` and `ShellLiveStageId` in favour of `liveStageKey` and `liveStagesOf`, and the `noticeReorderNested` label leaves `TableLabels` and every locale. `sortRows` and `sortRowsMulti` leave `@adapttable/core/binding`; the engine sorts through `compareValues` and its row model. Six labels no surface draws leave `TableLabels` and every locale: `pendingProposals`, `assistantReceipt`, `rowMoveOptions`, `moveToTopLevel`, `groupingAggregateColumn` and `groupingAggregationDefault`.
- cdbba81: A feature id resolves to one declaration everywhere: when two features share an id, the last one supplies the table's options, labels, registrations and slot fills, and the earlier one contributes nothing. `resolveFeatureIds` on `@adapttable/core/binding` applies the rule and warns in development.
- cb9f9db: `@adapttable/core`'s main entry serves the names a table uses. Binding and kit machinery comes from `@adapttable/core/binding`, and the editing, pivot, formula, grouping, stream and selection names from their own entries: `@adapttable/core/editing`, `/pivot`, `/formula`, `/grouping`, `/stream` and `/selection`. Importing every core export drops from 107.2 to 47.2 KiB gzip. The query codecs and engine constructors stay on the main entry. `@adapttable/react`'s kit machinery (the chrome, column, filter-chip and body-data hooks and their types) comes from `@adapttable/react/adapter`, which also exports `columnHeaderLabel` and `exportViewFromChrome`.
- da4baa0: The Excel and PDF writers load on the first export instead of with the table, and start loading in the background once the table is mounted, so an export still works after the connection drops. A Vue table with `exportPdf` loads 8.1 KiB gzip less up front and one with `exportXlsx` 2.4 KiB less; either now costs 0.2 KiB more than CSV export. A writer that cannot load is a failed export — no download, no `onAfterExport`, the button stays usable — and the next export loads it again. `deferredXlsxWriter`, `deferredPdfWriter` and `deferredExportWriter` give the same behaviour to a writer you configure yourself.
  
  `xlsxWriter` and `buildTableXlsx` are no longer on the main entry; import them from `@adapttable/core/xlsx`.
- bee0c9f: `@adapttable/core/binding` no longer re-exports a value that `@adapttable/core` already exports and that the binding entry's own signatures do not name. Import `visibleColumns`, `filterLabel`, `aggregate`, `declaredAggregates`, `computedAggregateKeys`, `autoSizeColumns`, `cellValue`, `conditionToExtra`, `sourceCapabilities`, `treeColumnKey`, `approvalArgumentPairs` and `approvalValueText` from `@adapttable/core`. `adapttable migrate-v4` moves those imports.
  
  `applyTableFeatures` is only on `@adapttable/react/features`. `useTableFeatures` is only on `@adapttable/react/adapter`. `adapttable migrate-v4` moves an import that still uses the other entry.
  
  A kit no longer publishes a `/features` barrel. Import each factory from its own subpath. A React kit's `/features` only forwarded `@adapttable/react/features`, so those imports move there. `adapttable migrate-v4` rewrites both.
  
  A table takes `data` or a `source` and infers no tier from its other props. A server table builds its source with `useServerData` (React, Vue) or `injectServerData` (Angular) and passes it as `source`; the table props `mode`, `onQueryChange`, `total`, `aggregates`, `responseKey`, `supports`, `facetKeys` and `facets`, and React's `DataModeProps`, are gone. `onViewChange` tells a table over `data` what the reader changed. `serverFilterKeys({ columns, filters })` gives a server source the filter keys its first request needs. A table over `data` no longer ships the server tier: the Unstyled table loads 1.8 KiB less up front and 5.9 KiB less in total in each framework. `adapttable migrate-v4` reports every table that passes the removed props.
  
  Filter placement, column rename, and cell cut, paste and fill are options of `filters()`, `headerFilters()`, `columnMenu()` and `cellNavigation()`. A table prop no longer sets them. `isCellFlashing` stays on the table: it marks cells the base already draws. Vue's `DataTable` no longer accepts `onCellCut`, `onCellPaste`, `onCellFill` or `onColumnRename`.
- 8af4736: A feature's `setup(host)` only registers; what outlives a render goes in its `mount(context)`, which returns what releases it. Every binding keeps a mounted feature by id: declaring it again with new options, inline included, keeps the resource and hands `context.feature()` the new declaration, and only removing the feature, changing its `dependencies` or unmounting the table releases it, exactly once. A render the framework discards acquires nothing, and a failed mount rolls back what its pass acquired. React publishes the table runtime and its feature ids in layout effects, so AI and event callbacks read the last committed table; `PublishTableRuntime` is the chrome's publisher. `createFeatureMounts` and `composeMounts` on `@adapttable/core/binding` are the shared lifecycle. A `setup` that returns a cleanup is refused, and `onDispose` is no longer on the feature host. Vue's and Angular's table agent follows its latest declaration's options. `adapttable migrate-v4` reports `onDispose` calls.
- bb9ee7a: A filters feature carries only the filter types its widgets draw. Each widget can name its rules (`textFilterSpecs()`, `rangeFilterSpecs()`, …) and `filterEngineForWidgets` builds an engine from them, so an Unstyled table with `filtersWith([textFilterWidget])` loads 1.7 KiB gzip less; custom `filterTypes` still layer on top. `evaluateFilterTree`, `conditionToExtra` and the React `FilterTreeChrome` / `FilterTreeBuilder` now take the table's `registry` instead of defaulting to every built-in type.
- d2beb5a: Find, the keyboard grid, export, fullscreen and the selection figures run their hooks from their own live stages. `FIND_LIVE`, `CELL_NAV_LIVE`, `EXPORT_LIVE`, `FULLSCREEN_LIVE`, `SELECTION_STATS_LIVE` and their draw types are removed, as are React's `*LiveSlotProps` exports; `adapttable migrate-v4` reports each removed name.
- fbc52e8: Feature notices and disabled-control reasons take their text from the resolved labels only, in every locale: `collectFeatureNotices`, `chromeFeatureNotices` and `resolveExportDisabledReason` take resolved labels, `capabilityReason(capability, labels)` reads the `"grouping"` or `"exportScope"` sentence from them, and React's `useExportHandler(handler, labels)` requires them. A plain Unstyled table measures 64.2 KiB gzip instead of 64.4. Every other built-in string a model or chrome falls back to is its label group's default, so English lives only in the label groups: `defaultPendingRows` is gone, React's assistant shortcuts menu reads "Shortcuts" like Vue and Angular, and its revoke button names the capability ("Ask about editing cells again").
- ad4c90a: The React editing feature publishes its bundle as `EDITING_STATE`, and the edit history stays on `EDIT_HISTORY_STATE`; the table chrome no longer carries `editing` or `editHistory`. `overlayChromeExtras(shell, base, channels)` and `TableRuntimePublisher.stage(chrome, actions, channels)` take what the features published (`RuntimeChannels`) apart from the chrome, so the runtime view carries editing and the filter definitions. `FeatureStateScope` accepts `undefined` to publish nothing. `adapttable migrate-v4` reports the removed names.
- 3ecb133: The React filters feature publishes its chips and badge count as `FILTER_CHIPS_STATE` (`FilterChipsState`), which the toolbar badge, the chips bar and the command palette read. The table chrome no longer carries `mergedChips`, `activeFilterCount`, `filterDefs` or `filterRegistry`, the toolbar props drop `activeFilterCount`, and a table without the filters feature publishes no chips. `useChromeScrollReset(ref, props)` takes the root and the props. `adapttable migrate-v4` reports the removed names.
- 5a791f2: React grouping publishes its grouped rows as `GROUPING_STATE` (`GroupingState`) and the tree its hierarchy as `TREE_STATE` (`TreeState`); the table chrome no longer carries `grouping`, `tree`, `groupingArmed` or `treeShaped`, and the finished shell's `tableProps` carries them to the body. `KitPagerView` takes `tableProps.grouping` in place of `chrome.grouping`. Core's `BodyChrome` requires its `grouping` and `tree` keys, and `finishShellBody` reads them from `tableProps`. The grouping panel publishes its strip state as `GROUPING_PANEL_VIEW_STATE`, which the finished shell's `tableProps.groupingPanel` carries to the strip, the column menu and the header drag; the chrome's `groupingPanel`, the shell's `groupingPanelProps` and `DataTableShellGroupingPanelProps` are removed, and a table without the panel carries none of its code. `adapttable migrate-v4` reports the removed fields.
- 6612d37: React row actions publish the trailing column and the row mutations as `ROW_ACTIONS_STATE` (`RowActionsState`), and row pinning publishes its pins as `ROW_PINNING_STATE`; the table chrome no longer carries `rowMutations`, `rowActions`, `hasRowActions` or `rowPinning`, and core's `OverlayChrome` treats `rowMutations` and `hasRowActions` as optional. The finished shell's `tableProps` carries them to the body, and the runtime view reads the pins. Row reorder's state is read from `ROW_REORDER`, now on `@adapttable/react/adapter`: the chrome no longer carries `hasRowReorder` or `rowReorder`, and the finished shell carries `hasRowReorder` and `tableProps.rowReorder`. `adapttable migrate-v4` reports the removed fields.
- 48cea86: React toolbar controls read the state their feature publishes. Undo/redo, export, print, density and fullscreen draw from `EDIT_HISTORY_STATE`, `EXPORT_STATE`, `FULLSCREEN_STATE` and the finished table props in `TABLE_PROPS_STATE` through `useFeatureState`, and the toolbar hands them only `ToolbarEntrySlotProps` (labels and class map). The toolbar props no longer carry the undo/redo, print, density, fullscreen and export fields, `finishShellLive` leaves the toolbar alone, and `adapttable migrate-v4` reports `ToolbarExtrasSlotProps`.
- 4effc96: An update keeps a row's id: `updateRow` whose changes give the row a new id is refused with an error naming `rekeyRow`. `rekeyRow(id, changes)` changes the id in place, a later patch in the batch finds the row by its new id, and an id another row already holds throws `RowIdConflictError` without touching the rows. `rowRekeys(log)` maps each row's id before a batch to its id after it, and a rekeyed row's update event carries `from`. `applyRowPatches(…, { rekeyUpdates: true })` reads stored or sent id-changing updates as rekeys; row patch streams apply their frames that way (`STREAMED_ROW_PATCHES`) and accept `rekey` frames. `@adapttable/angular` re-exports `rekeyRow` and `RowIdConflictError`. In React, Vue and Angular, a rekey moves the selection (a host-held selection is asked to move), the pinned rows, the open row details, the expanded tree nodes, the focused cell and an open editor's draft, dirty marks, validation and save errors and conflict question to the new id in the change that brought the patched data; new data that is not a patch of the old moves nothing. A row reorder checks the dragged and target rows by id in every binding and hands the host each row as it is at the drop. Every editing store takes `rekey(moves)`; `onRowRekeys`, `onRowRekeyMoves`, `rowRekeyMoves`, `rekeyTableRows`, `commitRowRekeys`, `rekeyedIds` and the id remappers on `@adapttable/core/binding` are what a binding carries a rekey with.
- 5b7bc3c: The runtime view a feature above the table reads is built the first time it is read and kept until the next render, so a table nobody reads never builds it, and reading a rendered row no longer builds it. `TableRuntimePublisher` stages each render with `stage(chrome, actions)` and serves `view()` and `visibleRows()`; React's `usePublishTableRuntime(reader)` takes a `TableRuntimeReader` of `rows()`, `labels()` and `view()`.
- 3b2a5bd: Each Vue feature with a toolbar control adds its own toolbar entry. Density, fullscreen, saved views, the column menu, undo/redo, find, the command palette, export and print read the state they publish and draw their kit control; the shell names none of them. `TOOLBAR_EXTRAS` takes `ToolbarEntryProps`, `toolbarEntry` and `FeatureSlotDrawer` build an entry, a kit's filters trigger and panel fill `FILTERS_PANEL`, and `UNDO_REDO_CONTROL` takes `UndoRedoControlProps` in place of `ToolbarExtrasSlotProps`. The shell's `toolbarExtrasProps` and `hasActionToolbar` are removed.
  
  A feature's `rank` places its fills in a slot several features fill, lower first, then feature id. Saved views and the column menu lead the toolbar, so every Vue kit draws Filters, Saved views, Columns, Density, Export, Find, Fullscreen, Print and Undo/Redo in that order. Core names `UndoRedoToolbarProps`, and `adapttable migrate-v4` reports the removed Vue names.

### Minor Changes

- 9c18ce9: Each draft and each cell's editing state stays distinct. Dirty marks, saves, validation and conflicts key every cell by an encoding no row id or column key can collide with, and a row's state is looked up by row, so confirming one cell no longer clears another's mark and a draft change after a `;` redraws its row. The dirty, save and batch states gain `rowSignature(rowId)`, which brings the row editing digest for 500 rows with 1,000 pending drafts from 10 ms to 0.1 ms.
- f6d17be: The shared locale-tag resolver has an entry of its own: `@adapttable/core/locale` exports `resolveLocaleTag` and `normalizeLocaleTag` and loads nothing else, so a package that only picks a language reaches it in a single small module.
- 69c475a: `parseStrictFilterTree`, on `@adapttable/core/query`, reads a stored filter tree the way a server must: it answers `undefined` unless every node is a well-formed group or condition, where `parseFilterTree` drops a malformed node and keeps the rest.
- 636d0ad: A family composes every member of an area in one call and goes into `features` as one entry: `editingFamily(save)` from each kit's `/editing` (cell editing, dirty marks, edit history and undo controls), `filteringFamily(defs)` from `/filtering` (the filter panel and header filters) and `columnLayoutFamily()` from `/column-layout` (columns menu, resizing and fitting). Each family has its own entry, so a member imported alone still loads alone. `standardFeatures` is built from the column-layout and filtering families. A Vue or Angular kit's `/features` entry gathers the families with the other factories.
- c807131: Excel exports from the table are deflated where the browser supports `CompressionStream`: a 15,000-row, 12-column workbook downloads at about 1 MB instead of 10 MB, for roughly 60 ms more build time in Chromium. A writer can offer `buildAsync`, which the table's export prefers; `build()` and `buildTableXlsx` stay synchronous and store the archive, as does a browser without raw deflate.

### Patch Changes

- 225b501: `@adapttable/core/binding` no longer loads the XLSX writer: `columnLetter` and `safeSheetName` come from a small module of their own. A native import of the entry reads 13 kB less.
- 7e27f45: A column whose value moves under the same key re-evaluates. Changing a column's `i18n` path, or giving it a `sortValue`, `formatValue`, `exportValue` or `accessor` that reads something else, now re-sorts and re-searches the rows at once. Columns and callbacks rebuilt unchanged on each render still keep the current view.
- 20c19a9: Date-only filters and relative date ranges end at the next local midnight. On a daylight-saving day, which lasts 23 or 25 hours, "on", "between", "after" and tokens such as `today` or `last:7` now cover exactly that calendar day: filtering on 2026-03-08 in New York no longer matches 00:30 the next morning, and filtering on 2026-11-01 matches 23:45 that night.
- 29dba96: An export that fetches every row stops at its row cap even when the last page is short: 100 then 50 rows against a cap of 120 now export 120 and call `onCapped`, instead of exporting all 150 without a word.
- bf57e9b: Each feature notice's default string loads with the feature that raises it: row pinning and row moves with the row strings, grouping, export and editing with theirs, and virtualization with its own `VIRTUALIZE_LABELS`. A table that composes none of them no longer carries the row-move notice.
- 7e9d071: The grouping panel's state and the aggregate keys a grouped model produced load with the grouping features instead of the base chrome, which trims about 0.1 KiB gzip from every table.
- 069735e: An infinite query-library table holds a page of any size: a response of hundreds of thousands of rows no longer throws `RangeError` when pages accumulate, and export's fetch-all accepts a page that large too.
- 08be47a: A row patch batch that gives a row a new id and then updates, renames again or removes it under the new id leaves the sorted, filtered and grouped views exactly as a rebuild would: no duplicate row and no ghost.
- 1ee8c87: Production source maps cover every module. The 16 modules whose development warnings are compiled out of the production build now map back to their source, so a stack trace from them points at the original file and line in both the ESM and CommonJS builds.
- a4464a0: A column read through its key splits the key once instead of on every cell, so default cell reads take about half the time. A tree read from a parent-id column indexes its rows once, so 8,040 rows with parents listed last build in 2 ms instead of 181 ms. A table with no cell spans gives every row one shared cell list instead of building one per row. A row patch made by the CommonJS build updates a view held by the ESM build incrementally, and the other way round, instead of re-filtering every row. Folding, unfolding or paging groups keeps the groups and their totals and reads no rows: collapsing one of 100 groups over 50,000 rows takes 1.9 ms instead of 8.4 ms, and a group header and its footer share one list of row ids. A table with no filters feature and no `filterFn` skips the filter pass instead of calling a predicate that keeps every row. A column with `i18n` resolves its locale once per sort and once per column for `cellValue`, not once per row: sorting 50,000 rows by such a column takes 44 ms instead of 56 for `ar` and instead of 70 for `ar-EG`. A nested filter tree is prepared once per pass, its definitions, predicates and values resolved before the rows are read and each group stopping at its first decisive branch: a five-condition tree over 50,000 rows evaluates in 4.7 ms instead of 73. Repeated `rowByKey` reads of the same rows use an index built on the second read: 200 lookups near the end of 50,000 rows take 4.9 ms instead of 86, with a single read unchanged. Pinned scrolling indexes the page rows once per row array: 16 window updates over 50,000 rows take 3.4 ms instead of 49. `pivot` reads each row's dimensions once and indexes the rows by row and column path: 20,000 rows with 400 groups pivot in 19 ms instead of 552, and with 10 groups in 21 ms instead of 45. A frontend table whose search is its only filter takes the searched rows from the search it already ran: a warm keystroke over 50,000 rows reads each row id once instead of twice, 6.9 ms instead of 11. New rows that arrive with a changed query or new filter semantics are evaluated once under the new view, not under the old view and again: a data and sort change over 50,000 rows calls the filter 50,000 times instead of 100,000. Extra rows find the cells a row span carries across them in one walk for the whole body: 202 extra rows over 3,000 rows by 20 columns take 2.7 ms instead of 97. An extra row that copies its host row's fill finds the host from one index per row array, not a scan of every row per extra.
- 43cf65e: `stableKey` reads a `Date` the way `JSON.stringify` does, so two different dates no longer give the same cache key, and it sorts property names by code unit, so the same properties always give the same key whatever order they arrive in.
- 633e23c: Find in table reads only the previous hits when a query gets more specific, instead of every loaded cell on each keystroke. The matches are the same.
- a96cfee: A kit locale whose labels fail to load no longer raises an unhandled promise rejection in React and Vue: the table keeps its current labels, logs the error with the locale, and loads the language on the next locale change or mount. In Angular the server-rendering task for the labels settles on a failure as it does on success.
- 3c0ae19: Find in table, cell navigation, export, fullscreen and selection stats each bring their own live stage, and the table runs only the stages its features composed. A plain table no longer bundles their wiring.
- eb084d0: When a table's source is replaced, the runtime view and the agent read the new source's rows and columns at once, on every scope, instead of reading page rows from the old one in React. The released reader keeps answering from its own last render, and an ordinary update keeps the same handle.
- b36d160: A React table clears its selection when only the advanced filter tree changes, so a row the new filter hides no longer stays selected; React and Angular reset on one shared key, which reads the filter tree without serializing its values. A React table with selection off reads no row ids for it; `useSelection` takes `enabled: false` for the same in a headless table.

## 3.16.0

### Minor Changes

- 6bee472: Filters can be composed with only the widgets a table draws. `filtersWith([textFilterWidget, rangeFilterWidget])` from any kit's filters entry is the `filters` feature with those fields alone, so the other widgets stay out of the bundle: a text-only filter form is 4.4 KiB lighter on MUI, 1.3–2.4 KiB on the Vue kits and 4.8 KiB on the Angular native kit (min+gzip). Each kit exports `textFilterWidget`, `booleanFilterWidget`, `selectFilterWidget`, `multiSelectFilterWidget`, `checklistFilterWidget` and `rangeFilterWidget`; a filter whose widget was not composed throws, naming the widget to add. `filters` keeps drawing every widget.

### Patch Changes

- 8c8eb0a: A row insert at a position that is not a whole number (`NaN`, a fraction, `±Infinity`) lands where `Array#splice` puts it, and a later patch in the same batch updates or removes the row it names. The insert event reports that whole-number index.

## 3.15.0

### Minor Changes

- 2582d80: A headless table that keeps its view state in memory no longer bundles the URL code. React and Vue gain `useLocalFrontendData` and `useLocalTableViewState`, Angular `injectLocalFrontendData` and `injectLocalTableViewState`, over core's `createLocalTableViewStore`. Search, sort, filters, grouping and paging behave as with `urlSync: false`; the table measures about 2.3 KiB smaller in React and Vue and 2.5 KiB smaller in Angular.

### Patch Changes

- 308e2f8: Built-in aggregates (`sum`, `avg`, `count`, `min`, `max`) fold each column's values as they are read instead of collecting them into lists first: a 100,000-row, five-column `aggregate()` pass needs about 15 MB of temporary memory instead of 70–85 MB, with identical results. Custom and registered aggregators still receive the column's present values as a list.
- fb0e3af: Doc comments name a link target only when the entry point that publishes the comment exports it; any other name is written as code. Editor hovers and the API reference show no broken links.
- e8d3443: Frontend search releases the text of rows a patch removes, so a long-lived table no longer keeps every removed row in memory, and it searches again when `getSearchText` changes on the same rows, keeping the page, total and facet rows in step with the new field.
- 55d0118: `applyRowPatches` and `applyRowPatchesWithLog` read each row's id at most twice per batch instead of once per patch. 200 updates at the end of 20,000 rows take about 2 ms instead of 44 ms; single-row patches cost the same as before.
- e1bad04: A store action or batch that throws inside another batch undoes only its own writes: the outer batch keeps what it staged, and a slice the failed action alone touched keeps its value and notifies no one.

## 3.14.0

### Minor Changes

- 0fca0b0: Every kit exposes the same structure and accessibility.
  
  - Tree tables are a `treegrid` with its `aria-rowcount`, and each row names its level, expanded state and position (`treeTableAria(entryCount)` returns the pair) in every kit.
  - Busy buttons keep their accessible name and report `aria-busy` (Chakra, MUI); a mixed checkbox reports the mixed state (Chakra); a rejected text value sets `aria-invalid` (Ant Design); a popover opening a menu says `aria-haspopup="menu"` (Mantine); Base UI's menu divider carries its part and data attributes.
  - A header's caption carries `data-adapttable-part="header-caption-control"` in every kit, styled through `classNames.headerCaptionControl` in React unstyled and the Vue kits; the virtualized spacer row and card carry `virtual-spacer` in every kit.
  - `watchOverlayDismiss` and `usePointerDismiss` take `OverlayDismissOptions`; an Escape an input method is composing with, or that an earlier handler took, no longer closes an overlay. The MUI, Mantine and Ant Design filters popovers ignore the press that opened them, close on touch, and hand focus back to the Filters button after Escape.
  - Ctrl/Cmd+F opens Ant Design's find bar only when `findInTable` is set; Spartan's fill handle is outside the tab order; Reka UI's and shadcn-vue's `contextMenu()` take `true` or `false`; ng-zorro's saved-views menu types its direction as `Direction`.
  - The columns menu has one accessible name in the React kits.
  - The loading placeholder exposes `loading` with `loading-table` or `loading-cards` in MUI, Chakra, Ant Design, Radix, Base UI and Mantine.
  - Closing a dialog or the filters drawer returns focus to the control that opened it in every Angular kit, including after the browser drops focus onto the page; `watchClickedOpener` on `@adapttable/core/binding` and `@adapttable/angular/adapter` records that control.
  - The Filters button carries `data-adapttable-part="filters-button"` and `data-active` while open in every kit.
  - Escape closes a native row actions menu and returns focus to its trigger in the React unstyled, Angular unstyled and Angular Aria kits, as it does in Vue.
  - Ant Design's dropdown panels and column menu draw as the platform's non-modal dialog element.
- cbda297: `collectConformanceTests` (`@adapttable/core/conformance`) runs a shared suite written with `describe`, `it`, `beforeEach` and `afterEach` in any test runner: it returns a flat list of named tests, each carrying its group's hooks, supports `it.each` and `describe.each`, and names an object case's tests by its keys (`$key`).
- 39057e0: `@adapttable/core/engine`, `/grouping`, `/editing` and `/selection` let an app import one domain without the whole root, and every root import keeps working. `createBasicTableEngine` builds the filter, sort, search and page session on its own.
  
  Grouping no longer throws on rows that carry the basic engine's view, and changing how a group total is formatted no longer recomputes it. A batch of row patches rebuilds its position indexes once instead of once per patch, so streaming updates on large tables do far less work with the same results.
  
  Decisions every binding makes the same way — source refresh, cell text, approval lines, virtualizer fields, column-select names, the built-in English labels — have one implementation in `@adapttable/core/binding`, which also exports `KitEnvironment` and `withKitEnvironment`. `renderedRowsOf` again accepts a tree entry that only carries its row.
  
  `sameItems` compares two lists item by item with `Object.is`, and `retainItems` keeps the previous list while its items are unchanged; both are exported from `@adapttable/core/binding`, with `isRecord` for a plain-record check. `sameRows` is deprecated in favour of `sameItems` and keeps working. `approvalProposalText` writes one proposed change as its review line, and `rowMoveMenuProps` builds a row's move menu and its confirmation, for every binding.
- 0fca0b0: Editing, filtering and layout behave the same in every framework.
  
  - Row editing and batch editing apply `validateRow` in React and Angular as in Vue: a refused row is not saved and its message shows. `rowEditorControl` and `batchEditorControl` are on `@adapttable/core`.
  - The "no results" view's "Clear all" clears the search as well as the filters (`clearSearchAndFilters` on `@adapttable/core/binding`, the React table chrome and the Angular table).
  - A pinned column stays put while the table scrolls sideways, past the expand, reorder, selection and actions columns at their rendered widths; in Vue those columns stick too, and an Angular table's minimum width holds them, so widening a column scrolls instead of squeezing. New: `readRailWidths` and `observeRailWidths` on `@adapttable/core/binding`, `railCellAttrs` and `TableRail` on `@adapttable/vue/adapter`.
  - A Vue row action that opens the row form (`editsRow`) renders only where row-mode editing gives it a form. Material's fill handle stays above a cell's content, and its saved-views panel fits a 320px screen with icon buttons. Vuetify's compact rows are 36px, with row actions on one line. Angular CDK cells take 6px of block padding when comfortable and 4px when compact.
  - In Vue, Ctrl or Cmd+Z on a control inside a cell undoes the last committed edit; an open editor keeps its own keys.
  - React's grouping panel shows a group total the app computes as the app set it.
  - ngx-bootstrap's edit activator fills its cell, so a double-click anywhere in a wrapped row opens the editor.
  - An editable cell taller than one line grows its edit button instead of spilling past it in Angular Material, Vuetify and shadcn-vue.
- 0fca0b0: Each entry point serves one audience, and the three bindings publish the same ones.
  
  - `@adapttable/core`'s main entry advertises the names a table reaches for. 651 names only the bindings use, or that no table, guide or example uses, are exported from `@adapttable/core/binding` (internal to AdaptTable packages) and stay on the main entry as deprecated aliases of the same value or type, so existing imports keep working. Undeprecated main-entry names: 1,494 → 845. The bindings take that machinery from `@adapttable/core/binding`.
  - React's main entry moves the 41 names only kits use to `@adapttable/react/adapter`, with deprecated aliases left on the main entry.
  - `@adapttable/react/pdf`, `/xlsx` and `@adapttable/angular/pdf`, `/xlsx` carry `exportPdf` / `exportXlsx` and core's PDF and XLSX helpers, as `@adapttable/vue` does; Angular's `exportPdf` and `exportXlsx` on `/features` are deprecated. Every Vue kit publishes the same entry points (`/export-csv`, `/export-pdf`, `/export-xlsx`, `/columns`, `/rows` where they were missing).
  - New on the bindings so hosts and kits do not reach into core: `applyRowPatches`, `updateRow`, `createMemoryAdapter` on `@adapttable/angular`; `createTableEngine` on `@adapttable/vue`; `treeRowAria` / `treeTableAria` on `@adapttable/react/adapter`. New on core: `filterTreeConditionChips`, `checklistSlice`, `nextChecklistViewport` (the three bindings' chips and checklists are built on them) and `EditableCellEditorCtrl`.
- 8bc96c5: Moving the cell focus or dragging a cell range repaints only the rows the focus, range, fill handle or find matches touch. With 30 rows on screen an arrow key takes 7–12 ms in Chakra, MUI and Mantine instead of 21–54 ms, and each cell a range drag crosses takes 11–22 ms instead of 27–55 ms.
  
  `gridRowFocusSignature` digests what the focus draws on one row.
- f20f914: Dragging over the grouping strip redraws only the strip. The table redraws when a column header's drag starts or ends, never while a drag hovers: on a table of 161 grouped rows each drag move takes under 10 ms instead of about 90 ms.
  
  `GroupingPanelController.getTableSnapshot()` returns the state the table draws from, and the panel interactions carry `live`, the drag and announcement the strip follows.
- b8b52f4: Dragging a row redraws only the rows it crosses, not the table. In Mantine, MUI, Chakra and Ant Design each row a drag passes now takes about 10 ms instead of 13–25 ms on the row-reordering demos.
  
  `RowReorderController.getTableSnapshot()` returns the state the table draws from, `RowReorderState.hover` follows the drop edge as a drag moves, and `withRowDropTarget` from `@adapttable/react/adapter` applies that edge to a row.
- 0fca0b0: Server, CLI and i18n read from core.
  
  - `@adapttable/core/query` carries everything a server needs to read a table link: the parameter names, `DEFAULT_LIMIT` and `MAX_LIMIT`, `FILTER_TYPE_OPS`, `parseDateOp`, `isListFilterOp`, `isValuelessFilterOp`, `parseGroupAggregateOverrides`, `splitListParam` and `safeDecode`.
  - `@adapttable/server`'s `parseTableQuery` takes its limits, parameter names, operators and filter types from there, so every state the table writes reads back as the same query. It reads group aggregation (`groupAgg`) into `groupAggregates`, refusing columns outside the schema, and never throws on a sort key whose escape is not valid UTF-8. `splitListParam` replaces `splitFilterValues`, kept as a deprecated alias.
  - A table that moves onto the server tier at runtime, or whose `onQueryChange` returns after a page change, asks the host for the page it is showing.
  - `init` writes the React, Angular and Vue starters from one scaffold core; the files, commands and steps it prints are unchanged.
  - Every locale is checked against core's per-feature label groups, so each language carries every string of every feature.
- 0fca0b0: A table ships only the code and strings it uses.
  
  - Strings: a plain table carries the base strings and each composed feature brings its own, so a plain kit table is 3–4 KiB gzip smaller in React, Vue and Angular. A host's `labels` still override any string, and `defaultLabels` still holds every string.
  - Server tier: its engine ships as its own file and loads the first time a table is on the server tier (`createLazyServerSource()` on `@adapttable/core/binding`). `mode="server"` and `onQueryChange` work as before: the first query goes out on mount while the engine loads beside it, and a query asking for aggregates follows the engine. A failed load reaches the app's error handler. Every plain table is about 2.4 KiB gzip smaller.
  - Production build: `@adapttable/core`'s default export condition compiles out every development warning; the `development` condition keeps them (Node needs `--conditions=development`). About 0.8 KiB gzip off every plain table.
  - A table without editing no longer carries the code that keeps an editor's focus across a responsive layout change (`notifyLayoutChange()` on `@adapttable/core/binding`), about 0.4 KiB gzip; `toggleGroupLeaves` no longer brings the grouping selection model into a table without grouping, about 0.1 KiB; `applyGroupLeafSelection` applies the same rule as `toggleIds`; bundlers drop the lookup tables of core modules a table does not use (the pivot entry 0.6 KiB smaller).
- 0fca0b0: One store owns each table's state.
  
  - A table's view state, selection, column layout, row and tree expansion, group collapse, row pinning, edit drafts, saves, validation, conflicts, undo history and cell focus are slices of one table store in React, Vue and Angular. One action publishes once, to exactly the readers of what it changed, so an edit and the focus move it causes reach their readers together.
  - A synced URL mirrors the store: a change rewrites exactly the URL params it set, and a URL change reads back into the store. A table's listeners hear a view change only when the view itself changes.
  - `@adapttable/core/binding` exports the store (`createTableStore`, `defineSlice`, `defineAction`), the selection slice (`SELECTED_IDS`, its actions, `rowSelectedReader`) and `controllableSlice`; `createTableViewStore`, `createControllableStore` and `createColumnLayoutController` take a table's store, and `TableStore.scope` gives a part of a store slices of its own.
  - Configuring a table's view state writes no store, rendering a table writes none of its stores, and a Vue table reads its options one by one, so a new options object with one value changed updates only what reads that value.
- 0fca0b0: Features are typed end to end.
  
  - `defineFeature` declares a feature with types: the table options it sets, the store slices and named actions it adds, the labels it needs and the URL params it owns. `featureState(features)` returns exactly the installed features' slices and actions.
  - The built-in feature factories in `@adapttable/core/binding` take typed parameters (edit handlers for the table's row type, row and bulk actions, extra and pinned rows, cell spans, filter definitions, edit history). `RowEditHandler`, `BatchEditHandler` and `EditHistoryInput` are exported from `@adapttable/core`, `/editing` and `/binding`.
  - Row callbacks are `RowCallback`s and slots that carry the row type are `RowSlotKey`s (`rowSlotKey`), so a column or state typed over your row type is assignable where a slot reads rows as `unknown`, and the row type is still inferred. The live slots are row slot keys with their fill types, exported from `@adapttable/core/binding` and `@adapttable/react/adapter`; grouping and resize props read structural events, so a framework's own events spread onto its elements as they are. New: `overlayFeatureOptions`.
  - Feature options and slot props reach the table without type casts in React, Vue and Angular. React's `filters` accepts filter definitions or a hand-built form; Angular's edit handlers are core's and its feature lists hold features typed for any row; Angular slot props read rows as `unknown`. Vue's `GROUP_ROW` is a row slot key (`GroupRowDraw`); `groupRowSlotKey()` is deprecated and returns it.
  - A kit's `standardFeatures({ filters })` takes its row type from a filter's `getValue` again, so `features={standardFeatures({ … })}` compiles on a typed table without a type argument. Vue's grouping panel compiles against the oldest supported Vue.

### Patch Changes

- 9897b46: Both table engines evaluate rows with one evaluator. A row patch evaluates only the rows it changed and places them with one merge, so a 1,000-row patch on a 100,000-row grouped table takes 28 ms instead of 6 s, and no patch costs more than building the table from nothing. Building a table is up to 2.8× faster. Every snapshot stays valid after a patch: `applyRowPatchesToView` returns a new one and leaves the one it started from as it was.
- aa07a99: A table engine shows every reader one committed state. A staged row identity, filter or callback stays private until the candidate commits, and the commit tells subscribers about every axis it changed, including rows a callback refresh filtered. A search, filter or patch that throws leaves the committed table, its search term and its revisions as they were. Switching a frontend source between the basic and full evaluators keeps the same engine, table id, selection and subscribers: the new evaluator is staged with the next update and published with its commit. On the basic evaluator a one-row patch evaluates only that row, and a page-only change reuses the derived rows. A frontend source whose update threw, or whose candidate was dropped before its commit, stages its data and view again on the next update instead of showing the previous dataset. A staged or discarded callback never runs on the committed table: a later patch filters, searches and sorts with the callbacks the committed table holds. Staged group totals and aggregates stay off the committed rows until the candidate commits, and a commit that changes them advances the view revision and notifies view subscribers.

## 3.13.1

### Patch Changes

- 7dee39f: Grouped rows show their `aggregateSpec` totals from the first render, matching the totals a row update produces. A custom `groupAggregates` still takes precedence.

## 3.13.0

### Minor Changes

- b4f2c66: An AND/OR filter-tree condition still waiting for its value no longer acts as a filter: it gets no chip, is not counted on the Filters badge, cannot widen an OR group to every row, and is not sent to a server. `isFilterTreeConditionSet` and `settledFilterTree`, from `@adapttable/core` and `@adapttable/core/query`, give a backend the same rule.
- e50c6c8: Pinned columns carry `data-pinned="start"` or `"end"` on their header and body cells in every React kit, so the pinned edge shows in Windows high-contrast mode. The desktop row wiring adds `bodyPinSide` for kits that render their own cells.

### Patch Changes

- 549ee08: A cell changed during batch editing now shows the dotted mark of an unsaved edit, drawn just outside its field, in every kit.
- 702a702: A column with `formatValue` and no `accessor` shows that text in its cells, the same text sorting, export and the AI read. A collapsed column group's `collapsedRender` summary now appears instead of an empty cell.
- 7ee7489: Filter-tree chips for select, multi-select, checklist and boolean fields name their operator ("Team Equal Design", "Tags Is any of …") instead of showing its code.
- 858ef5b: An XLSX export sizes each column without a stated width to its longest value or heading (8 to 40 characters), so names and notes no longer open clipped.

## 3.12.0

### Minor Changes

- e3e40e7: Add `editActivation: "click"` to open a cell's editor on the first click, the way a form field does; set it on the table or in `editing(handler, { editActivation: "click" })`. The default stays a double-click, and Enter and F2 open the editor either way. The rest of a double-click that opened an editor no longer acts inside it, so it never ticks a checkbox or toggles a list.

## 3.11.0

### Minor Changes

- 426d44f: Add `maxHeight` for bounded Vue table/card scrolling and a custom `card` body slot to all Vue kits, supplying prepared native field renderers and editors while retaining selection, expansion and row actions. Preserve active editor focus and text selection through responsive layout changes, and leave focus on explicit layout controls. Expose the neutral `preserveEditorFocusOnLayoutChange` binding helper. Connect React and Angular row-validation failures to the affected native editors.

### Patch Changes

- b33a9ee: Keep table state and editing history consistent across async work and framework lifecycles.
  
  - Restore AI query state before pagination during undo, include pagination side effects in single-action undo, and retire undo/resume state when chat is cleared.
  - Ignore obsolete lazy tree requests after disconnect and allow pending rows to reload on reconnect.
  - Serialize saved-view storage writes, wait for pending writes before reload, retain replacement metadata, and remove renamed views only after their replacement saves successfully.
  - Keep disabled or disconnected editing history inert. Capture undo values before host writes, but record inline and batch saves only after success, preserving redo when saves fail.
  - Keep React assistants alive through Strict Mode replay, preserve WebSocket connections across equivalent protocol arrays, and scroll virtual rows into view during keyboard navigation. Batch virtual row measurements safely during React commits.
  - Synchronize mounted range filters after persisted state changes in React, Angular and Vue, while retaining local previews across unrelated changes.
  - Report absolute virtualized column positions and total column counts to assistive technology in Angular.
  - Stabilize Angular virtual keyboard navigation by measuring rows after rendering, revealing unmounted destinations, and suppressing the page-level sentinel below bounded virtual tables.
  - Await asynchronous paste/fill saves, preserve history until they succeed, and announce rejected saves or invalid pasted values without unhandled promise failures. Add localized fill failure messages in every locale.
  - Compute selection statistics without argument-count overflow or intermediate value matrices, count only loaded cells, and bound copy/statistics work to the loaded selection. Keep clipboard and export value resolution aligned while reducing optional feature bundle size.
  - Retire obsolete validation and save results across clear/retry transitions, release completed request identities, clear stale errors after synchronous retries, and preserve the original save error if a host formatter throws.
  - Honor zero/sub-unit edit-history depth and snapshot redo descriptors before a host reuses its batch array.
  - Detect a fill series once per source lane instead of recomputing it for every destination cell, keeping large drag-fill gestures responsive.
  - Handle copy/cut/paste/fill/find shortcuts with Caps Lock and report rejected fill parsing without throwing or extending the selected range.
  - Compute pivot min/max without spreading large groups into function arguments, avoiding stack-limit failures on large datasets.
  - Replace obsolete field errors from row validation when the row is checked again, preserving independent cell-validator errors and clearing both sources on reset.
  - Share one Reka runtime across showcase kits so Nuxt UI shortcut menus can receive focus inside the mobile assistant sheet and Escape closes the menu alone.
  - Keep assistant receipts readable without compounded opacity, improve neutral status and secondary control contrast, and use Naive UI's text token for the composer placeholder. Verify all supported assistants in light and dark themes with browser contrast checks.
  - Ignore server export progress callbacks after the run succeeds, fails or is dismissed, keeping terminal outcomes stable.
  - Retire React's all-matching selection on query reset even without explicit selected IDs, and when across-page selection becomes unavailable.
  - Retire pending clipboard reads and cuts when the grid detaches, preventing delayed host writes after unmount or remount.
  - Reset Vue row selection when search, filters or grouping change, retain it across paging and sorting, and respect controlled host refusal. Include compound filters in React's selection reset key.
  - Improve warning status and approval button contrast with native kit colors, including light and dark approval/rejection states.
  - Announce copy value-conversion failures without throwing, writing an incomplete clipboard or clearing cut cells.

## 3.10.0

### Minor Changes

- c201ffb: Let conformance mounts expose an optional readiness promise for queued framework rendering, preserving synchronous drivers and every behavioral assertion. Exercise virtualization with a dataset larger than the viewport and overscan so small tables are not incorrectly rejected for rendering every row.

### Patch Changes

- d35c348: Align a single-column group caption with its leaf header and values, honor group alignment in Vue renderers, and let pivot configuration zones fill their container with responsive axis panels and a full-width measures panel. Keep explicit group alignment, spanning headers and native kit controls intact.
- d7ddec5: Keep row-save failures visible through native React and Angular row actions. Preserve drafts for retry or cancel, and include commit transitions in the row memo signature so pending and failed saves repaint without another edit.

## 3.9.1

### Patch Changes

- 9213f9a: Preserve explicitly cleared grouping when a grouping panel remounts or the UI kit changes, so its initial groups do not reappear.

## 3.9.0

### Minor Changes

- 0120bd4: Add optional `settleApply` delivery hooks and
  `AgentCapabilityContext.whenApplied()` for custom handlers. Binding-owned column
  visibility/order/pinning and explicit selection confirm the delivered model
  before reporting success; result revisions reflect real updates and no-ops.
  Synchronous bindings and void-compatible setters remain supported.
  
  Bindings can await pending state publication before call admission. Retired table
  identities/capability registries reject queued work, and cancellation/replay
  preserve callback ownership and custom revision numbering. Neutral engine view
  revisions include layout, pinning and selection; optional all-matching/cross-page
  selection scope does not grant additional access.
  
  Pending approvals can carry a stable frozen transaction token across snapshots,
  with a fresh token for each transaction, so presentations distinguish reused
  proposals. Hosts may continue to omit it.
- f3240c8: Expose a flat-menu keyboard controller for native presentations with disabled-item
  navigation, incremental typeahead and close requests that preserve native Tab.
  Context menus keep targets inside their owning table, including nested mobile
  cards, and exclude summary rows. Grouping controls keep focus within enabled,
  visible semantic controls and accept remove-target dragenter events.
  
  Disconnected or reentrant export runs cannot deliver retired results or cancel
  a newly started run. Feature cleanup releases each resource once even when a
  cleanup fails, and setup failures roll back completed/partial resources while
  preserving the original error. Source memoization preserves argument-count and
  identity semantics; incremental metadata avoids redundant engine publications.
- d32983f: Add `FindController.flush()` so captured views include queries waiting for the
  URL debounce. Pending writes stay with the adapter/namespace that accepted them;
  React synchronizes source changes after render.
  
  Find and grid announcements use supported primitive/Date accessor values before
  sort/backing fields, preserving explicit format/export projections and avoiding
  object stringification. Retire clipboard results when row/column context changes
  and deferred focus when another cell receives focus, while preserving newly
  issued requests.
- 1946b61: Allow `measureLabel` and `pivotPanelZones` to receive aggregation captions so hosts
  can localize pivot measure labels without changing field/aggregation keys or
  configuration. Default captions and authored labels remain unchanged. Vue pivot
  chips and remove controls use the same localized captions as their selector.
- 05b436c: Allow column resize handles to accept an abort signal so adapters can release
  active drags and retained controls with their owning scope. Expose the resize
  options type and existing cell-span resolver through the binding contracts.
- 88840eb: Add optional validation and asynchronous save state to row and batch editing.
  Drafts remain available while a host save is pending or rejected, and batches
  validate before submission. Ignore stale continuations after cancellation,
  reconfiguration or disposal. Synchronous saves retain their callback order.
- d32983f: Add session-bound row-reorder callbacks and authoritative host row indices so
  pending drag, menu and confirmation actions cannot target replacement rows.
  
  Column windowing accepts `columnScrollTarget` and pinned-side/control-width
  inputs, revealing columns within the usable space beside sticky columns.
- aebbd39: Add optional tree-shape readers to export contexts. React, Angular and Vue all
  and selected exports include loaded descendants across filtered roots/pages;
  page files follow visible expansion. File, hook and request data agree, while
  summary callbacks and page request metadata retain original source-shaped rows.
  
  Headless contexts without shape readers retain conservative membership filtering.
  Runtime tree inventories and server export routes keep their existing behavior.

### Patch Changes

- 19da962: Remove unused React development dependencies from the framework-neutral core
  and use DOM Testing Library for its test helpers. Runtime dependencies and
  public APIs remain unchanged.
- da5d11b: Restore collapsed column groups and explicitly empty layouts from saved state.
  Preserve the newest URL slice when host callbacks synchronously write, flush or
  dispose the binding. Earlier Saved Views loads cannot overwrite newer list edits;
  read-only views cannot be overwritten, and explicit reloads remain authoritative.

## 3.8.1

### Patch Changes

- 143d5bf: Build production JavaScript and both declaration formats in separate bounded
  phases. Keep test sources and globals in normal typechecking and coverage while
  excluding them from production declaration inputs. Preserve public signatures
  and embed declaration-map sources before cleaning temporary build files.
- 8d1e749: Correct native control labels, separator and list-item semantics, and keyboard scroll-region metadata. Preserve established Angular binding names and signal access while removing alias declarations. Share live bulk-action coordination, consolidate CSS rules, and simplify re-exports and controller code without changing subscription snapshots or filter memo invalidation.

## 3.8.0

### Minor Changes

- 42a4349: Add optional `filterKey` contracts so bindings and direct consumers can invalidate cached predicates when filter semantics change without restaging for callback identity alone. Add the optional `filterAll` localization label.
  
  Preserve every host row change and refresh search results when a binding coalesces successive row patches. Extend kit conformance scenarios to exercise editing callbacks, row reorder, grouping and virtualized cards.

## 3.7.0

### Minor Changes

- d6e065c: Core owns the rest of what a second binding would otherwise copy from React. `@adapttable/core/binding` gains the state shapes the binding hooks return (`SelectionState`, `GridFocusState`, `TreeExpansionState`, `RowPinningState`, the URL-state results, `UseTableDataResult` and others), the `DENSITY_STATE` and `ROW_REORDER` keys with their state types, and the column-default and same-rows helpers (`resolveColumnDefaults`, `resolveColumnHeaders`, `columnPathText`, `sameRows`). `@adapttable/core` gains the column menu's drag-and-drop rules and state (`createColumnDragController`, `startColumnDrag`, `acceptColumnDrag`, `dropColumn`, `columnReorderKeyDown`), and `@adapttable/core/formula` the formula URL-state result. `@adapttable/ai` owns `TABLE_AGENT_STATE`.
  
  `@adapttable/react`, `@adapttable/ai-react` and `@adapttable/angular` re-export or call these under their existing names; their public APIs and behaviour are unchanged.
- 643545d: The table's feature controllers are framework-neutral. `@adapttable/core` now holds the logic the React binding used to own, so a second binding can drive the same behavior:
  
  - Columns: the column layout controller (`createColumnLayoutController`, with the rename baselines a reset restores), the layout storage write policy (`writeStoredColumnLayout`), the column reorder model and the inline rename editor.
  - Filters: the operator-first range, text and boolean fields, the AND/OR filter-tree builder, the active-filter chips, the checklist filter and its window, and the per-column header filter cells.
  - Rows and grouping: the grouping panel and its runtime, group paging and collapse, lazy tree children, row actions and row reorder runtimes, cell navigation and context-menu copy.
  - Panels and bars: the find bar, shortcuts, the bulk action runner, the saved views panel, export progress, the status bar, the side panel, sticky toolbar and density, Escape-to-close and focus restore, row highlights and changed-cell flash, the all-matching selection scope, the pivot layout and panel, sparkline geometry and nested table defaults.
  
  The React hooks and Chrome run on them with their public API unchanged; names React exported before are now re-exported from core. Filter-tree chips now label a custom filter type's operators through its registry widget, the same words the builder shows, instead of the raw operator strings.
- ed815b3: `@adapttable/core/binding` now owns the whole slot contract, so a binding other than React can fill every position a kit fills today:
  
  - Every slot key the React binding declared (the status bar, find bar, batch-edit bar, command palette, context menu, side panel, bulk bar, filters form, editable cell, fill handle, toolbar extras, tree, row editing, row reorder, group headers, column select and every `*_LIVE` key), with the same ids and `single` flags.
  - The props every kit control receives, from the checklist, filter tree, header filters, grouping and pivot panels, saved views, side panel, command palette, context menu, row and batch editing, editable cell, row reorder, tree toggle, column select, fill handle, multi-select editor, find bar, status bar, export progress, agent approval and table assistant. Rendered content is a `TNode` type parameter and key, drag and style types are parameters too.
  - The agent feature-state keys (`AGENT_APPROVAL_STATE` and its relatives), `FILTER_ENGINE`, `GROUPING_PANEL_STATE`, `TableAssistantView`, `assistantIsBusy` and `assistantIsUsable`.
  - The table's glyphs as path data (`FILTERS_ICON`, `SEARCH_ICON`, `expandChevronIcon`, `GRIP_ICON`, `eyeIcon`, `PIN_ICON` and the assistant's avatars and glyphs), `OVERLAY_MOTION`, `MOUNT_STAGGER`, `FORCED_COLORS_CSS` with `ensureForcedColorsStyles`, and the display helpers (`groupRowParts`, `mergedCellStyle`, `cellHighlightKind`, `cellHighlightStyle`, `groupIndentStyle`, `pinnedEdgeCellStyle`, `logicalAlign`, `sortArrow`, `resolveMobileLabel` and the rest).
  
  `@adapttable/react` imports all of these from core and re-exports each under its current name and entry point; its API and rendering are unchanged.

### Patch Changes

- 96e5cc0: A kit now talks only to its binding. `@adapttable/react/adapter` re-exports the core names the kits use (`defaultLabels`, `resolveLabels`, the filter registry helpers and 46 more), and `@adapttable/react/pivot` re-exports everything `@adapttable/core/pivot` exports, so no kit imports `@adapttable/core`. Each kit's `/pivot` entry forwards `@adapttable/react/pivot`, and so also offers `pivotTableModel` and `usePivotUrlState`. Nothing is removed or renamed, and bundle sizes are unchanged.
  
  Core's deprecated main-entry copies of the adapter helpers now name their replacement in `@adapttable/core/binding`.

## 3.6.0

### Minor Changes

- 6bec4e8: Framework-neutral controllers for the server and query-library tiers, the table data controller, the editing pipeline, table assembly and the assistant panel's view model (`createServerSource`, `createQuerySource`, `createTableData`, `createEditHistory`, `applyTableFeatures` and the rest). `@adapttable/angular` is built on them.
- 6bec4e8: Both server tiers restart the cursor trail on the same inputs, sort levels, grouping and the filter tree included (`cursorTrailKey`).

## 3.5.0

### Minor Changes

- e5615bd: The frontend tier is framework-neutral: `createFrontendSource` in `@adapttable/core` holds the rules an in-memory table runs on — the per-row search text cache and its invalidation on row patches, restaging the engine only when a value-level input moved, the facet rows (searched, before filters), one page slice per engine revision, and whether an infinite list has more. `resolvePaginationMode`, `defaultSearchText` and `defaultFrontendRowId` move to core with it. `useFrontendData` runs on the source with its API unchanged, and now reads the right page when a render stages more than one change before React commits it.

## 3.4.0

### Minor Changes

- 7ee30f8: The conformance suite covers what a reader hears and does, not only the markup: the status region's announcements after a sort or a page, the dataset size on a partial page, the host's labels in controls and announcements, and keyboard cell navigation — the grid role, the roving tab stop, arrow keys and the focus announcer. A scenario takes `pageSize`, `navigable` and `labels` (`ConformanceLabels`), and the harness's `fireEvent` carries `keyDown`.
- 343239c: New entry: `@adapttable/core/conformance` — the conformance suite every built-in adapter passes. It exports `tableConformanceTests`, the driver and harness types it runs with, and the scenario data, so an adapter or binding built outside the repository runs the same assertions. The entry imports no test runner and no framework.

## 3.3.0

### Minor Changes

- 36d14b9: Core exports the Chrome model: the pure derivation from table state to layout, rows, `data-adapttable-part` names and prop getters, generic over the binding's render node. React's shell and chrome render from it.
- 36d14b9: Core exports the table's interaction controllers: cell editing (drafts, validation, save state, undo and redo), grid focus and cell navigation (ranges, fill, clipboard, paste and announcements against a container element), the row reorder engine (keyboard grab, drag and drop, grouped and tree moves), and the models behind find in table, the context menu, the command palette, the export handler, saved views, the header-filter overlay and the status announcements. React's hooks subscribe to them with their API and behaviour unchanged.
- 36d14b9: Core exports the table's state layer for any framework binding: `TableOptions` and the runtime contracts, the history and memory URL adapters, a view-state store for everything the table writes to the URL, the data-tier controller (tier resolution, `onQueryChange`, aborts, `refetch`, cursor and infinite paging), and controllable selection, expansion, pinning and column-layout stores. `@adapttable/react` runs on them with its API and behaviour unchanged.
- 36d14b9: `tableConformanceTests` is a framework-agnostic conformance suite: it runs against any binding's rendered table through a `mount(scenario)` driver and DOM Testing Library, asserting roles, accessible names, part names, row identity, sorting, RTL, the phone layout, the empty state and row selection.

## 3.2.2

### Patch Changes

- cbe937e: The docs and live demo now live at [adapttable.orwamahmoud.com](https://adapttable.orwamahmoud.com/), with React docs under `/react/`. Package homepages and README links point there; the previous addresses redirect.

## 3.2.1

### Patch Changes

- 32677fd: The table engine applies every configuration change: clearing a sort, a sort chain or a grouping takes effect, an array `groupBy` keeps all of its levels, and changing an aggregate operation, a named group order, `derivedKey` or `groupAggregateOps` re-derives the groups and totals. A discarded candidate leaves the committed table ready for the next change.
- 068ba7e: The engine reads a column's `i18n` path for a locale tag written in any case or with `_` (`ar_EG`, `AR-eg`), exactly as the columns do, so cells, sorting, grouping and exports agree on the localized field.
- 6911b24: A formula's answer is always a finite number or an error: a field that is `NaN`, `Infinity` or an invalid date reads as `#VALUE!` instead of `0`, and a result too large to be a number — an overflowing product, sum, average or `ROUND` — is `#VALUE!` instead of `Infinity` or `NaN`.
- 46a9ec3: Grouping gives two different nested paths two different ids even when their values contain the id's separators, so each collapses and pages on its own; ids of ordinary values are unchanged. An invalid date groups into one "Invalid Date" bucket instead of throwing, and a BigInt is labelled by its digits and bucketed apart from the equal number.
- 7565dc4: Sorting a column that mixes types has one consistent order: values of different types order booleans, then numbers, then strings, and values of one type compare as before.
- 79c9956: The default search no longer throws on a row that contains itself or holds a BigInt inside a nested value: a circular reference is left out of the search text and a BigInt is written as its digits.
- 57d1217: The XLSX export writes only characters XML allows: U+FFFE, U+FFFF and lone surrogates are dropped from cells and the sheet name, and a long sheet name is cut without splitting an emoji, so the workbook always opens.

## 3.2.0

### Minor Changes

- 3cf4297: `mobileIdentityColumns` is deprecated and removed in v4: it never changed which fields a card shows, and `hideOnMobile` decides that. The prop and the `useDataTable` option are still accepted and ignored, and the third argument of `visibleColumns` is deprecated with them.

### Patch Changes

- 037c2a5: Row grouping follows the column's locale path: with `locale="ar"`, a column declaring `i18n: { ar: "teamAr" }` groups by `teamAr` and heads each group in Arabic, matching its cells and sort. A column's own `groupValue` and `sortValue` still decide the bucket first.

## 3.1.0

### Minor Changes

- 96110a1: `tableAgent` offers every row and bulk action the host composed as a governed agent capability — `rowAction.<key>` on one row, `bulkAction.<key>` on the current selection. The table's write policy and approval apply, an action's `ai.approval` overrides them, an action with a `confirm` block asks a person, and `ai: false` keeps an action away from the agent. `tableActionCapabilities` builds the same definitions for `createAgentSession`.
- c587812: The 62 adapter-machinery helpers still exported from `@adapttable/core` (column-group, extra-row, pinned-row, row-span and row-style math, the column-menu actions), and `xlsxWriter` / `buildTableXlsx` on the main entry, are deprecated there. They keep working; import them from `@adapttable/react/adapter` and `@adapttable/core/xlsx`.
- 832d63d: A backend-mode voice clip can be the assistant's turn: `useSpeechInput({ onClip: assistant.sendClip })` sends it through the HTTP transport on the turn's first round, and the backend's `transcript` becomes the reader's message, with a localized "Voice message" placeholder until it arrives. `createAgentHttpClient().send` takes `audio` and `onTranscript`, and `AssistantTransport.send` receives `audio`.
- d6e7d65: `commandPalette({ button: true })` adds a toolbar control that opens the palette, and `commandPalette({ open, onOpenChange })` lets a host open it from its own control. The context menu offers Pin to top, Pin to bottom and Unpin on rows when `rowPinning()` is composed, and Cut on cells when `cellNavigation()` and `onCellCut` are both wired. Unstyled and shadcn style the new control through `classNames.commandPaletteButton`.
- ea48c20: `parseTableQuery` checks at the level the schema asks for: `columns: "any"` parses and shapes every filter into `shapedFilters`; `filters` — a `{ key: type }` shorthand or the table's own `FilterDef[]` — types each one into `typedFilters`, checks its operator, numbers, dates and static options, and refuses undeclared filters and bad tree conditions. `groupByKeys` reports nested grouping, `pickFilters` scopes filters per user or role, and `splitFilterValues` reads a multi-value filter. A column-list schema returns exactly what it did before. `@adapttable/core/query` exports the filter model a server needs.

### Patch Changes

- 9c0d3ef: The context menu's Copy copies the right-clicked cell when `cellNavigation()` is not composed, and the menu opens on pinned rows too. The Ant Design context menu opens at the pointer.
- d90cdd1: `groupFilter` receives a typed `GroupNode` — its `value`, `label`, `level`, `groupBy` and `leafRows` — and an `AggregateSpec` accepts a name registered with `registerAggregator` without a cast.
- e245987: Client-side sorting reads a column's `i18n` path for the active `locale`, the same path its cells and filters read. A column with its own `sortValue` sorts as before.
- d91b4f1: The command palette's Export entry names the configured writer's format — "Export XLSX", "Export PDF" — as the toolbar button does.
- 091be10: Reference comments name the current entry points (`@adapttable/react/stream`, `@adapttable/react/features`), the `exportCsv({ writer })` feature form, the writer-derived default filename, the headless table's `table` role and the HTTP client's `full` default context profile.

## 3.0.0

### Major Changes

- 65fcbed: Raise the supported Node.js minimum from 18.18.0 to 22.12.0.
  Consumers using an earlier Node release must upgrade their development,
  build and server environments.
  
  Browser React integrations continue to support React 18 and 19. Package
  versions are independent; consumers do not need to match version numbers
  across AdaptTable packages.
- cd45219: Move from v2's React-based core to a framework-neutral engine with an optional
  React binding and independently imported table features.
  
  ### Package imports
  
  React hooks and React column types move from `@adapttable/core` to
  `@adapttable/react`. React feature factories and adapter-building helpers move
  to `@adapttable/react/features` and `@adapttable/react/adapter`.
  `@adapttable/core/adapter` is no longer an import path. Neutral models, data
  operations and value-oriented helpers remain in core; use the React versions
  of render callbacks, column builders, slots and mobile-card types when
  returning React elements.
  
  ### Feature composition
  
  Replace DataTable enabling props and their companion callbacks with feature
  factories imported from the kit's feature subpaths and passed in `features`.
  Optional features own their providers and native controls, including
  virtualization, so a plain table does not import those implementations.
  
  For a convenient starting point, import `standardFeatures` from
  `@adapttable/<kit>/preset`. It includes column controls, density, CSV export,
  find, fitting, fullscreen, header filters, multi-sort, resizing and status.
  Configured filters, grouping, bulk actions and saved views join when
  requested. Import individual features when you do not need the preset.
  
  ### Other v2 migrations
  
  - Replace deprecated main-entry adapter aliases with their React builder
    replacements from `@adapttable/react/adapter`.
  - Replace `useChromeBodyData` with the explicit plain or virtual hook on the
    React binding.
  - Register custom filter types through a feature host or the kit's
    `filterTypes()` feature instead of `FilterTypeRegistry.register` / `extend`.
  - Replace MUI's `size` prop with `density`.
  
  Run `npx @adapttable/cli migrate-v3` for supported import rewrites and a report
  of behavior-dependent migrations that need a developer's decision. Follow the
  [v2 migration guide](https://github.com/orwa-mahmoud/adapttable/blob/main/docs/migrate-from-v2.md)
  for the complete package split and enabling-prop replacements.

### Minor Changes

- 278a6d5: Add optional native table assistants through `TableAssistant` and
  `tableAssistant()` on `@adapttable/<kit>/assistant`. Importing a table
  without this feature does not include the widget; custom interfaces can use
  the headless controller and approval contracts instead.
  
  ### Conversation experience
  
  The panel supports floating, panel and sheet presentations, container
  boundaries and native mobile overlays. Messages lead the conversation;
  action details open on request beneath a reply. Receipts name the columns,
  values and operations involved, distinguish proposals from completed
  changes, and offer eligible view Undo controls. `receipts={false}` hides
  the action UI without removing the underlying receipts from conversation
  state.
  
  While a long capability works, the conversation counts what it has done rather
  than spinning. A released connection reads as work that may still be running,
  with a control that rejoins it, and a turn the reader stopped reads as stopped.
  
  Suggested prompts open from the composer menu and reflect the table's
  available capabilities. Structured questions appear in the conversation with
  choices and optional free-text answers. Streaming text, Stop, dictation and
  a language chooser use the same conversation interface.
  
  Hosts can customize the greeting and `avatars`; a name can supply initials
  instead of a custom React element. Remembered approval allowances have
  readable names and a revoke control.
  
  ### Approval and accessibility
  
  Approvals use one active presentation: in the widget, above the table or in
  a native modal. Reviews pair before/after values, summarize bulk changes and
  show an initial preview with expansion. Independently executable changes
  support individual and remaining-item decisions; a single change receives a
  single decision. `approvalReview` exposes the shared review model.
  
  Every kit supplies its own controls over shared structure, keyboard behavior
  and part hooks. The composer supports Enter, Shift+Enter and IME input.
  Opening and closing manage focus, nested controls can handle Escape, overlays
  respect viewport boundaries and RTL direction, and motion respects reduced
  motion preferences. Labels are available in all 17 locales.
- cd45219: Expand data processing, table organization and accessible interaction.
  
  - Add spreadsheet-compatible `POWER` and `SQRT`, including numeric coercion
    and formula error handling.
  - Support row reordering within groups and tree parents, cross-group and
    reparent moves, cycle prevention, and host-owned move policies and
    confirmation.
  - Add independent pinned summary rows above or below grouped, tree and
    virtualized data.
  - Add column renaming with stable keys and propagation to filters, exports,
    accessibility, mobile cards, URL state and Saved Views.
  - Preserve find queries in URL state and recover from malformed, unsupported
    or oversized versioned state. Existing supported shared links remain
    readable.
  - Window expanded group and tree entries when virtualization is enabled,
    including on paginated tables.
  - Expose stable row/column lookup through the React grid-focus contract.
    Context-menu Copy targets the clicked cell outside a selection, preserves
    a selection when opened inside it, and is unavailable without a cell target.
  
  Server-built all-row exports report progress, support cancellation and retry,
  and accept host-provided download URLs. Completed progress can be dismissed.
  Configure a retrieval route to enable all-row export; declaring the capability
  alone does not fetch data or silently substitute the current page.
  
  Improve high-contrast/forced-colors rendering, Ant Design header/cell grid
  association, header-filter focus and persistence, row-move cancellation,
  row-action event isolation, and Escape handling in nested controls.
  
  The neutral engine does not publish a view revision when `setSearch`,
  `setPage` or `setLimit` receives its current value. Subscribers are notified
  when state changes, rather than for redundant setter calls.
- 4d05d7b: Improve row editing, keyboard access and incoming-data conflict handling.
  
  Mark a row action `editsRow` to open the row's editing form from that action.
  It replaces the built-in Edit row trigger, needs no `onClick`, and appears
  only where row editing is available. `resolveRowEditTrigger` is available
  from `@adapttable/react/adapter` for custom adapters.
  
  Row-edit controls use each kit's pencil, check and cancel glyphs with
  localized accessible names and hover titles. `rowEditIcons` overrides
  individual glyphs; `false` uses the text label. Composing `editing()` with
  `rowEditing()` does not duplicate the controls. Enter and F2 open the focused
  editable cell.
  
  Incoming changes are compared with the row a form opened against. Affected
  fields show Keep mine / Take theirs, and a newer incoming update replaces the
  value awaiting a decision. Unresolved conflicts block saves through keyboard,
  row, batch and custom-editor routes while leaving Cancel available.
  `editConflictPolicy` and `onEditConflict` also apply to row forms.
  
  Custom editors receive `CustomCellEditorConflict` with the incoming value
  and decision controls. `isRowContested` exposes the row's pending-conflict
  state, and `EditConflict.previous` carries the row the editor opened against.
- 4d05d7b: Add a native grouping panel with draggable, removable and reorderable chips,
  mobile controls, multiple active aggregations, and URL/Saved Views support.
  
  ### Column-owned configuration
  
  - `groupable: false` excludes a column from grouping controls.
  - `groupValue` lets a column group rows by a category, date bucket or range
    rather than its sort value.
  - `aggregatable` declares whether a column can be aggregated, its available
    built-in or custom operations, and an optional default.
  - Developer defaults drive the initial panel, calculations and server
    requests. Readers can add columns, change operations, remove an aggregation
    or restore the declared defaults. Suppression and operation choices are
    validated at execution, and custom operation IDs survive state round-trips.
  - Date minimum and maximum compare ISO values. Grouped columns remain
    eligible for aggregation.
  - A custom operation takes a `description`. Anything reading the table rather
    than looking at it is told what the operation does in the author's words;
    a built-in needs none.
  
  Changes to aggregation choices invalidate cached group calculations through
  `IncrementalViewConfig.derivedKey`. Stored multi-column grouping is read as
  individual keys. Drag targets keep stable widths, and the remove target has
  its own row rather than shifting the chips during a drag.
  
  ### Aggregate presentation and server responses
  
  `formatAggregate(value, context)` formats group-header, group-footer and
  mobile-card aggregates without changing their stored or exported values.
  `AggregateFormatContext` supplies the column key and, when known, the
  operation that produced the value, so a money column can display sums as
  currency and counts as counts. `groupRowLayout`, `groupAggregateEntries` and
  `groupAggregateNode` share this presentation path.
  
  The existing `aggregate({ format })` option still formats at calculation
  time, including for summary rows. If both formatters are configured, the
  column receives the mapper's output; use raw group values with column
  formatting, or explicitly handle already-formatted values.
  
  Server-mode `DataTable` accepts host-declared `aggregates`. `useQuerySource`
  and `useServerData` publish response-associated operations through
  `TableSource.groupAggregations`; reader choices layer over host defaults.
  The query binding associates responses with request keys and
  `dataUpdatedAt`. Controlled sources return `responseKey` using the key
  supplied by `onQueryChange` in `info.key`. Unmatched responses and unknown
  custom operations remain unknown rather than inheriting another response's
  operation. `queryAggregateOps` supports custom source implementations.

### Patch Changes

- 28b3c3d: Pass hide and column order to the assistant the same way pin already is, and advertise the Started date filter on the AI demo.

## 2.9.0

### Minor Changes

- f8ba086: Say what changed when the rows change. Sorting, filtering, paging and changing the page size rewrote
  the table body with nothing a screen reader could perceive, so activating "Sort ascending" produced no
  feedback at all. The table now announces politely: the new order when a sort settles ("Sorted by Name,
  ascending", "Sorting cleared"), and otherwise the new count in the same words the footer shows
  ("Page 2 of 4. Showing 26–50 of 87"). A filter being typed announces once when the results arrive
  rather than once per keystroke, and a filter that matches nothing is announced by the empty state.
  
  Adapters render the announcement through the new `TableStatusAnnouncer`, and
  `useTableStatusAnnouncement` computes the message for custom markup. Two new label keys, `sortedBy`
  and `sortingCleared`, are translated in all 17 locales.
- f8ba086: Share the rule that keeps an editor's own keys out of the table's key handler, as `stopEditKeys` on
  `@adapttable/core/adapter`. Enter, Escape and Tab mean something to both an open editor and the grid
  around it, and custom adapters need the same rule. Behaviour is unchanged in the seven adapters that
  now share it.
- f8ba086: Move the rule that decides whether a column header's funnel is lit into core, as
  `hasActiveHeaderFilter`, so custom markup can light its own headers the way the adapters do.
  Behaviour is unchanged in the seven adapters that now share it.
- f8ba086: Every focused subpath now exports the types its own signatures hand back.
  `@adapttable/core/pivot` returned a `ColumnDef` whose `header`, `footer`,
  `filter` and `editor` types could not be named from `/pivot`; `/xlsx` and
  `/pdf` returned an `ExportWriter` the same way. Reaching for
  `@adapttable/core` to name part of what a subpath already gave you is the
  detour this removes — 413 routes across the nine entries, of which 380 are
  types core already supported and 33 were previously unreachable from anywhere.
  
  `useOverlayTransition`, `OverlayTransition`, `OVERLAY_MOTION`,
  `stopEditKeys` and `hasActiveHeaderFilter` are supported on
  `@adapttable/core/adapter`, which the versioning policy already described as
  having no private channel behind it. `editableCellController` is exported from
  the main entry beside the type of the same name.
- f8ba086: State the real dataset size on a windowed mobile card list. The cards are a real `<ul>`, so a
  virtualized or paged list now carries `aria-setsize` on each card with its absolute
  `aria-posinset` — the list-shaped counterpart to the table's `aria-rowcount`. A list that holds
  every card says nothing extra, because assistive technology can simply count.
- f8ba086: State the real width of a windowed column axis, with cell navigation off. A table using
  `virtualizeColumns` renders a slice of its columns, so a screen reader that counts the cells in the
  DOM reports column 17 of 40 as "3 of 9". The table now carries `aria-colcount`, and every body and
  header cell an absolute `aria-colindex`, the same way a windowed row axis already carries
  `aria-rowcount` with an absolute `aria-rowindex`. `role="grid"` and the grid keyboard contract remain
  tied to `cellNavigation`.
  
  Column selection from a header now names the right column when the axis is windowed. A header was
  given its position within the rendered slice, while selection, the header checkbox and `toggleColumn`
  all address columns in the full visible list — so with `virtualizeColumns` and `cellNavigation`
  together, acting on a header reached the column that many places from the left of the dataset rather
  than the one clicked.
  
  `useGridFocus` takes `columnsWindowed` for the same purpose in custom markup.

### Patch Changes

- f8ba086: Let the table repeat an announcement. The status region kept its last message
  through a silent settle, so filtering to nothing and back — 87 rows, 0 rows, 87
  rows — left the identical string in the DOM and `aria-live` had no change to
  fire on: the reader heard the count once and never again. Silence now clears the
  region.
  
  It also announces when only the rendered count moves and the source reports no
  limit, which is the case that decides the bounds there.
- f8ba086: The filter drawer now slides in and out in every kit.
  
  `@adapttable/unstyled` — and so `@adapttable/shadcn` — mounted and unmounted the
  panel on the same tick it opened, so it appeared and vanished with no motion.
  It now travels in from the inline-end edge with the backdrop fading alongside,
  and leaves the same way. While it leaves it is inert and out of the
  accessibility tree, and focus returns to the trigger immediately rather than
  when the animation ends.
  
  `@adapttable/base-ui` had no transition on its drawer at all, which also meant
  the swipe-to-dismiss gesture it already enabled moved nothing on screen. The
  panel now follows the swipe and the backdrop fades with its progress.
  
  `@adapttable/radix` ran its panel and Radix's own scrim on different durations
  and curves, so they finished at different moments, and the panel lost its
  opacity a moment before it started sliding. Both now run on one pair of tokens,
  and reduced motion falls through to Radix's unanimated dialog.
  
  Mantine, MUI, Chakra and Ant Design keep their own kit's drawer motion.
- f8ba086: Describe the table the same way in every adapter, at all four levels a screen reader walks — the
  table, a row, a cell, a header cell:
  
  - Cells inside a `role="grid"` table now map to `gridcell`. Three kits set `role="cell"` explicitly,
    which overrode that and told assistive technology the grid was an ordinary table.
  - All eight kits now set `scope="col"` on header cells. Four did, so which cells a screen reader
    associated with their column header depended on the kit.
  - Ant Design's rows now state `role="row"` explicitly, as the other seven already did. A `<tr>` is a
    row either way; this is parity, not a fix.
- f8ba086: State the real dataset size on a windowed table even when cell navigation is off. A virtualized or
  paged table now carries `aria-rowcount` with each row's absolute `aria-rowindex`, so a screen reader
  reads the true position instead of counting the rows currently in the DOM. `role="grid"` and the
  grid keyboard contract remain tied to `cellNavigation`.

## 2.8.0

### Minor Changes

- 5009373: Flash the cells a patch changed
  
  `useChangedCellFlash` from `@adapttable/core/stream` tracks the cells a
  row patch just changed. Pass `isCellFlashing` into the table and every kit
  sets `data-flash` on the cell and on the matching mobile card value — a
  brief pulse, honoring `prefers-reduced-motion`, so a number that moved is
  a number the reader can see.
- 1c4b8bf: Compose opt-in features from kit subpath imports (`features={[rowReorder(fn)]}`). Enabling props stay until v3 with a deprecation warning; there is no bundle saving yet.
- efc02f6: Public plugin API: `TableFeature.setup(host)` registers filter types, editors, aggregators, exporters, column-menu actions, panels, commands and context-menu items on the same surface as the built-in factories.
- 65e17bd: Live row patches over WebSocket or SSE
  
  `useRowPatchStream` from `@adapttable/core/stream` binds a socket to the rows
  you already own: frames arrive as ordinary row patches and go back through
  your own setter, so filters, sort, grouping and aggregates all happen the way
  they do for any other change.
  
  The wire format is the patch shape the table already has — one patch or an
  array of them, as JSON — so a server that speaks it needs no translation, and
  one that does not supplies `parse`. Nothing from the wire is trusted: a frame
  that will not parse, an update with no changes, a remove with no id are each
  dropped rather than applied.
  
  A dropped WebSocket is reopened on a configurable delay and attempt cap. An
  EventSource is left to its own reconnect and simply reported, so the server
  never gets two subscriptions for one table. `status` covers idle, connecting,
  open, reconnecting, error and closed.
  
  `openRowPatchStream` is the same connector without React.
- 192fb7a: Virtualize the mobile card list through the same `virtualize` switch as desktop rows. Cards attach the `maxHeight` scroll box, measure their own height (including nested row detail), and never dump the whole dataset while the window is empty. `bindMobileCardList` / `mobileCardListStyle` are the adapter helpers.

### Patch Changes

- 2dc46ca: Deprecate adapter-machinery re-exports on `@adapttable/core` (import from `/adapter`), `FilterTypeRegistry.register` / `extend`, and the mui `size` prop. All still work until v3.
- 5d32aa7: Plugin registrations resolve on the table that owns them. Sibling and nested tables no longer share a module-level host stack, so an export, menu, or aggregator click cannot pick up another table's plugins.
- 8b3e01d: A pivot measure can name a plugin-registered aggregator. The table passes its registrations into `pivot()`; a standalone call is unchanged. The URL and Saved Views carry the name the same way they carry `sum`.
- 4d881e2: Pointer row-reorder now completes on every kit: memoized rows repaint once when a drag starts and once when it ends, so each row holds a live drop target instead of a stale closure that Chromium treats as a cancelled drag.

## 2.7.0

### Minor Changes

- 2524306: Add a desktop table assembly helper on `@adapttable/core/adapter` and thin the six HTML-table adapters onto it. `tableRenderModel` and `getRowProps` stay; adapters keep painting with kit tags.

### Patch Changes

- 3223a18: When an opted-in feature cannot run, the person at the table sees it (off, disabled, or this page) — not only a console warning. Chrome exposes kit-agnostic notices; export-all without a full dataset labels the button “Export this page”.

## 2.6.0

### Minor Changes

- 894a534: Collapsible column groups are first-class tree parents (`ColumnGroupDef` with
  `children`) rather than a collapsed-to-first-leaf shortcut. Each group decides
  what remains: an arrow stub, `collapsedKey`, or `collapsedRender`. The spanning
  header hides the stub caption; the toggle's `aria-label` names the group.
  `align` on a group defaults to `"center"` (the previous hardcoded look).
  `columns` is `ColumnInput[]`; flatten and collapse live in core.
- e4bfb52: `columnSelectionCheckbox` puts a checkbox in every column header that selects
  that column. Ctrl/Cmd+click on a header still does what it always did; this is
  the same selection reached two ways it cannot be — by a finger, which has no
  modifier key to hold, and by a screen reader, which cannot discover a gesture
  nothing announces. It needs `cellNavigation` for a selection to exist, so either
  prop alone renders nothing.

  The name is `labels.selectColumn` plus the column's own name, translated in all
  seventeen locales. The control is each kit's own checkbox in core's
  `ColumnSelectCheckboxChrome`, which owns the layout, the accessible name and
  keeping the click off the header underneath — otherwise the same click would
  sort the column it just selected. It carries
  `data-adapttable-part="column-select"` and the `columnSelect` classNames key.

  Where the pointer can hover, the box holds its space and fades in on hover or
  focus, so a wide header row is not a row of checkboxes; a selected column keeps
  its box visible. Where there is no hover, it is always visible.

  `GridFocusState` gains `columnCheckbox`, `isColumnSelected(col)` and
  `toggleColumn(col)`.

- 6f2be24: `commandPalette` opens a palette on Cmd/Ctrl+K listing every action the table
  can perform: type to filter, arrows to move, Enter to run, Escape to close.

  Its entries are the same objects the context menus take, so an action is
  written once and offered in both rather than drifting between them. Matching
  is case- and accent-folded, so "resume" finds "Résumé sync".

  Shortcuts are data — a chord and a command key — because remapping is not a
  preference when your app may already own Cmd/Ctrl+K. `mod` means Cmd on a Mac
  and Ctrl elsewhere; pass `shortcuts: []` to bind nothing.

  `onPrint` makes Print a command. Print opens a browser dialog, so it stays the
  host's call rather than a permanent button.

  New labels `commandPalette`, `commandSearch`, `commandEmpty` and `print` in all
  17 locales.

- fa40ade: `contextMenu` arms right-click menus for headers, rows and cells. A header
  offers sort, filter, pin and hide; a cell offers copy and cut. Each entry
  appears only when the handler behind it is wired and the column allows it, and
  `{ items }` appends your own behind a divider.

  Every route in works: right-click, Shift+F10 and the menu key for the keyboard,
  and a long press for touch. Escape closes and puts focus back where it came
  from.

  `copyCells` on the grid-focus state copies a given cell, or the selection when
  given none — the route a context menu needs and the key handler never did.

  Every kit renders it with its own overlay — MUI's and Mantine's menus, Radix's
  dropdown, and the Popover each of Chakra, antd and Base UI already builds its
  column menu on — so positioning, portalling and dismissal behave the way that
  kit's overlays always do.

- d506851: New entry: `@adapttable/core/query` — the query model without React.

  It carries the `ft=1.{…}` filter-tree codec (`parseFilterTree`,
  `serializeFilterTree`, `isActiveFilterTree`, `FILTER_TREE_PARAM`,
  `FILTER_TREE_VERSION`), the `pivot=rows:…` codec (`serializePivot`,
  `deserializePivot`), `isFilterGroup`, and the types those speak in —
  `QueryCondition`, `QueryFilterGroup`, `SortLevel`, `SortDirection`,
  `PivotConfig`, `PivotMeasure`. Nothing else: the entry imports no module of its
  own and carries no `"use client"` boundary, so a route handler, a loader or a
  plain Node service can decode a shared link in a process where React is not
  installed. It measures 0.5 KB gzipped.

  Every name is the one `@adapttable/core` already exports, from the same source
  module, so the encoding a server reads is the encoding the table wrote.

- 2401b28: `densityChooser` puts a density control in the toolbar and `fullscreen` puts a
  fullscreen toggle beside it. `useDensityUrlState` keeps the density in the URL
  beside sort and filters, so a reload and a shared link reproduce it.

  Fullscreen hides everything outside the table, which is what breaks overlays: a
  menu portalled to `document.body` sits inside the part being hidden, still
  mounted and still focused. The table's own overlays are re-pointed at the
  fullscreen element; `useFullscreen` exposes `container` for any you portal
  yourself.

  The fullscreen toggle hides itself where the browser will not allow fullscreen
  at all, because a control that cannot work is worse than no control.

  New labels `density`, `densityComfortable`, `densityCompact`, `enterFullscreen`
  and `exitFullscreen` in all 17 locales.

- eec7ebc: `slots.error` replaces the load-failure state, in every adapter — the last
  piece of chrome that was not replaceable.

  It takes a node like the other slots, and it also takes a function, because an
  error state is about something: the function receives the error being reported,
  the retry the source can actually perform, and whether a retry is already in
  flight. `retry` is absent when there is nothing to re-fetch, so a replacement
  can hide its retry control rather than render one that does nothing.

- dc8dfda: `scope: "all"` can now export everything from a server tier. Handing the export
  to a backend sends the query with `page` and `limit` undefined, so "all" cannot
  be answered with one page, and the new opt-in `fetchAll` lets the table walk the
  query itself — capped at `EXPORT_FETCH_ALL_MAX_ROWS` (50,000) by default, with
  `onCapped` firing if the cap stopped it short.

  With neither wired, a server-backed `"all"` export no longer renders a button at
  all. It previously exported the current page as if it were the whole set.

- 7fd1e26: `@adapttable/core/formula` — spreadsheet columns computed from your rows.

  `buildFormulaColumns` turns user-typed formulas into columns, reporting the
  ones that will not parse and any that reference each other in a loop rather
  than throwing: a formula bar has to show something useful while someone is
  still typing.

  A formula is parsed, never evaluated. It does not reach `eval` or
  `new Function` — a user-typed formula is untrusted input in the way a URL is,
  and in a shared saved view that means whoever sent the link.

  Values are tagged rather than bare primitives, so data containing the text
  `#REF!` is not mistaken for a cell that failed. Errors propagate the way a
  spreadsheet's do, so a wrong number is never quietly totalled.

  A separate entry: 2.6 KB gzipped for the tables that import it, and the bundle
  budget asserts the main entry carries none of it.

- 5df7f9f: Formula columns travel in the URL and in saved views.

  `useFormulaUrlState` keeps the typed columns in the query string —
  `formula=total:%3Dquantity%20*%20unitPrice:Total`, one `key:formula[:header]`
  entry per column — so a computed column survives a reload and can be sent to
  someone. Writes are debounced; reads stay instant through an optimistic
  overlay.

  `serializeFormulaColumns` and `deserializeFormulaColumns` are the encoding on
  its own, exported from `@adapttable/core/formula` and from the React-free
  `@adapttable/core/query`, so a route handler can read which columns a shared
  link asks for. Reading never evaluates: the codec produces specs and stops, a
  hand-edited entry it cannot make sense of is dropped, and a formula that will
  not parse arrives as the text it is.

  Saved views capture the parameter with the rest of the table's state. A view
  saved before formula columns existed carries none, and applying it clears them.

- 29d155e: `useHighlight` marks a row or a cell for a moment — the "flash the row I just
  saved" that otherwise gets written as a `setTimeout` in every host.

  It composes with `rowClassName` rather than adding a prop, so it works in every
  adapter without one of them being touched, and the highlight looks like your
  design system rather than ours.

  Marks are keyed by row id, so one survives the sort, filter or page change that
  moves the row. Under `prefers-reduced-motion` the mark still appears and still
  clears — `animated` goes false and it holds steady, and longer, because a steady
  mark is easier to miss than one that moves. Reduced motion means less movement,
  not less feedback.

- 1a20be6: Boolean and multi-select cell editors now use each kit's own controls. Ant
  Design and Mantine open their own multi-select, Chakra renders a styled list
  box, and Radix Themes and Base UI — whose select holds one value — show a group
  of their own checkboxes through the new `MultiSelectEditorChrome`. Booleans tick
  the kit's checkbox everywhere.

  Radix and Base UI select editors gained the `edit-cell-editor` part name, the
  validation ARIA and focus-on-open that every other kit's editor already had.

- 19467ec: `pdfWriter` and `buildTablePdf` take a `font`: a TrueType file as bytes.
  The writer embeds a subset of it — only the glyphs the table drew — so a
  downloaded PDF can draw Arabic, CJK, Cyrillic or any script the built-in
  Helvetica cannot. Arabic letters take their contextual forms, lam-alef
  becomes one glyph, and right-to-left runs are reordered for drawing, with
  the logical text preserved for copy-paste and screen readers. A 421 KB
  Arabic face adds about 20 KB to the file.

  `openPrintLayout` and `printTable` take `font` too, embedding it as an
  `@font-face` so a printed page matches the downloaded one.

  Omit `font` and nothing changes: the file is byte-for-byte what it was.

- b30f8ae: The pivot configuration model joins `@adapttable/core/pivot`: `assignField`,
  `removeField`, `moveField`, `setMeasureAgg` and `availableFields`.

  Every operation returns a new configuration and none of them can produce an
  invalid one. Placing a dimension on one axis takes it off the other rather than
  pivoting the same field twice; an index past the end appends; a step past either
  end is a no-op rather than a wrap. Measures are the exception — summing and
  counting the same column in one pivot is ordinary, so a measure is added rather
  than moved.

- 25d4981: `@adapttable/core/pivot` — rows down the side, dimensions across the top, a
  measure in every cell.

  Multiple dimensions on both axes, the built-in aggregations and your own,
  subtotals for every level and a grand total, and collapsible groups. It returns
  the column header tree, the rendered columns and every body line; the rendering
  stays with your adapter.

  A separate entry, so it costs 1.4 KB gzipped to the tables that import it and
  nothing to the rest — the bundle budget asserts the main entry carries none of
  it, even when you import everything from it.

- 9384217: `PivotPanelChrome` — the pivot configuration panel's structure, with every
  visible control a kit slot.

  Keyboard-first by construction. Every pivot UI in every spreadsheet is
  drag-and-drop, and every one of them is unusable without a mouse; here each
  field carries buttons that move it one step, so the panel is drivable with Tab
  and Enter alone. A kit that wants dragging can add it on top.

  Its eight labels are localized in all 17 locales.

- ce10f8e: A shared pivot keeps its subtotals, its grand totals and its folded groups.

  The `pivot` parameter carries all of it —
  `pivot=rows:region,team;cols:quarter;sum:amount;sub:0;hide:EU/Alpha` — so a link
  or a saved view reopens showing what its sender was looking at, not the axes
  with everything else switched back on. `usePivotUrlState` returns `collapsed`
  and `onCollapsedChange` beside the configuration, and `collapsed` is what
  `pivot`'s option takes, so the link and the rendering cannot disagree.

  `serializePivotState` and `deserializePivotState` are the encoding including the
  folded set, as a `PivotUrlState`; both are on `@adapttable/core/pivot` and on the
  React-free `@adapttable/core/query`. Only departures from the defaults are
  written, so a link or a view from before these fields existed reads back exactly
  as it did.

  `parseTableQuery` keeps the switches on its `pivot` and reports the folded keys
  as `pivotCollapsed`. They are dimension values rather than column names, so no
  schema vouches for them: parameterise them like a search term.

- 2b184ca: `pivotTableModel(result)` turns a pivot into the props a `DataTable` takes, so
  the pivot is rendered by your kit instead of by markup of your own.

  The column tree becomes `column.group` — one header row per level, spans
  included — every line becomes a row, and the grand total becomes the table's
  `summaryRow`, the column-aligned footer it already had. The row-header column
  carries the indent and each line's caption; `renderRowHeader` is where a fold
  control goes, since core ships no user-facing controls.

  Two new labels ride with it, localized in every locale: `pivotTotal` captions
  the grand-total column and `pivotGrandTotal` the grand-total line.

- d1753b2: `usePivotUrlState` puts the pivot configuration in the URL, with
  `serializePivot` / `deserializePivot` exported for saved views and anywhere
  else a configuration is stored.

  The parameter is compact and readable rather than JSON in a query string —
  `?pivot=rows:region,team;cols:quarter;sum:amount` — and a hand-edited value
  degrades to a simpler pivot instead of throwing.

  A custom aggregator has no URL form, so a measure carrying one is left out of
  the link rather than written as `sum`, which would quietly change what the link
  computes.

- 50ca0c5: `printButton` puts Print in the toolbar. It renders only when the option and
  `onPrint` are both set — the option alone would open nothing, and the handler
  alone stays what it was, the palette's Print command. The caption is
  `labels.print`, already translated in every locale. The button carries
  `data-adapttable-part="print-button"` in all seven kits and honours the
  `printButton` classNames key in unstyled and shadcn.

  `printToolbar(wanted, onPrint, labels)` is the one rule that resolves the pair,
  exported from `@adapttable/core/adapter` beside `undoRedoToolbar`.

- 241f9d4: `renderCard` replaces a mobile card's body with your own layout, in every
  adapter.

  Only the body: the list-item semantics, selection checkbox, expand and tree
  toggles, reorder controls, row actions and detail panel keep rendering around
  what you return, so a custom card cannot drop the parts that make the list
  usable.

  It is handed the fields the built-in would have laid out — each one's column,
  resolved label and value node, cell renderers and editors included — so a custom
  card is a layout decision rather than a re-implementation. Omit it and the
  built-in card renders, byte for byte.

- 7477cde: Two knobs for the width between a desktop table and a phone.

  `mobileBreakpoint` sets the width at which the cards take over, so a table in a
  sidebar or a split pane can switch on its own width rather than the window's.

  `responsivePriority` on a column says how readily it is given up when the table
  is too narrow for all of them — priority 1 is kept longest, and a column that
  omits it is never dropped, so the columns carrying the row's identity stay by
  saying nothing. The budget is arithmetic on declared widths, so it settles in
  one pass instead of the measure-drop-remeasure loop that makes other tables
  flicker. A dropped column never reaches the layout state, the URL or a saved
  view.

- aec3bf8: `routerUrlAdapter` turns the documented router recipes into a supported export.

  Every recipe — React Router, TanStack Router, Next.js App Router — was the same
  twelve lines with two names changed, copied into each app where nobody could fix
  it centrally. They are the same because the question is: given a way to read the
  current query string and a way to navigate, what is a correct adapter? Each
  router is now two lines.

  It depends on no router, which is what lets it ship: a package importing
  `next/navigation` would work for one framework and break the build of every
  other.

- aa88f46: `useSavedViews` gains `rename`, `move`, `setDefault` and `defaultView` — the
  operations a view-management UI needs.

  `rename` keeps a view's place and refuses a name already in use, because
  silently merging two views is how a rename loses one. `move` steps through the
  list and stops at the ends rather than wrapping. `setDefault` marks the view the
  table opens with; naming the same view again clears it, and only one view can
  hold it. Every operation is a no-op on an unknown name.

- 6997d72: Saved views carry a schema version, and `useSavedViews` takes a `migrate` hook,
  so views saved by an older table keep working after it changes.

  `migrate` runs only for views behind `SAVED_VIEW_VERSION` and is told which
  version each came from. Returning `null` drops a view — a view whose columns no
  longer exist restores a table nobody asked for, and applying it silently is
  worse than losing it. A migration that throws costs that view alone.

  `reload()` joins the result: loading happens on mount and on a `storageKey`
  change, because a `store` or `migrate` written inline changes identity every
  render and cannot be allowed to trigger one.

- 44df311: `SavedViewsPanelChrome` — the saved-views management panel's structure, with
  every visible control a kit slot.

  The saved-views menu answers "switch to a view"; keeping the list in order is a
  different job, and putting both in one dropdown makes the common one harder.
  Reordering is buttons rather than drag, and renaming is an inline input that
  Escape abandons.

  Six new labels, translated in all 17 locales.

- c4ffc69: The saved-views management panel is a titled card. Applying a view is clicking
  its name — the widest target on the row — and rename, move up, move down,
  set-default and delete are an icon cluster at the end of the line, each with
  its own localized accessible name. `SavedViewsPanelChromeProps` takes a
  `footer` that renders inside the card, under the list.

  Adapters build the cluster by mapping over `controls` (`SavedViewRowControl`,
  keyed by `SavedViewControlKey`) instead of writing five buttons each, and the
  card names two more parts: `saved-views-title` and `saved-views-footer`.

- 8e9c854: A saved-views `store` can keep the list's order. Implement the new optional
  `reorder(names)` and a reordered list survives a reload, a renamed view included.
  A store without it keeps working unchanged — saving, renaming, deleting and the
  default all go through `save` and `remove` as before, and `move` reorders on
  screen for the session.
- 8359d83: Saved views can live on a server: pass `useSavedViews` a `store` and it replaces
  `localStorage`, which stays the zero-config default.

  Views gain `visibility` (`"private"` or `"team"`) and `readOnly`. A shared view
  someone else owns is visibly read-only in every adapter — a Read-only badge with
  its rename, reorder, set-default and delete controls disabled — and the hook
  refuses those operations too, so the UI and the state agree. Applying it stays
  enabled, which is the point of a shared view.

  The store is asked for one view at a time rather than the whole list, so a save
  cannot overwrite what someone else changed in the meantime, and a store that
  cannot be reached leaves the list empty instead of throwing into a render.

- 0b58368: `serverPivotResult` — render a pivot the server computed.

  A translator rather than a second engine: the server decides the arithmetic and
  the ordering, core rebuilds the column tree and the leaf ordering from the paths
  it named, and the result is the same `PivotResult` the local engine returns, so
  every adapter keeps one rendering path.

  The wire format is small on purpose — `count`, `subtotal` and `total` are all
  optional, and a cell the server omits is an empty cell rather than a zero.

- fb30d4a: `sidePanel` docks table settings beside the table instead of in a popover over
  them — a column list, a filter form, anything the host supplies. With more than
  one panel the labels become a tab strip with the keyboard behaviour a tab strip
  owes: one tab stop, wrapping arrows that carry the selection, Home and End,
  Escape to close.

  It is controlled — `{ panels, open, onOpenChange, side }` — because the control
  that opens it is yours; `toolbarSlots` is where it usually goes. Omit it and
  nothing renders and the table's markup is unchanged.

  New labels `sidePanel` and `closePanel`, translated in all 17 locales.

- 864ef5d: Three pieces of optional chrome, each off unless asked for.

  `toolbarSlots` puts a host's own controls at either end of the toolbar —
  `{ start, end }` — where `toolbar` has always filled the middle.

  `undoRedoButtons` shows Undo and Redo in the toolbar. The buttons render only
  when `editHistory` is armed and disable rather than disappear, so the toolbar
  does not reflow as someone works. The shortcuts and `table.editHistory` are
  unchanged.

  `statusBar` shows a strip under the table: the row range, how many rows are
  selected, and what a multi-cell selection adds up to. It reads the same range
  as the pagination footer and hosts the selection statistics rather than
  repeating them.

  New label `redoEdit`, translated in all 17 locales.

### Patch Changes

- 0bfd172: Size-to-content no longer grows a column on every click. A cell that already
  fits its content is measured as-is; only a clipped cell gets breathing room.
- 8845b98: Spanned cells now look like a spreadsheet merge: centered content and one fill across the span. Pass `cellSpanAppearance="plain"` to keep geometry only.
- 1bb8ad7: Checklist filters window long option lists again. A column with hundreds of
  distinct values mounts only the options in view plus a margin instead of every
  one of them, and `data-virtualized` reports what the list actually does. Lists
  under 40 options are unchanged.
- aec669e: The packed-consumer harness now exercises the pivot entry, the server package
  and the cache-key helpers from a real tarball install — with neither TanStack
  Query nor SWR present, which is what makes the types-only peer promise a proof
  rather than a claim.
- e27bd64: `defaultExpandedRowIds` opens those detail panels (and nested tables) on
  the first render. The nested-tables demo starts with the first row open.
- 0a2dbfc: The density and pivot parameters hold their optimistic value until the URL write
  lands, so both survive a router that navigates asynchronously. A choice made
  through `useDensityUrlState` or `usePivotUrlState` no longer flicks back to the
  previous one for a render while a router adapter's navigation is in flight, a
  burst of changes coalesces into one write, and a change left pending when the
  table unmounts is flushed rather than dropped — the behaviour the column-layout
  and formula hooks already had.
- 96a0b6e: The live-edit conflict notice shows the incoming value (`labels.theirsValue`)
  so Keep mine / Take theirs is a choice the reader can see.
- 57dde1f: An export scoped to `"all"` now writes the rows inside collapsed tree folders.
  The rows were always in scope — a folded folder is display state, not a filter —
  but the file was built from the rendered hierarchy, which stops at every closed
  node, so whole subtrees went missing without a warning.
- 2ac7bbd: A full-width extra with `beforeRowId` stays in front of that person when
  they are pinned. Drag-reorder already followed the id; pin sections now
  splice the same extras instead of dropping them.
- 31a5bf5: A named extra stays a full-width row in front of its person, with its own
  height. It uses that person's `rowStyle` fill and sits above a continuing
  Team span so the note is not hidden under the merge.
- b3475de: `filterFields={false}` keeps only the AND/OR tree in the Filters chrome — the per-field form is not mounted.
- 42b6d58: Put the AND/OR builder at the top of the Filters panel, keep the Filters button in header mode when the tree is on, separate Advanced from the field list with kit-native spacing and a rule, and indent nested groups on a rail so depth is visible.
- 96515e8: `&` binds below `+` and `-`, as it does in a spreadsheet: `="a" & 2 + 3` is
  `"a5"`, and `=1+2 & "x" & 3*4` is `"3x12"`. Comparisons still bind loosest, so
  `="a"&"b" = "ab"` is `TRUE`.
- 0dee45f: A formula column sorts by what its value is: text alphabetically, numbers
  numerically, `FALSE` before `TRUE`. A text formula such as `=UPPER(name)` is
  sortable from its header, where before every row shared one key and clicking
  reordered nothing.

  A blank and an error group at the end of the column in either direction — where
  a spreadsheet leaves an error — rather than sorting as zero among real values.

  A column that declares `sortValue` now owns its whole ordering, including the
  rows it answers `null` for. Those rows group at the end instead of falling back
  to the column's accessor, which ordered one column by two extractors at once.

- 340f14b: A one-child column group keeps its collapse chevron on the same line as the
  title, including when every neighboring group is also collapsed.
- 8845b98: Header-filter overlays stay open after picking an operator on a multi-input field. Nested kit dropdowns are not treated as outside clicks. Auto-close after a finished single-control write is opt-in via `closeHeaderFilterOnSelect` (default off).
- b3475de: The rows-per-page list keeps the table's default size after you pick another one, so a 500-row scale view can switch to 10 and back to 500.
- 5c3d728: The command palette closes on an outside click from core, beside Escape,
  instead of each adapter hanging a handler on its own scrim.

  A scrim that listens has to carry an ARIA role to justify the handler, and
  `presentation` is ignored on an element wrapping a dialog — so the markup was
  claiming something ARIA will not honour. The scrims are now inert.

- 31a5bf5: Consecutive Team (or any row span) stays one cell across a pin. Pinned
  rows render in the same tbody as the scroll body so HTML can express the
  span; sticky is skipped while a cell is taller than one row.
- 8845b98: Row actions can stay as today's button strip, collapse into a 3-dot menu, or be replaced entirely. Omit `rowActionsLayout` (or pass `"buttons"`) for the strip; `"menu"` uses each kit's own Menu; `renderRowActions` wins over the layout.
- d490ff8: Body rows carry `data-adapttable-part="row"` in every kit, and every row carries
  `data-row-id`. Six kits named no body row at all, so an app styling or testing
  `[data-adapttable-part="row"]` got nothing from them.
- 853385d: Body-row props come from one place. `getRowProps` emits
  `data-adapttable-part="row"`, so MUI, Mantine, Chakra, Radix and Base UI take
  the row part, `role`, `data-row-id`, `data-index` and `aria-selected` from core
  in a single spread. Rows in those kits carry the dataset index of the row they
  render — pinned and windowed rows included — and say `aria-selected` while bulk
  selection is armed.
- d9bbd70: Switching the default saved view writes both views the switch touches — the one
  that gains the flag and the one that loses it — so a `store` holds exactly one
  default view, and a store already holding more than one is settled by the next
  switch.
- 26d6855: Moving a saved view this reader does not own is refused, matching the panel's
  disabled controls and the way rename, set-default and delete already behave.
- 010beb4: A saved view's row keeps its controls together in a narrow panel. The chrome
  owns the row's layout and every kit spreads it, so the name never runs into its
  read-only badge, and Apply / Rename / ↑ / ↓ / Set as default / Delete wrap as
  one group under the name instead of being truncated to "Set a" or spilling into
  the next view's row.

  Two part names come with it — `saved-view-caption` around the name and its
  badges, `saved-view-controls` around the buttons — on the same elements in
  every kit.

- adbd98e: A saved view now captures the whole table state.

  The advanced filter tree, which groups are collapsed, the density and the pivot
  configuration were being left behind: a view restored everything else and looked
  like it had worked. These are the parts that take longest to rebuild by hand,
  which is what makes them worth saving.

- 4b8e0aa: A server-computed pivot keeps its grand-total column. `serverPivotResult` builds
  the total columns under the same rule the local engine follows — grand totals on,
  and something splitting the columns — so a table that moves from pivoting in the
  browser to pivoting on the server renders the same columns it did before.

  A line carries that column's values in `totals`, one per measure. The field is
  optional: a server that does not total leaves the column empty, exactly as any
  cell it does not send is empty, and `grandTotals: false` asks for no column at
  all.

- 2ac7bbd: `getCellSpan` receives the visual body order (`sectionRows` /
  `sectionRowIndex`) — pinned top, then scroll, then pinned bottom — so a
  consecutive merge stays one cell when a teammate is pinned.
- b3475de: A sticky header now keeps search and page-size pinned with it on page-scroll tables, in every adapter. Pass `stickyToolbar={false}` to let the toolbar scroll away.
- b3475de: Window virtualization measures the list's document offset so a table below page chrome no longer opens with a blank gap under the header.

## 2.5.0

### Minor Changes

- 6065cb5: User-facing controls no longer ship on `@adapttable/core`. Import `FilterTreeBuilder`, `ChecklistFilter`, `FilterHeaderRow`, `FilterHeaderControl`, `FindBar`, `RowEditActions`, `BatchEditBar`, `TreeToggle`, `TreeCell`, `ColumnGroupToggle`, `GroupMoreButton`, `RowReorderHandle`, `RowReorderButtons`, `FillHandle`, and `SelectionStatsBar` from the adapter you use. The filter-tree disclosure is adapter-owned too. Core keeps the headless hooks, state machines, and `*Chrome` slot layouts on `@adapttable/core/adapter`. Days-old public exports, no v3.

  Adapter-generated filter forms now use their kit-native select, multiselect, disclosure, and popover controls. Long filter overlays remain viewport-bound and scroll internally, including nested kit menus.

### Patch Changes

- 7563c29: Filters popover is the compact auto form again: Advanced stays collapsed, operator and value share a row, and checklist / multi-select options wrap instead of stacking one value per line. Overlay menus cap to the viewport.

## 2.4.0

### Minor Changes

- 49c49f0: Re-evaluate filters and groups from a patch log. `applyRowPatches` already
  mutates rows; an IncrementalView on `useFrontendData` now re-filters,
  re-sorts, re-groups and re-aggregates only the rows a patch touched.
- 56c7ce6: PDF export and a print layout. `import { pdfWriter, openPrintLayout } from
"@adapttable/core/pdf"` — the same export button writes a `.pdf`, or print
  opens on the view the reader can see.
- 28195bb: XLSX export types dates, styles the sheet, and writes group/tree outline plus aggregate rows

### Patch Changes

- 6028b15: One filter chrome at a time. `filtersMode="header"` (and the `headerFilters` alias) hides the toolbar Filters button; header multi-selects open a compact menu instead of a stacked `<select multiple>`.
- 6028b15: Build the default filter registry from its own specs so a new entry point cannot leave every filter type empty.

## 2.3.0

### Minor Changes

- a9992c9: A save the reader can see, and an undo when it fails

  Return a promise from `onCellEdit` and the cell says it is saving until that
  promise settles (`data-save="saving"`, `aria-busy`), then says why if it rejects —
  in a live region beside it, so a failure is heard as well as seen.

  `onEditRollback` puts the row back: a table that showed the new value before the
  server agreed has to restore the old one when it disagrees, and only the host can
  write to its own rows. The failed cell then offers an Undo (`labels.undoEdit`,
  localized in all seventeen locales); without the handler the message shows
  without one, which is right for a table that refetches instead.
  `formatEditError` words the failure.

  A newer save supersedes an older one, so a slow rejection can never mark a value
  the reader has already replaced. A host that saves synchronously pays nothing.

  Headless: `useCellSaveState`, `CellSaveStatus`, `FailedCellSave`; the editable-cell
  controller carries `saveStatus`, `saveFailure`, `canRollback`, `rollback` and
  `dismissFailure`. The unstyled and shadcn kits add `editCellSaveError` and
  `editCellRollback` class hooks.

- ac998d0: Batch editing: many rows, one write

  `batchEditing` + `onBatchEdit` turn every editable cell into a field and hold
  every change until the reader saves them all — the shape of a review pass, where
  someone walks a list correcting values and wants one write at the end rather than
  one per row.

  `onBatchEdit` is called once, with every pending row as `{ row, rowId, patch }`,
  which is what lets the whole batch be a single request. A bar appears as soon as
  something is pending — the count, Save all, Cancel all — and is a live region, so
  the count is heard as well as seen. Cancel restores everything, because nothing
  was ever applied.

  The count is rows, not cells, and a value typed back to what it was stops
  counting. Changed cells carry `data-changed`.

  Labels `pendingRows`, `saveAll` and `cancelAll` are translated in all seventeen
  locales. Headless: `useBatchEditing`, with `BatchEditCell` and `BatchEditBar`
  from `@adapttable/core/adapter`.

- ec12556: Boolean filter type

  A tri-state any / true / false widget — never a checkbox — with chips and
  `f_<key>=true|false` URL serialization.

- 9d334bd: `useQuerySource` pages by cursor. Declare `supports: { cursor: true }` and say
  where the token lives with `nextCursor: (page) => page.next`, and the table sends
  `cursor` alongside the params your query function already receives — the same two
  options `useServerData` takes, so the choice of tier no longer decides whether
  cursor pagination is available.

  Tokens are kept as a trail, so paging back replays the user's own cursors; a
  change to the search, sort, filters or page size resets it, because every held
  token points into a result that no longer exists.

- c2ea3ef: Excel-style checklist filter

  A `checklist` filter type lists distinct values with search, select-all,
  clear, and counts. Frontend reads `allFilteredRows`; a server page that
  omits that list does not offer the widget. Labels land in all 17 locales.

- cdcb992: Size a column to its content

  Double-click a resize handle and the column takes the width of its widest
  rendered cell; the Columns menu's "Size columns to content" does every column at
  once.

  Measurement comes from the DOM rather than the data, because a cell rendering a
  badge, an avatar and a name has no width the data knows. It reads each cell's
  content width, so a column currently clipping its text is sized to fit it, and a
  column with nothing measurable on screen is left alone rather than collapsed.

  The result is an ordinary layout width: it persists, serializes to the URL and
  saved views, and a later drag overrides it. Every cell now carries
  `data-column-key`, which is also a stable hook for styling one column across any
  kit.

  Headless: `measureColumnWidth` and `autoSizeColumns`.

- 9239898: Collapsible multi-level column groups

  `column.group` accepts a path; `collapsibleColumnGroups` adds a toggle.
  A collapsed group keeps its first leaf. State is `collapsedGroups` and
  the URL `colGroupCollapse`.

- bd52b39: Column menu 2.0

  Search, bulk show/hide/unpin, per-column submenu (sort, pin, hide,
  auto-size, filter, reset one), and `lockPosition` / `lockVisibility` /
  `lockWidth` / `lockPin` that gray out the matching controls.

- 96c74d0: Column virtualization

  `virtualizeColumns` windows the horizontal axis: a 500-column table renders the
  two dozen columns a reader can see, plus a margin, with two spacer cells holding
  the rest open. In the benchmark suite that is **45x fewer DOM cells** — 11,001
  down to 243 — on the same table.

  Both axes compose off one scroll box. Pinned columns are never windowed out,
  since a pinned column is on screen by definition, and the spacers are logical,
  so a wide RTL table scrolls correctly. `aria-colindex` stays absolute, so a
  screen reader still hears "column 74 of 120".

  It needs a horizontal scroll container and renders every column until that
  container reports a width — an unmeasured table shows everything rather than
  guessing. Not available in the Ant Design adapter, which renders through antd's
  own `<Table>`.

  Headless: `useColumnWindow` and `ColumnSpacer` from `@adapttable/core/adapter`.

- c20c888: Bring your own cell editor

  `editor: { type: "custom", render }` puts any React component in the cell — an
  autocomplete, a rich-text field, a colour picker. The table keeps everything it
  already owned: double-click / Enter / F2 activates, focus returns to the cell
  afterwards, Enter commits, Escape cancels, Tab moves on, and validators gate the
  commit.

  What the component receives is `draft` and the calls that change it — `setDraft`,
  `commit` (for a picker, where choosing IS the gesture), `cancel`, `onKeyDown`,
  `onBlur`, and `focusRef` to point at what should take focus — plus `error`,
  `validating` and `errorId` so it can mark itself invalid. `parseValue` still
  turns the draft into whatever gets stored.

  Rendered by the gate, so it is the same component in all nine adapters.

  Headless: `CustomCellEditorRender`, `CustomCellEditorCtrl`, `isCustomEditor`, and
  `commit` / `cancel` on the editable-cell controller.

- 1c53d5c: Custom header and footer components

  `renderHeader` / `renderFooter` / `headerTooltip` / `headerActions` on a
  column, plus a `tableFooter` slot. Sort, resize and the menu stay on the
  cell; a custom caption receives a controller.

- 1819d00: Dirty marks on changes nobody has confirmed

  `dirtyIndicators` marks a changed cell with `data-dirty` until its value settles,
  and marks its row too so a long table can be scanned without hunting for the cell
  inside it.

  A mark clears when the save resolves, and stays when it fails — the value is
  still at risk until the reader undoes it or tries again. A rollback clears it,
  since the value it belonged to is gone. Nothing clears on a timer.

  Off by default: a mark is a claim about what the server has agreed to. A host
  that settles its own state another way can call `confirm`, `confirmRow` or
  `confirmAll` on `table.editing?.dirty`, which also carries a `count` for an
  "unsaved changes" line.

  Headless: `useDirtyCells`, `DirtyCellState`, and `rowIsDirty(editing, rowId)`
  from `@adapttable/core/adapter`.

- 2c97e75: Edit conflict handling under live updates

  A row that changes under an open editor is a conflict, not a discard.
  `onEditConflict` and `editConflictPolicy` (`keep` / `take` / `ask`, default
  `ask`) decide; `"ask"` surfaces Keep mine / Take theirs on the validation
  channel (`data-conflict`). `rowVersion` treats any version change as a
  conflict. The same notice appears on a mobile card.

- 71de77b: Editing lifecycle events

  `onEditStart`, `onEditCancel`, `onEditCommit`, `onValidationFail` and
  `onEditError` observe a cell, row or batch edit. They cannot change the
  outcome — a throw is swallowed — so analytics and toasts never rewind a
  commit. The shared payload is `EditEvent`: row, rowId, columnKey, value,
  previousValue, unit, and optional error. The same events fire on a mobile
  card. Headless: `useCellEditing` accepts `UseCellEditingOptions` for start
  and cancel.

- 4c2f4d2: Validation that gates a commit

  A column's `validate(value, row)` judges one value; the table's `validateRow(row)`
  judges the row an edit would produce and answers what no single cell can — an end
  date before its start, a total that must match its parts. Return a message to
  reject, a map of column key → message to mark individual cells, or nothing to
  allow it.

  A rejected value never reaches `onCellEdit`. The editor stays open holding what
  the reader typed, and the message is announced rather than only painted: Mantine
  and MUI show it in their own input's error slot, every other kit renders
  `data-adapttable-part="edit-cell-error"` with `role="alert"` and points the
  editor's `aria-describedby` at it. Escape clears it with the draft.

  Both levels may be async — "is this SKU real" is a request. The editor carries
  `aria-busy` while a check runs, and a newer draft supersedes an older check so a
  stale answer can never mark a value the reader has already changed. A column with
  no validator commits synchronously, exactly as before.

  Headless: `useEditValidation`, `CellValidator` / `RowValidator`,
  `resolveCommitValue`, and `editorValidationProps` / `editorBusyProps` from
  `@adapttable/core/adapter`. The unstyled and shadcn kits add an `editCellError`
  class hook.

- f06b849: Five more cell editors: boolean, date, datetime, time, multi-select

  `editor: "boolean"` renders a checkbox and commits `true` / `false` on the tick —
  a checkbox has one gesture, and a ticked box that changed nothing reads as a bug.
  `"date"`, `"datetime"` and `"time"` use the browser's own controls and commit the
  strings those controls hold (`"2026-08-13"`, `"2026-08-13T14:05"`, `"09:30"`); a
  column storing a `Date` seeds them from its local parts, because converting to an
  instant moves the day for most of the world. `{ type: "multi-select", options }`
  commits the array of chosen values and seeds itself from a stored array, so a
  host stores back exactly what it gave — an empty selection is `[]`, not `""`.

  Headless: `editorInputType`, `isBooleanEditor` / `isSelectEditor` /
  `isMultiSelectEditor`, `booleanDraft` / `isDraftChecked`, `formatMultiDraft` /
  `readMultiDraft`, and `NativeBooleanEditor` / `NativeMultiSelectEditor` with
  `commitBooleanDraft` / `multiDraftFromSelect` from `@adapttable/core/adapter`.

- 9ac9635: Full-width and separator rows via `extraRows`

  Host-injected slots splice into the body by `beforeRowId`. A separator is
  a rule; a full-width row is one spanning cell. Mobile cards keep the same
  slots. Nothing goes in the URL.

- 6e26b32: Facet counts exclude the facet's own filter

  Checklist counts describe what selecting a value would keep. Frontend
  computes them from `allSearchedRows`; a server that declares
  `supports.facets` returns the same map on the page.

- c14991d: Fill handle on the selection's corner

  Select cells with `cellNavigation` on and a small square appears on the bottom
  corner of the selection. Drag it and the values carry on — down, up or sideways
  — with the cells it would write highlighted before anything is committed. Two or
  more numbers a constant step apart continue the series; anything else repeats.
  Ctrl/Cmd+D fills the selection down from its top row and announces what it
  wrote.

  The edits arrive through `onCellEdit`, or `onCellFill` for the batch, so the
  handle appears as soon as a table can be edited and never when it cannot. All
  eight adapters, RTL included.

  Headless: `fillDirection`, `fillTargetRange`, `fillRangeEdits`,
  `cellFillHandler`, and `FillHandle` from `@adapttable/core/adapter`.

- 74a0544: AND/OR filter tree builder

  The filter panel now has a kit-agnostic builder — add condition, add
  group, AND/OR — over the versioned `ft` tree. Leaves show as chips;
  Clear all drops the tree. Labels land in all 17 locales.

- 9227de5: AND/OR filter tree engine

  A versioned `ft` URL param holds a nested `{ combinator, conditions }`
  tree. The frontend predicate evaluates it; a server that declares
  `supports.filterTree` receives the same tree on the query. The builder
  UI is a follow-up.

- 5bdb072: Public filter type registry

  `filterTypes` registers a custom type (widget, predicate, chips,
  serialization) or `registry.extend`s a built-in. Built-ins are the
  first consumers — no `switch (def.type)` remains in the engine.

- d3309cc: Find in table

  `findInTable` puts a find bar over the table on Ctrl/Cmd+F. It leaves every row
  where it is and walks the cells whose text contains the query — Enter forward,
  Shift+Enter back, Escape to close — marking each hit and taking focus to the one
  you are on, so the cell is scrolled into view, announced and selected.

  Matching reads what a cell shows, so a formatted date is found by its formatted
  text, and only the loaded rows are searched: a hit the table cannot take you to
  would be a lie. Hits are painted in the amber browsers use for their own find,
  overridable through `--adapttable-find-match` (or the `cellMatch` /
  `cellMatchCurrent` class hooks in `@adapttable/unstyled`, which the shadcn preset
  fills in).

  Every word is localizable in all seventeen locales. Headless: `findMatches`,
  `useFindInTable` and `FindBar` from `@adapttable/core/adapter`.

- b166133: Flex columns, bounds, and filling the container

  A column now takes `minWidth`, `maxWidth` and `flex` beside its `width`.
  `fitColumns` makes the columns share the container instead of overflowing it:
  columns with a width keep it, columns with a flex take that share, and the rest
  divide what remains — with a width the user dragged winning over all of it.

  Underneath is CSS the browser already knows — a fixed table layout with
  percentage widths — so nothing measures or reflows in JavaScript. The Ant Design
  adapter renders through antd's own `<Table>`, which sets its own layout mode;
  the per-column widths, bounds and shares still apply there.

  Headless: `columnFlexShares`, `columnSizeStyle` and `fittedTableStyle`.

- 62a788e: Control which groups are open, and keep it in a link

  `useGroupCollapseUrlState` puts the collapsed groups in the URL, so a shared
  link carries which groups were folded — part of what someone means when they
  send one. Keys are percent-encoded, so a label containing a comma cannot split
  the list, and the parameter disappears when everything is open again.

  The table's grouping bundle gains `expandAll()`, `collapseAll()` and
  `collapseToDepth(depth)` for a host's own buttons: depth `0` leaves only the
  outermost headers showing, `1` opens the first level inside them.

  The controlled pair remains `collapsedGroupIds` / `onCollapsedGroupIdsChange`,
  which now works unchanged through nested groups because each key carries the
  group's whole path.

- 51deb4b: Group footers

  `groupFooters` closes every group with a row carrying the same aggregates its
  header carries, so the totals read at the bottom of a long group as well as the
  top. A footer shows no chevron and no checkbox — the header owns both — nested
  groups each get their own innermost first, and a collapsed group shows none at
  all.

  `summaryRow` remains the grand total and, under grouping, totals the whole
  filtered set. On mobile the footer is a card of its own; exports are untouched,
  since a footer is chrome rather than a row.

  Captioned through `labels.groupTotal` in all seventeen locales, with
  `group-footer-row` / `group-footer-cell` parts and matching class hooks in
  `@adapttable/unstyled`.

- 9f9ed08: Page the groups, and the rows inside them

  `groupPageSize` shows a screenful of top-level groups and offers the rest;
  `groupRowPageSize` does the same for the rows inside each group. Each limit adds
  one row — "Show 42 more groups", "Show 8 more in this group" — that reveals the
  next page when clicked.

  Only the top level pages: a nested level is already inside a group the reader
  opened. On a server tier, where the rest of a group is not in the browser yet,
  `onGroupLoadMore(groupKey)` fires with the group that needs filling.

  Localized in all seventeen locales, with `group-more-row` / `group-more-cell` /
  `group-more` parts and `groupMoreRow` / `groupMoreCell` class hooks in
  `@adapttable/unstyled`.

- daaa7c0: Order and filter groups

  `groupSort` orders groups within their parent — `"label"`, `"label-desc"`,
  `"count"`, `"count-desc"`, or a comparator over `{ value, label, level,
groupBy, leafRows }`. To sort by an aggregate, compare the leaves the aggregate
  is computed from; comparing rendered aggregate cells would mean comparing
  ReactNodes, which is not an ordering.

  `groupFilter` keeps only the groups it answers true for, at every level, and a
  dropped group takes its leaves with it — so the counts and totals that remain
  describe what is on screen.

  Both apply to every level of a nested group. The pipeline is documented: row
  filters, then grouping, then `groupFilter`, then `groupSort`, with leaf order
  inside a group always the source's own.

- d256fe7: Header filter row

  `headerFilters` adds a compact per-column filter row under the header,
  bound to the same defs and extra bag as the panel. Desktop only; mobile
  cards keep the Filters button. Labels land in all 17 locales.

- 428e1ce: Tree children fetched when a branch is opened

  `hasChildren(row)` draws a chevron on a node whose children the browser has not
  fetched, and `onLoadChildren(row)` fills it when the reader opens it. The node
  opens immediately and shows it is working — `data-loading` and `aria-busy` on its
  chevron — so nobody is left clicking a control that appears to do nothing. One
  request per node however many times it is clicked; a rejection clears the flag
  and leaves the node closed and clickable, so the retry is the same gesture.

  Headless: `useLazyChildren`; the table's tree bundle carries `loadingIds` and
  `failedIds`.

- 61d20c9: Nested row grouping

  `groupBy` takes an ordered list — `groupBy={["team", "status"]}` — and each key
  nests inside the one before it. Every header describes its whole subtree: the
  count beside a team is all of its people, and `groupAggregates` totals the same
  set. Deeper levels indent by logical padding, so nesting mirrors in RTL.

  Each node collapses on its own, because a node's key carries its whole path:
  "Core > blocked" and "Platform > blocked" are different groups, and closing a
  parent hides its subtree in one step.

  The keys travel as one comma-separated value (`?groupBy=team,status`), so links
  and saved views built for a single key keep working; `onGroupByChange` now
  reports the keys as a list.

  Headless: `parseGroupBy`, `formatGroupBy`, and `groupIndentStyle` from
  `@adapttable/core/adapter`.

- a28a2de: A real table under a row

  `nestedTable` puts the same component the page uses inside a row's detail panel,
  instead of the blank slot `renderRowDetail` hands over: name the nested table
  after the row and mount the kit's own `<DataTable>` with the defaults given.

  ```tsx
  nestedTable={(row) => ({
    label: `Orders for ${row.name}`,
    table: (defaults) => (
      <DataTable {...defaults} data={row.orders} columns={orderColumns} rowKey={(o) => o.id} />
    ),
  })}
  ```

  Sorting, selection, keyboard navigation and accessibility come with it because it
  is the whole table. The defaults are the ones a table inside a row cannot do
  without — `urlSync: false`, no second search box, the parent's density and
  labels. Rows that return `undefined` fall back to `renderRowDetail` when one is
  set, so master/detail and nested tables live in the same table.

  Headless: `nestedTableDefaults` and `nestedTableDetail` from
  `@adapttable/core/adapter`; the region carries
  `data-adapttable-part="nested-table"`.

- 5af9a99: Paste a spreadsheet into the table with Ctrl/Cmd+V

  With `cellNavigation` on, Ctrl/Cmd+V parses the tab-separated text Excel, Google
  Sheets, Numbers and LibreOffice write — quoted tabs and newlines intact — and
  commits it through `onCellEdit`, the same channel inline editing uses. A table
  that can be edited can now be pasted into with nothing extra wired. Set
  `onCellPaste` to take the batch whole instead, and `onCellCut` to receive what
  Ctrl/Cmd+X covered.

  The clipboard's shape decides the destination: a 3×2 block pasted into one
  focused cell writes 3×2. Cells landing outside the loaded rows or the rendered
  columns are dropped, columns that are not `editable` are skipped, and every
  value goes through the column's `parseValue`. The outcome is announced in all
  seventeen locales.

  Headless: `readClipboardText`, `parseClipboardTable`, `pasteRangeEdits` and
  `cellPasteHandler`.

- e990107: Range selection reaches the pointer and whole columns. Drag across cells to
  select a block; click a column header to select that column — Ctrl/Cmd+click
  where the header already sorts, so sorting keeps the click it has always had.
  A column selection covers the loaded rows only, never rows the browser has not
  seen.

  The selection is also spoken: `labels.gridRangeSelection` announces the
  rectangle's edges and size when it changes, translated in all seventeen locales,
  and stays quiet for a single cell.

- b050673: Relative date filter tokens

  Date filters gain a Relative operator that stores `today` / `last:7` / …
  in the URL — never a resolved calendar day — and resolves the window at
  query time.

- 69c2338: Rich filter operators per datatype

  Text, number and date filters are operator-first. The comparison is stored
  as `f_<key>Op` so it survives the URL and Saved Views. Existing links
  without an operator keep their old meaning.

- 4e19a68: Row editing: one commit for the whole row

  `rowEditing` + `onRowEdit` change the commit unit from a cell to a row. Every
  editable field of a row opens together, holds its draft, and reaches the host as
  ONE patch of only what changed — the right unit for a row whose fields constrain
  each other, which cannot be edited a cell at a time without passing through
  states that are invalid on the way.

  Each row grows an Edit control; Save hands over the patch, Cancel throws the
  drafts away, and Enter and Escape do the same from any field. An untouched row
  reports nothing. One row is open at a time. The same editors, the same
  `parseValue`, the same per-column `editable` predicate, and the same behaviour on
  a mobile card.

  `onCellEdit` is not required: a table that only wants row-level commits leaves it
  out, and its cells stay display-only until a row is opened.

  Labels `editRow` and `saveRow` are translated in all seventeen locales. Parts:
  `row-edit-begin`, `row-edit-actions`, `row-edit-save`, `row-edit-cancel`.

  Headless: `useRowEditing`, with `RowEditCell`, `RowEditActions` and
  `rowEditControls` from `@adapttable/core/adapter`. Every kit's editor now takes
  its focus ref from the controller (`ctrl.focusRef`), so the table decides which
  field takes focus.

- 9bccc0b: Add, duplicate and delete rows

  Three handlers, three controls. `onAddRow` puts an Add row button in the
  toolbar; `onDuplicateRow` and `onDeleteRow` put Duplicate row and Delete row on
  every row, after your own `rowActions` so a delete stays last. They ride the
  actions column like any other row action — hideable and end-pinnable from the
  Columns menu, buttons on desktop and card buttons on mobile.

  A delete asks first, through the same confirmation dialog a `rowActions` entry
  uses; `confirmDeleteRow={false}` skips it.

  The table stores nothing. A row you add arrives through the source like every
  other row, so it is editable, filterable, sortable, grouped, counted and
  virtualized from the moment it lands.

  Labels `addRow`, `duplicateRow`, `deleteRow` and `deleteRowConfirm` are
  translated in all seventeen locales. Headless: `useRowMutations`.

- 670b772: Row pinning via sticky top and bottom sections

  `pinnedRowIds` / `onPinnedRowIdsChange` take `{ top, bottom }` id lists.
  Pinned rows leave the virtual window and stick above or below the scroll
  box; column pins still apply. Grouping and trees refuse it with a
  `devWarn`. Mobile cards get the actions and no sticky chrome. The lists
  round-trip in the URL (`rowPin`) and in saved views.

- 5392ae4: Row reordering via a reserved drag-handle column

  `onRowReorder(from, to, row)` is the write — dataset-relative indices, never
  a mutate (`applyRowReorder` for in-memory hosts). Keyboard is a grab: Space
  lifts, arrows move, Space drops, Escape cancels, each step announced.
  Grouping and trees refuse it with a `devWarn`. Mobile cards get up/down
  buttons. The column hides and start-pins from the Columns menu
  (`REORDER_COLUMN_KEY`).

- 3c1699e: Row and column spanning via a per-row cell list

  `getCellSpan` and `column.colSpan` / `column.rowSpan` emit one cell list
  per row; covered cells are omitted. Arrow keys skip them, CSV writes the
  origin once. Mobile cards ignore geometry. Nothing goes in the URL.

- df87e16: Conditional row styling and heights via `rowStyle` and `rowHeight`

  A function of the row sets inline style; a number or function sets height
  and the virtualizer's `estimateSize`. Mobile cards keep the same hooks.
  Nothing goes in the URL.

- f0cf1c0: Selection statistics

  `selectionStats` puts a strip under the table saying what the selected cells
  add up to: count, sum, average, min and max. The count covers every selected
  cell and the arithmetic covers the numeric ones, so a rectangle spanning a name
  and a budget still has a sum. Numbers are read the way an export reads them, so
  the total on screen matches the total a spreadsheet computes from the same
  cells.

  A single cell shows nothing. The strip is a status region, so the figures are
  read after the range announcement, and every word is localizable in all
  seventeen locales. Number formatting follows the table's `locale`.

  Headless: `selectionStats` and `SelectionStatsBar` from
  `@adapttable/core/adapter`.

- 2ab6c3a: Grouping on the server

  A source that declares `supports: { grouping: true }` now receives the grouping
  keys with every query — as an array, outermost first — and, with
  `supports: { aggregates: true }`, the `aggregates` it was asked for. Return
  `groups` on the source and the table renders them exactly as it renders local
  groups: same headers, collapsing, footers and selection.

  The counts and aggregates displayed are the server's, so a group of 4,000 whose
  response carried 20 rows says 4,000. A server can send counts only and fill each
  group's rows in when it opens.

  The response shape and a reference endpoint are documented in
  [row grouping](https://adapttable.dev/docs/row-grouping). Headless:
  `serverGroupEntries`, `QueryGroupRow`, `QueryGroupsPage`, `groupLeafCount`.

- 774cd87: Server-side tree data

  `supports: { tree: true }` on `useServerData` / `useQuerySource` sends the ids
  the reader has open as `query.expandedIds`, so the response can return the
  visible rows of the hierarchy — the roots plus the children of every open node.
  The table assembles the tree from what arrived, so nothing about the row model
  changes between tiers.

  Gated like every other capability: without the declaration the field is never
  sent, and development says so once instead of letting a server quietly ignore it.

- 8f55d33: Ctrl/Cmd+C copies the selected cell rectangle as tab-separated text — the format
  Excel, Google Sheets, Numbers and LibreOffice read — so it pastes into columns
  rather than one cell. Ctrl/Cmd+X copies and then calls `onCut(range)`; the table
  clears nothing itself, because a cut that emptied cells before the clipboard
  accepted them would lose the data.

  Values resolve exactly as an export's do, so a copy and a downloaded file agree.
  The outcome is announced through `labels.gridRangeCopied` and
  `gridRangeCopyFailed`, translated in all seventeen locales — the Clipboard API
  needs a secure context and can be refused, and a copy that silently did nothing
  is the thing worth avoiding.

  `clipboardRangeText` and `writeClipboardText` are the headless halves.

- e43e87c: Sparkline chart columns

  `@adapttable/core/sparkline` draws bar, line and area charts as inline
  SVG. The base bundle does not import it. Export writes the numbers.

- bc1b903: Tree data — hierarchical rows in all nine adapters

  Pass `getChildren(row)` for nested data, or `getParentId(row)` for a flat list
  with a parent column, and the table renders the hierarchy: one chevron per
  parent, one indent step per level, in the first column or the one `treeColumn`
  names. `expandedIds` / `onExpandedIdsChange` hand the open set to the host.
  Without either prop the table is the flat list it always was.

  This is a separate model from `groupBy`, deliberately: a group is derived from
  values and regroups when the reader changes the question, a tree is declared by
  the data and holds its shape through a sort.

  Mobile cards keep the hierarchy — each card steps in by its depth and carries
  the same chevron. A tree windows through the same virtualizer a grouped model
  does, so 50,000 hierarchical rows render about 20 of them; the benchmark suite
  records the scenario.

  Headless: `buildTreeEntries`, `useTreeExpansion`, `filterTreeRows`,
  `treeColumnKey`, `treeIndentStyle`, `treeCardStyle`, `bodyRowEntries`, and
  `TreeCell` / `TreeToggle` from `@adapttable/core/adapter`. The unstyled and
  shadcn kits add `treeCell`, `treeToggle` and `treeSpacer` class hooks.

- 24a7199: Undo and redo for edits

  `editHistory` remembers edits so Ctrl/Cmd+Z can take them back, with
  Ctrl/Cmd+Shift+Z and Ctrl+Y to put them forward again. One gesture is one entry:
  a paste of two hundred cells undoes in a single press, as does a fill.

  An undo commits the previous value back through `onCellEdit`, the same call the
  original edit made, so validation, mutations and optimistic updates all run on
  the way back exactly as they ran on the way out — the table still never writes
  to data it does not own. Fifty gestures are kept by default; pass
  `{ depth: 200 }` for more, and `table.editHistory` exposes `undo`, `redo`,
  `canUndo`, `canRedo` and `clear` for your own buttons.

  Announced in all seventeen locales.

- 8cc2690: Row detail works under virtualization

  A table cannot nest a detail panel inside the row it belongs to, so the two are
  separate elements — and a window that measured the row alone reported 56px for
  something 300px tall, which is why `renderRowDetail` carried a "not recommended
  with `virtualize`" warning.

  The window now measures the pair. An open panel reports its real height, one
  that grows later corrects itself, and the warning is gone.

  Headless: `useRowPairMeasurer` from `@adapttable/core/adapter`.

### Patch Changes

- 424bdbc: A fill commits after the drag ends, not during a render

  The fill handle's release ran its commit inside a state updater, which React
  executes during render — it warned in development and ran the work twice under
  StrictMode. The release now reads where the drag reached and commits after it,
  so a fill writes its cells exactly once.

- b321249: Grouped rows carry their cells

  A grouped body renders `grouping.entries`, a list of its own — so its leaves now
  have body cells built for them, and a grouped table draws its rows whatever the
  window is showing.

## 2.2.0

### Minor Changes

- 6cdc2dd: A per-group subtotal now renders in its own column's cell, so it sits under the
  column it totals and inherits that column's alignment. It used to share one
  spanning cell with the group label and settle at the row's end — on a table wide
  enough to scroll, past the right edge of what the user could see.

  Mobile cards show the same numbers captioned by their column, since a card has
  no columns to align to.

  `groupRowLayout` and `groupAggregateEntries` place them, for a custom group
  header that should match.

- 5a6f7d9: Cell range selection. Hold Shift with any movement key, or shift-click a cell,
  and the selection extends from where it began; a plain move collapses it back to
  one cell.

  A range is two corners — the anchor where it started and the head where it
  reaches — not a list of cells. That is why Shift+Down twice then Shift+Up
  shrinks the range rather than starting a new one upward, and why a 50,000-cell
  selection costs two numbers.

  Selected cells carry `data-cell-selected` for styling, and `aria-selected` only
  once a real rectangle exists — marking every focused cell as selected would tell
  a screen reader the table is in selection mode when the user has merely arrowed
  around. `onRangeChange` reports every change and `gridFocus.range` holds the
  current rectangle.

- 007d9d9: Export scopes, per-column export values, and export lifecycle hooks.

  `exportCsv` now chooses its rows with `scope` (`"page"`, `"all"`, or
  `"selected"` — ticked rows are found across pages, not just the visible one)
  and its fields with `columns` (`"visible"`, `"all"`, or an explicit key list in
  file order).

  A column can give the file a different value than the screen through
  `exportValue`, so a cell reading `"$1,240.00"` exports the number a spreadsheet
  can actually sum.

  `onBeforeExport` runs once the rows and columns are resolved and before
  anything is written — return `false` to cancel or `{ filename }` to name the
  file from the data — and `onAfterExport` receives the text that was written.

  Defaults are unchanged: without any of these, the button produces exactly the
  file it did before.

- 453ba05: Cursor pagination on the server tier. Pass `nextCursor` from your API response
  and declare `supports: { cursor: true }`, and the table pages by token instead
  of offset — so rows inserted or deleted while someone reads never duplicate or
  skip an entry. Paging back replays the tokens already issued; a new sort,
  filter or search returns to the first page. Sources that do not declare the
  capability send no `cursor` and are unchanged.
- 4b0e572: `resolveMobileLabel` from `@adapttable/core/adapter` resolves a mobile card
  field's caption — an explicit `mobileLabel`, then a text `header`, then the
  column's key, with `mobileLabel: ""` meaning no caption at all. Every adapter's
  card layout now reads it from there, so a custom card can match them exactly.
- 33e249b: Keyboard cell navigation. Set `cellNavigation` and the table becomes one tab
  stop whose interior is reachable by arrow keys, Home/End, Ctrl+Home/End and
  PageUp/PageDown, with `role="grid"` and a live region announcing the column, the
  cell's text and the absolute position.

  The ARIA indices are dataset-absolute, so a virtualized table rendering 24 rows
  of 100,000 reports row 40,002 rather than row 3 of 24 — and Ctrl+End reaches a
  cell the virtualizer has not mounted by scrolling it into existence first.

  Edges stop rather than wrap, the arrows swap under RTL, and Enter/F2 open the
  editor through the existing editing gate. The position phrase is localizable via
  `labels.gridCellPosition` and ships translated in all seventeen locales.

  Off means absent: with the prop omitted there is no role change, no `tabIndex`,
  no key handler and no live region — asserted as byte-identical markup in every
  adapter.

- 58933b0: Row patches: `applyRowPatches` with `insertRow`, `updateRow`, `upsertRow` and
  `removeRow` apply changes to the rows you already hold, so a save or a pushed
  update does not need a refetch. Untouched rows keep their object identity, and
  a patch that changes nothing returns the very same array — so per-row memos
  stay valid, selection and expansion survive, and a no-op does not re-render.
- 4c5de79: Computed columns. `computed({ key, deps, value, format })` declares a derived
  column once and wires display, sorting, filtering and export from it — so a
  total rendered as `"$1,240.00"` still sorts and exports as `1240` instead of
  sorting as text. The value is cached per row and recomputed only when a
  declared dependency changes.
- b0681ed: Query cache keys: `tableQueryKey` and `tableQueryBaseKey` turn the emitted
  `TableQuery` into stable keys for TanStack Query or SWR. The base key covers
  which rows a view shows, the full key adds page and cursor, and the full key
  starts with the base one — so invalidating the base key refetches every page of
  a view and nothing else. Neither library becomes a dependency.
- 265a58f: The server query gains optional fields for grouping, aggregates, nested filter
  trees, facet counts and cursor pagination, and a `supports` option for
  declaring which of them an endpoint can answer.

  Declare nothing and nothing changes — the query arrives with exactly the fields
  it always has. Declare a capability and its field starts arriving; ask for one
  the source has not declared and the field is omitted rather than sent and
  ignored, with a development warning naming what would unlock it.

- fc6e9cf: The export button names the format it produces. With the spreadsheet writer it
  reads "Export XLSX", and a custom writer calling itself `tsv` gets "Export TSV" —
  from a new `labels.exportFile(format)`, translated in all seventeen locales.

  CSV is untouched: it still reads `labels.exportCsv`, so its existing
  translations, and any wording a host overrode, stand exactly as they were.

- 2e3a6ce: `ColumnDef.formatValue` and `columnText(column, row)` give a cell as plain text
  for the contexts that cannot render JSX — screen-reader announcements,
  `aria-label`, tooltips, the clipboard. `accessor` returns a `ReactNode`, so a
  badge or an avatar cell had no readable form at all.

  Text is always available: it resolves `formatValue` → `exportValue` →
  `sortValue` → `accessor` when that yields a primitive → the key's data path. A
  column that renders its own cell never falls back to the data path, because a
  column with `accessor: () => null` shows an empty cell and announcing its
  underlying value would name something the user cannot see.

- d3568ea: A host-handled export now shows each kit's own loading affordance instead of a
  greyed-out button — Mantine's, MUI's, Chakra's and Ant Design's loading buttons,
  Radix's and Base UI's spinners, and a styleable `exportSpinner` element in the
  unstyled and shadcn presets.

  The outcome is announced. A download is silent and a failed one is silent in the
  same way, so a polite live region beside the button reads `labels.exportDone` or
  `labels.exportFailed`, translated in all seventeen locales. `useExportHandler`
  also returns `exportStatus` — `"idle"`, `"busy"`, `"done"` or `"failed"` — for a
  toolbar that wants to show more.

- 108b6c4: Per-column `parseValue` turns an edited draft into the value committed to
  `onCellEdit`, so a currency column can display `"$1,240.00"`, seed its editor
  with `"1240"`, and commit the number `1240`. It receives the draft as typed
  plus the row, and replaces the editor's built-in parsing rather than layering
  on it. Columns without one behave exactly as before.
- 21c680f: Spreadsheet export and a range scope. `import { xlsxWriter } from
"@adapttable/core/xlsx"` and pass it as `exportCsv={{ writer: xlsxWriter() }}`
  to download a real `.xlsx`: numbers and booleans stay typed so a spreadsheet can
  sum them, text that looks numeric stays text so a postal code of `01730` is not
  `1730`, and no dependency is added. It is a separate entry point, so a table
  exporting CSV ships none of it.

  `scope: "range"` exports the highlighted cell rectangle from `cellNavigation`.
  The rectangle names its own columns, and with nothing selected the current page
  is exported instead.

  Every scope works with every format: rows and columns are resolved once, and a
  writer turns the result into bytes. `csvWriter`, `buildExportTable`,
  `matrixToCsv` and `downloadExportFile` are the pieces, `ExportWriter` the type
  to implement for a format of your own, and a backend `request` now receives
  `format` alongside the query.

- 8507bba: Server-side export. `exportCsv.request` hands the user's current view — search,
  filters, sort, paging and the chosen scope — to your backend instead of
  building the file in the browser, which stops being viable once the rows no
  longer fit in a tab. Return a promise and the Export button disables itself
  with `aria-busy` until it settles, so the same export cannot be started twice.

  Also fixes `scope: "selected"` and `columns: "all"` in the Ant Design and
  unstyled adapters, which built their export handler without the table's
  selection and so silently fell back to the current page.

- 65a8949: `aggregate()` builds a `summaryRow` or `groupAggregates` mapper from a
  declaration instead of a hand-written function: `aggregate({ budget: "sum" })`.
  Built in are `sum`, `avg`, `count`, `min` and `max`, and any function of your
  own is accepted for the rest.

  Values resolve through a column's `sortValue` when columns are passed, so a
  formatted cell still aggregates on its underlying number. Missing values are
  skipped rather than counted as zero, and while a sum of nothing is `0`, an
  average of nothing is `undefined`.

  The mapper props are unchanged and still take a plain function.

## 2.1.2

### Patch Changes

- f121a41: `urlSync={false}` now really stops URL writes, and a lone table no longer warns
  about itself.

  `useResolvedAdapter` resolved an explicitly passed adapter before it checked
  whether the hook was syncing, so `enabled: false` was ignored whenever a caller
  supplied an adapter. Two things followed:

  - A hook told not to sync still wrote through the caller's adapter — with a
    router adapter that meant `urlSync={false}` state landing in the real address
    bar.
  - A table mounts both data tiers on one adapter and disables the inactive one.
    Both tiers therefore claimed the same URL namespace, and every single table
    logged the duplicate-namespace warning about itself. No prop could silence
    it: `urlKey` renamed both sides equally, and the warning that exists to report
    a real two-table collision could not be told apart from the false positive.

  `enabled` is now checked first and beats an explicit adapter, so a disabled hook
  always resolves to its own memory store. The genuine collision — two syncing
  tables sharing a namespace — still warns.

  The table shells that pre-resolve a URL backend no longer forward `urlSync` to
  the tier hooks as well: the choice is already expressed by which adapter they
  resolved, and applying it twice would route the active tier to a private store
  that the saved-views menu could not read.

## 2.1.1

### Patch Changes

- 6934219: The automatic mobile card layout leads each package's Features list, with
  links to the live mobile demo and the responsive-table guide. Docs only —
  no runtime changes.

## 2.1.0

### Minor Changes

- 4b4baa5: The saved-views menu behaves the same in every adapter.

  Two behaviours were split across kits and are now uniform: **applying a view
  closes the panel** (mantine, chakra, radix and base-ui kept it open), and the
  panel no longer repeats the trigger's "Saved views" label as an inner title
  (those same four printed it twice). Saving still clears the field and keeps
  the panel open, so several views can be captured in one sitting. chakra, radix
  and base-ui move to controlled popovers, which is what let their panels ignore
  the close.

  `@adapttable/unstyled` adds `viewsRow` and `viewsSaveRow` class hooks with
  matching `data-adapttable-part` names — its two panel rows carried neither, so
  their spacing could not be styled at all — plus a structural gap so they are
  not flush with no classes set. In the `@adapttable/shadcn` preset the name
  field now takes the row's free space, so the save button no longer overflows
  the panel.

- 4b4baa5: The toolbar reads **Filters · Saved views · Columns · Export CSV** in every
  adapter.

  `ToolbarChromeProps` gains a `savedViewsMenu` slot beside `columnMenu`, so the
  menu has one named place to mount. Previously core offered no slot for it and
  each adapter improvised: four declared the same local prop, mantine passed it
  inside the `columnMenu` slot, and mui injected it into the caller's `toolbar` —
  so a custom `toolbar` no longer has the saved-views node mixed into it.

  The button moves for antd, mui, mantine and the unstyled/shadcn pair. An
  order test now runs in each adapter.

## 2.0.0

### Major Changes

- 7382e6a: AdaptTable 2.0.0 — a truth-and-consistency major. Every documented behavior
  now works as written, the same word means the same thing across all eight
  adapters, and the silent traps became loud. Full guide:
  [Migrating from v1](https://orwa-mahmoud.github.io/adapttable/migrate-from-v1/).

  ### BREAKING CHANGES
  - **v1 names are removed, not aliased** — the compiler surfaces every rename:

    | v1                                         | v2                                                |
    | ------------------------------------------ | ------------------------------------------------- |
    | `useBackendData` / `UseBackendDataOptions` | `useQuerySource` / `UseQuerySourceOptions`        |
    | `enabled` / `adapter` (URL hooks)          | `urlSync` / `urlAdapter`                          |
    | `defaultLayout`                            | `defaultColumnLayout`                             |
    | `selected` / `onChange` (`useSelection`)   | `selectedIds` / `onSelectionChange`               |
    | `collapsedIds` / `onCollapsedIdsChange`    | `collapsedGroupIds` / `onCollapsedGroupIdsChange` |
    | `customToolbar`                            | `toolbar`                                         |
    | `PaginatedResponse.items` / `.hasNext`     | `.rows` / `.hasNextPage`                          |
    | `SortState`                                | `SortLevel`                                       |
    | `hideSearch`                               | `searchable` (positive polarity, default `true`)  |
    | `isMobile` prop                            | `forceMobile`                                     |
    | `labels.applyFilters`                      | `labels.filtersDone`                              |
    | Chakra `colorScheme`                       | `accentColor`                                     |
    | `SavedViewsMenuLabels`                     | `SavedViewsLabels`                                |
    | `classNames.rowsPerPageSelect`             | `classNames.rowsPerPage`                          |
    | `classNames.pageButton`                    | `pagePrev` / `pageNext` / `pageNumber`            |
    | antd `virtualHeight` / `virtualWidth`      | removed — bound the scroller with `maxHeight`     |
    | `PageSelector` returning `{ items }`       | `{ rows }`                                        |
    | `GroupCollapseState.collapsedIds`          | `collapsedGroupIds`                               |
    | `useDataTable` option `isMobile`           | `forceMobile`                                     |
    | unstyled `emptyState` / `loadingState`     | `slots.empty` / `slots.skeleton`                  |

    ```tsx
    // before (v1)
    const source = useBackendData({ usePaginatedQuery, enabled: false });
    <DataTable source={source} hideSearch isMobile customToolbar={<Extra />} />;

    // after (v2)
    const source = useQuerySource({ usePaginatedQuery, urlSync: false });
    <DataTable
      source={source}
      searchable={false}
      forceMobile
      toolbar={<Extra />}
    />;
    ```

  - **One source-flag contract.** `isLoading` is
    first-load only; `isFetching` is any in-flight request;
    `hasNextPage` / `fetchNextPage` are infinite-append only; `refetch`
    really re-runs. The `onQueryChange` tier now **appends** on
    `fetchNextPage` instead of replacing the page, and resolves
    `paginationMode: "auto"` like the other tiers (mobile becomes infinite
    cards — pass `paginationMode="paged"` for the v1 behavior).

    ```tsx
    // before (v1): mobile server tables stayed paged, fetchNextPage replaced rows
    <DataTable data={rows} total={total} onQueryChange={load} />
    // after (v2): auto resolves to infinite cards on mobile; append accumulates
    <DataTable data={rows} total={total} onQueryChange={load} paginationMode="paged" />
    ```

  - **`onGroupByChange` / `onClearFilters` are observers.** The table always
    performs the change itself, then notifies; take full control via
    `source.setGroupBy` / `source.clearExtras`.
  - **Query params are namespaced.** Filter values reach query hooks under
    `params.filters` instead of spread at the top level, and `baseParams`
    never override live state.
  - **Grouped tables render the full filtered set** — footer count,
    select-all scope and page-scope CSV all describe what is on screen; the
    rows-per-page control hides while grouped.
  - **`defaultConfirm` fails safe**: with no dialog available (SSR,
    webviews) destructive actions are now DENIED instead of auto-approved.
  - **CSV export neutralises formula-prefixed cells by default**
    (`escapeFormulas: false` opts out) and always exports the full
    exportable column set regardless of viewport.
  - **An explicit `hideOnMobile: true` always wins** over the mobile
    identity anchor.
  - **Peer floors are truthful**: Chakra `^3.13`, MUI `^6`, Mantine `^7.2`,
    antd `^6`, Radix Themes `^3` — and React 18 works again (v1.2
    accidentally required 19.2; CI now proves 18.3 / 19.0 / 19.2).
  - **~30 internal plumbing exports were removed from `@adapttable/core`**
    (editing/grouping keyboard micro-steps, internal constants, layout math
    helpers). Everything the adapters use remains public and documented.
  - **The adapter-builder tier ships from `@adapttable/core/adapter`.**
    `useDataTableShell`, the render prelude, chrome prop bundles, pinning
    and pager math, keyed virtualization and the inline icons moved to the
    new entry point; `@adapttable/core` keeps the app-facing API. Same
    package, same semver promise — update imports if you consumed these.

  ### Features
  - Explicit `mode` prop: `mode="server"` requires `onQueryChange` at
    compile time; `mode="frontend"` makes it a pure notification.
  - `defaults`, `searchDebounceMs`, `paginationMode` and `error` are real
    component props on every batteries-included `<DataTable>`.
  - The headless tier renders real tables: `useDataTable` resolves bare-key
    columns, `getRowKey` / `getCellContent` cover keys and cell rendering
    without casts, and `getRowProps` is spread-clean.
  - Styling surface is 1:1 — all 127 `classNames` keys map to rendered
    `data-adapttable-part` attributes (enforced by tests); the shadcn preset
    styles every part; MUI and antd gained structural `classNames`.
  - Accessibility: value-named editable cells, focus-restoring menus and
    drawers, roving tab stops on clickable rows, keyboard multi-sort on
    antd, live-region bulk announcements, `aria-current` pagers.
  - i18n: one locale-resolution algorithm for labels and per-column `i18n`
    paths (`ar_EG` ≡ `AR-eg`), count-aware plurals, `labels.removeFilter`,
    script-based RTL list.
  - Packaging: `"use client"` banners in every hook-bearing build, LICENSE
    in every tarball, CLI CJS entry, `adapttable init` usage text on bare
    invocation.
  - The docs now cover the complete export surface of all eleven packages,
    and a gate script keeps it that way.

  ### Fixes
  - Server-tier infinite scroll no longer double-renders rows delivered
    during an in-flight window.
  - `clearAll` clears the multi-sort chain.
  - Persisted column layout and saved views hydrate after mount — no SSR
    hydration mismatch; blocked storage is tolerated.
  - `virtualize` on a paged desktop table dev-warns instead of silently
    doing nothing; `editable` without `onCellEdit` dev-warns too.
  - Plural forms corrected in es / it / pt / he / ru / ur locales; Hausa
    removed from and Assyrian Neo-Aramaic, Western Punjabi and South
    Azerbaijani added to the RTL list.

## 2.0.0-rc.0

### Major Changes

- 7382e6a: AdaptTable 2.0.0 — a truth-and-consistency major. Every documented behavior
  now works as written, the same word means the same thing across all eight
  adapters, and the silent traps became loud. Full guide:
  [Migrating from v1](https://orwa-mahmoud.github.io/adapttable/migrate-from-v1/).

  ### BREAKING CHANGES
  - **v1 names are removed, not aliased** — the compiler surfaces every rename:

    | v1                                         | v2                                                |
    | ------------------------------------------ | ------------------------------------------------- |
    | `useBackendData` / `UseBackendDataOptions` | `useQuerySource` / `UseQuerySourceOptions`        |
    | `enabled` / `adapter` (URL hooks)          | `urlSync` / `urlAdapter`                          |
    | `defaultLayout`                            | `defaultColumnLayout`                             |
    | `selected` / `onChange` (`useSelection`)   | `selectedIds` / `onSelectionChange`               |
    | `collapsedIds` / `onCollapsedIdsChange`    | `collapsedGroupIds` / `onCollapsedGroupIdsChange` |
    | `customToolbar`                            | `toolbar`                                         |
    | `PaginatedResponse.items` / `.hasNext`     | `.rows` / `.hasNextPage`                          |
    | `SortState`                                | `SortLevel`                                       |
    | `hideSearch`                               | `searchable` (positive polarity, default `true`)  |
    | `isMobile` prop                            | `forceMobile`                                     |
    | `labels.applyFilters`                      | `labels.filtersDone`                              |
    | Chakra `colorScheme`                       | `accentColor`                                     |
    | `SavedViewsMenuLabels`                     | `SavedViewsLabels`                                |
    | `classNames.rowsPerPageSelect`             | `classNames.rowsPerPage`                          |
    | `classNames.pageButton`                    | `pagePrev` / `pageNext` / `pageNumber`            |
    | antd `virtualHeight` / `virtualWidth`      | removed — bound the scroller with `maxHeight`     |
    | `PageSelector` returning `{ items }`       | `{ rows }`                                        |
    | `GroupCollapseState.collapsedIds`          | `collapsedGroupIds`                               |
    | `useDataTable` option `isMobile`           | `forceMobile`                                     |
    | unstyled `emptyState` / `loadingState`     | `slots.empty` / `slots.skeleton`                  |

    ```tsx
    // before (v1)
    const source = useBackendData({ usePaginatedQuery, enabled: false });
    <DataTable source={source} hideSearch isMobile customToolbar={<Extra />} />;

    // after (v2)
    const source = useQuerySource({ usePaginatedQuery, urlSync: false });
    <DataTable
      source={source}
      searchable={false}
      forceMobile
      toolbar={<Extra />}
    />;
    ```

  - **One source-flag contract.** `isLoading` is
    first-load only; `isFetching` is any in-flight request;
    `hasNextPage` / `fetchNextPage` are infinite-append only; `refetch`
    really re-runs. The `onQueryChange` tier now **appends** on
    `fetchNextPage` instead of replacing the page, and resolves
    `paginationMode: "auto"` like the other tiers (mobile becomes infinite
    cards — pass `paginationMode="paged"` for the v1 behavior).

    ```tsx
    // before (v1): mobile server tables stayed paged, fetchNextPage replaced rows
    <DataTable data={rows} total={total} onQueryChange={load} />
    // after (v2): auto resolves to infinite cards on mobile; append accumulates
    <DataTable data={rows} total={total} onQueryChange={load} paginationMode="paged" />
    ```

  - **`onGroupByChange` / `onClearFilters` are observers.** The table always
    performs the change itself, then notifies; take full control via
    `source.setGroupBy` / `source.clearExtras`.
  - **Query params are namespaced.** Filter values reach query hooks under
    `params.filters` instead of spread at the top level, and `baseParams`
    never override live state.
  - **Grouped tables render the full filtered set** — footer count,
    select-all scope and page-scope CSV all describe what is on screen; the
    rows-per-page control hides while grouped.
  - **`defaultConfirm` fails safe**: with no dialog available (SSR,
    webviews) destructive actions are now DENIED instead of auto-approved.
  - **CSV export neutralises formula-prefixed cells by default**
    (`escapeFormulas: false` opts out) and always exports the full
    exportable column set regardless of viewport.
  - **An explicit `hideOnMobile: true` always wins** over the mobile
    identity anchor.
  - **Peer floors are truthful**: Chakra `^3.13`, MUI `^6`, Mantine `^7.2`,
    antd `^6`, Radix Themes `^3` — and React 18 works again (v1.2
    accidentally required 19.2; CI now proves 18.3 / 19.0 / 19.2).
  - **~30 internal plumbing exports were removed from `@adapttable/core`**
    (editing/grouping keyboard micro-steps, internal constants, layout math
    helpers). Everything the adapters use remains public and documented.
  - **The adapter-builder tier ships from `@adapttable/core/adapter`.**
    `useDataTableShell`, the render prelude, chrome prop bundles, pinning
    and pager math, keyed virtualization and the inline icons moved to the
    new entry point; `@adapttable/core` keeps the app-facing API. Same
    package, same semver promise — update imports if you consumed these.

  ### Features
  - Explicit `mode` prop: `mode="server"` requires `onQueryChange` at
    compile time; `mode="frontend"` makes it a pure notification.
  - `defaults`, `searchDebounceMs`, `paginationMode` and `error` are real
    component props on every batteries-included `<DataTable>`.
  - The headless tier renders real tables: `useDataTable` resolves bare-key
    columns, `getRowKey` / `getCellContent` cover keys and cell rendering
    without casts, and `getRowProps` is spread-clean.
  - Styling surface is 1:1 — all 127 `classNames` keys map to rendered
    `data-adapttable-part` attributes (enforced by tests); the shadcn preset
    styles every part; MUI and antd gained structural `classNames`.
  - Accessibility: value-named editable cells, focus-restoring menus and
    drawers, roving tab stops on clickable rows, keyboard multi-sort on
    antd, live-region bulk announcements, `aria-current` pagers.
  - i18n: one locale-resolution algorithm for labels and per-column `i18n`
    paths (`ar_EG` ≡ `AR-eg`), count-aware plurals, `labels.removeFilter`,
    script-based RTL list.
  - Packaging: `"use client"` banners in every hook-bearing build, LICENSE
    in every tarball, CLI CJS entry, `adapttable init` usage text on bare
    invocation.
  - The docs now cover the complete export surface of all eleven packages,
    and a gate script keeps it that way.

  ### Fixes
  - Server-tier infinite scroll no longer double-renders rows delivered
    during an in-flight window.
  - `clearAll` clears the multi-sort chain.
  - Persisted column layout and saved views hydrate after mount — no SSR
    hydration mismatch; blocked storage is tolerated.
  - `virtualize` on a paged desktop table dev-warns instead of silently
    doing nothing; `editable` without `onCellEdit` dev-warns too.
  - Plural forms corrected in es / it / pt / he / ru / ur locales; Hausa
    removed from and Assyrian Neo-Aramaic, Western Punjabi and South
    Azerbaijani added to the RTL list.

## 1.2.3

### Patch Changes

- a7e51ba: Depend on sibling packages by caret range instead of an exact pin.

  Adapters declared `workspace:*`, which publishes as an exact version — `@adapttable/mantine@1.2.2` required precisely `@adapttable/core@1.2.2`. Installing an adapter alongside `@adapttable/core` therefore produced **two copies of core**:

  ```
  node_modules/@adapttable/core                                  1.2.2
  node_modules/@adapttable/mantine/node_modules/@adapttable/core 1.2.1
  ```

  Most of core is per-instance state, so a second copy is mainly waste — but the URL-namespace registry is module-level, so two copies means two registries, and two tables that do not set an explicit `urlKey` can claim the same namespace and overwrite each other's URL state.

  The exact pin also forced all eight adapters to republish on every core patch, even when nothing about them changed.

  `workspace:^` publishes as `^1.2.2`: the resolver keeps one copy, and a future core patch releases core alone. This release ships that range into every adapter, which is why all of them are included here — it is the last time a core change requires them.

- a7e51ba: Give these three package pages a Features section and a clip per feature.

  The eight adapters listed their features; `core`, `cli` and `i18n` listed none, so
  their npm pages described the packages without ever saying what they do. Each now
  carries a Features section written for what it actually is — the headless engine, the
  scaffolder, the locale sets — plus clips cut from the cross-kit tour (`core`, `cli`)
  and from the Arabic recording (`i18n`, where every feature is shown running RTL).

## 1.2.2

### Patch Changes

- feed13d: Fix the broken hero image on every npm package page, and add a clip per feature.

  npm renders README images through GitHub's camo proxy, which refuses anything
  over 5 MB. Every demo GIF was 5.2–8.7 MB, so camo returned `Content length
exceeded` and each package page showed a broken image instead of the table.

  The clips are now cut per feature — row grouping, cell editing, filtering,
  column management and RTL — cropped to the table at native resolution rather
  than downscaling the whole page. Each is 232 KB–2.3 MB, and each is sharper
  than the 8 MB version it replaces, because a shorter clip spends its budget on
  pixels instead of length.

## 1.2.1

### Patch Changes

- b535c41: Fix inline editing on grouped rows outside the current page slice. The editing
  guard validated the active cell against the page slice while the grouped body
  renders the full filtered set, so only each group's first rows accepted edits.
  The guard and Tab-advance now follow the rendered leaf set via the new
  `chrome.editingRows`.
- b77bcdc: Point each README's demo image at the live demo instead of a raw `.mp4` file,
  and deep-link it to that package's own adapter (`/demo/?kit=mui`,
  `?kit=radix`, …) now that the kit selector is URL-addressable. Clicking the
  image lands on a table you can actually use rather than a video download.
- a719db6: List inline cell editing and row grouping in each README's feature links. Both
  shipped in 1.2.0 but the package pages never mentioned them, so anyone reading
  on npm had no way to learn they exist.

## 1.2.0

### Minor Changes

- e36b3ee: Add an opt-in `exportCsv` toolbar button on every adapter. Exports the visible columns in display order for the current page (or the full filtered set with `scope: "all"`). New `exportCsv` label key in core defaults and all i18n locales.
- c402908: Add opt-in inline cell editing. Pass `onCellEdit` to enable; mark columns with `editable` / `editor` / `editValue`. Kit-native text, number, and select editors on every adapter (desktop + mobile). New `editCell` label in core defaults and all i18n locales. Without `onCellEdit`, editing stays fully dormant.
- 4546dcd: Add opt-in single-level row grouping. Pass `groupBy` to group by one column (frontend tier only; server sources devWarn and ignore). Optional `groupAggregates` shares the `summaryRow` mapper signature for per-group subtotals. Expand/collapse group headers on every adapter (desktop + mobile), with tri-state group selection when checkboxes are on. New `expandGroup`, `collapseGroup`, and `groupCount` labels in core defaults and all i18n locales. Without `groupBy`, grouping stays fully dormant.

## 1.1.2

### Patch Changes

- e909bf7: Use an animated GIF for the core tour on npm READMEs (click through to mp4), matching the adapter package demos.

## 1.1.1

## 1.1.0

### Minor Changes

- 6c7030b: Bring the whole adapter set to feature parity.

  - **Entrance animation on every adapter.** The opt-in `animate` mount stagger —
    a dependency-free row/card entrance that honours `prefers-reduced-motion` —
    now works on MUI, Chakra, Ant Design, Radix, shadcn/ui and unstyled, not just
    Mantine. `useMountStagger` moved into `@adapttable/core`; the existing
    `@adapttable/mantine` import path is unchanged.
  - **Ant Design mobile-card windowing.** antd already virtualized desktop rows
    through its native table; under `virtualize` its mobile card list now windows
    through the shared engine as well, like every other adapter.
  - **Popover keyboard a11y fix (MUI, Chakra, Ant Design).** Pressing Escape in
    the filter popover now hands focus back to the Filters trigger instead of
    stranding keyboard users, matching the Mantine/Radix/unstyled behaviour and
    the documented overlay contract.
  - Docs and README polish: the `ColumnDef` `filter` JSDoc is attached to the
    right field, and each package README gains a "Try in StackBlitz" link (with
    migration guides where a source library exists); the Chakra README now
    correctly targets v3.

## 1.0.0

### Major Changes

- a94745e: AdaptTable 1.0 — the public API is now stable under semantic versioning.

  This release freezes the committed-stable surface: the `@adapttable/core` engine
  (source builders, `useDataTable` and its prop-getters, the core types, and the
  URL-state hooks), every adapter's `<DataTable>` props and extension points
  (`slots`, `classNames`, `toolbar`, `confirm`), and the `@adapttable/i18n` locale
  presets. From this release on, breaking changes to that surface ship only in a
  major version. There are no runtime behavior changes — this marks the stability
  commitment. `@adapttable/cli` is a scaffolding tool and keeps its own cadence.

## 0.3.3

### Patch Changes

- 761be36: Internal de-duplication: hoist the logic the Chakra and Radix adapters shared
  verbatim into `@adapttable/core` — the `<DataTable>` orchestration
  (`useDataTableShell`), the auto-filter range-widget logic, and the sticky
  cell-style / row-memo helpers. Each adapter now renders only its own kit's
  controls over the shared state. No behaviour, markup, or public-API change for
  consumers; core stays headless (zero UI-kit imports).

## 0.3.2

### Patch Changes

- 682d3b7: Road-to-1.0 prep: document the versioning & stability contract, mark the
  `mergeProps`/`Props` prop-getter plumbing as `@internal` (consumers use the
  `useDataTable` prop-getters, not the merge helper), add a `smoke-dist`
  post-build check that asserts every advertised `exports`/`main`/`module`/`types`
  target is actually emitted, and harden `getPath`/`humanizeKey` to tolerate an
  empty/undefined key so a transiently-malformed column key can never crash a
  render. No behaviour changes; no breaking changes.

## 0.3.1

### Patch Changes

- 6ab1391: docs: every package README now leads with a click-to-play demo — a poster (with
  a play button) that links to an mp4 of the table in action — replacing the
  autoplaying GIF. Republishing so the new READMEs land on npm.

## 0.3.0

### Minor Changes

- a90a2c2: Logical column pinning, so pinning stays correct under RTL.

  **Breaking.** Pinned-side values are now `"start"` / `"end"` (were `"left"` /
  `"right"`) — this is the public `pinned` layout value and the `colPin` URL token
  (e.g. `colPin=name:start`); pre-existing `left`/`right` URLs no longer parse. The
  label keys `pinLeft` / `pinRight` / `moveLeft` / `moveRight` are renamed to
  `pinStart` / `pinEnd` / `moveStart` / `moveEnd`, with logical display strings
  shipped for every locale. Pinning a data column is now a start-only toggle; the
  injected actions column keeps its one-click end-pin.

  To migrate: update any `defaultColumnLayout={{ pinned: { x: "left" } }}` to
  `"start"` (and `"right"` → `"end"`), any persisted `colPin` URLs, and any custom
  `labels` overriding the renamed keys.

- a90a2c2: Numbered page buttons in every adapter's pagination (with first/last and
  ellipsis truncation), replacing the prev/next-only control — driven by a shared
  `paginationItems` builder in `@adapttable/core`.

## 0.2.2

### Patch Changes

- 0fe5eca: Ship the **React Compiler**. The published packages are now built with `babel-plugin-react-compiler` (target 18, **production build only** — not the test build), so components and hooks are auto-memoized for fewer wasted re-renders. Tests still run against un-compiled source, so coverage is unaffected; the compiled output adds `react-compiler-runtime` as a small runtime dependency.

## 0.2.1

### Patch Changes

- dd60cf0: docs: each package readme now links the docs site, live demo, and getting-started guide (top links + a Documentation section deep-linking each feature), the `homepage` field points at the docs site, and the root readme gains npm badges. Tailwind/shadcn is reframed as the unstyled adapter path rather than a batteries-included styled adapter.

## 0.2.0

### Minor Changes

- 83610ec: Support React 19 and the latest major of every UI kit.

  - **core / unstyled**: hook and chrome ref types follow React 19's
    `useRef<T>(null) → RefObject<T | null>` change, and the deprecated
    `MutableRefObject` is replaced with `RefObject`. The prop-getters
    (`getTableProps`, `getHeaderCellProps`, `getSortButtonProps`,
    `getCellProps`, `getSearchInputProps`) now return precise element-prop
    interfaces instead of a bare `Record<string, unknown>`, so adapters spread
    them without unsafe casts. React peer stays `^18 || ^19`.
  - **mantine**: adds `@mantine/core` / `@mantine/hooks` `^9` to the peer range
    (now `^7 || ^8 || ^9`); Mantine 9 requires React 19.
  - **mui**: adds `@mui/material` `^8 || ^9` to the peer range. System props
    that v7 removed from `Stack` / `Box` / `Typography` (`alignItems`, `py`,
    `fontWeight`, …) moved into `sx`, which is backward-compatible to v5.
  - **chakra**: rebuilt for Chakra UI **v3** — compound components
    (`Table.Root`, `Menu.Root`, `Popover.Root`, `Drawer.Root`, …),
    `ChakraProvider value={defaultSystem}`, and the v3 prop renames
    (`colorScheme → colorPalette`, `isOpen → open`, …). Peer is now
    `@chakra-ui/react@^3`; Chakra v2 is no longer supported.
  - **antd**: rebuilt for Ant Design **v6** — `Alert` `message → title`,
    `Drawer` `width → size`, `Popover` `styles.body → styles.content`, `Space`
    `direction → orientation`, `Tag` `bordered={false} → variant="filled"`, and
    the logical fixed-column class names. Peer is now `antd@^6`; Ant Design v5 is
    no longer supported.

## 0.1.1

### Patch Changes

- 4584081: Three fixes surfaced by the new demo pages:
  - **core**: in infinite mode, the window growing at the bottom (the
    sentinel incrementing the page) no longer triggers the scroll-to-top
    reset — only real paged navigation does. Reaching the end of a long
    virtualized list no longer teleports the reader back to the top.
  - **mantine**: `stickyHeader` now actually pins in page-scroll mode —
    Chromium cannot stick a `th` inside a `border-collapse: collapse`
    table (Mantine's default), so the sticky header switches the table to
    separate borders (visually identical).
  - **unstyled**: the chips clear-all button rendered as a bare `<li>` —
    an unstylable stray list bullet. It now carries the same `chip`
    part/class as its siblings, so consumer styling applies.

## 0.1.0

### Minor Changes

- 845ff41: Initial public release of AdaptTable — a headless, UI-agnostic React data
  table: one API, rendered natively by your design system.
  - `@adapttable/core`: the headless engine — declarative `columns` (bare
    keys, dot-paths, auto headers) and `filters` (one definition drives the
    widget, URL params, chips, and predicate, with `"auto"` and async option
    sources), three data tiers (in-memory, server via one consolidated
    `onQueryChange(query, { signal })`, or a full custom `TableSource`),
    URL-synced state with an injectable adapter (`urlSync={false}` for
    in-memory), multi-sort, summary rows, header groups, row expansion,
    saved views, select-all-N-matching, keyboard row navigation, and opt-in
    row/card virtualization that tracks the page or any `maxHeight` scroll
    box — 50,000 rows stay a handful of DOM nodes.
  - Batteries-included adapters for **Mantine**, **MUI**, **Chakra UI**,
    **Ant Design**, and **Tailwind/shadcn** (`@adapttable/unstyled`): native
    filter forms with operator-first number/date ranges, column management
    (hide / reorder / pin / resize — the row-actions column included), a
    built-in saved-views menu, mobile card layouts, and memoized rows.
  - `@adapttable/i18n`: label presets for ten locales (en, ar, de, es, fr,
    he, it, ja, pt, zh) with RTL helpers — headers, cells, sorting and
    filtering can all follow per-locale data paths.
  - `@adapttable/cli`: `npx @adapttable/cli init` detects your kit and
    scaffolds a working table.

  Highlights: shareable URL state, paging and true infinite scroll (auto by
  device), first-class RTL, seamless dark mode, 100% test coverage, and a
  full headless escape hatch at every layer.
