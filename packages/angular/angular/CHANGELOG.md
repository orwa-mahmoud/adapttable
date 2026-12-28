# @adapttable/angular

## 1.0.0

### Major Changes

- 52dc9e7: Vue and Angular are 1.0: the bindings and their 22 kits are stable, and a breaking change from here comes in a major version. Nothing changes in your code from 0.13 (Vue) and 0.17 (Angular).

### Minor Changes

- 36844fe: Rows, trees and groups:
  
  - `tree({ selectDescendants: true })` ticks a whole branch with its parent, open or folded, and marks a parent of which only some rows are ticked, in the table and on the cards.
  - `rowReorder()` moves the rows of a tree: among their siblings, and under another parent through `onTreeMove`, by drag, keyboard and menu. A row held by the keyboard ends its move when it leaves the data.
  - Select all takes every row a tree or a grouped table shows, and `selection({ getId })` marks rows, cards and group checkboxes by the same ids.
  - A group's caption breaks between words, never inside one, so its row keeps its height.
  
  Editing:
  
  - A column's own editor, `editor: { type: "custom", render }`, opens in the cell, the row form and the batch: `render` returns a component or a template.
  - A cell and a row form open within the press that opens them, so fast typing after Enter, Tab or Edit loses no letter.
  - A row's form keeps the focus in the field being typed in, and the row keeps its height and column widths.
  - A screen reader hears why a field was refused, on the field itself. A blank column name says what is wrong and lets the focus go on.
  - A letter typed in an editor builds no row or card again.
  
  Layout, server rendering and development:
  
  - With `fitColumns()`, the expand, reorder, selection and actions columns take the width their controls need, so none covers another. The buttons of the Actions column stand apart.
  - On a phone, `columnMenu()` keeps the Columns menu above the cards: hiding, moving and renaming a column change their fields.
  - The side panel speaks the language of the UI library, and two tables on a page each tie their tabs to their own panel.
  - With `virtualize()`, a server render holds the first rows or cards of a phone list, a tree, a grouped table or an infinite list, and the browser keeps them. An app that closes with a windowed table on the page ends without an error.
  - A server render opens no `injectRowPatchStream` connection.
  - Development says where `defaults` go when a table has a `source`, and names the filters whose `"auto"` choices it cannot derive.

### Patch Changes

- 36844fe: Keyboard and focus:
  
  - The focus stays where the reader works: in the pager on the last and first page, on a pinned row, on what "Show more" reveals, and beside Undo, Redo, Print, Export, "Clear all", "Load more", saved views and filter conditions once they are done.
  - A cell, an editor or a button keeps the focus, and a half-typed value stays unsaved, while live data or a new column order moves its row. When the row is gone, the row in its place takes the focus, also from an open menu or question of that row.
  - Find and the command palette give the focus back to the cell or the panel button they were opened from.
  - A toolbar panel closes when the keyboard opens another.
  - Answering an approval in the assistant panel, undoing what it did, or taking a permission back moves the focus on to the message box.
  - The shortcut of the command palette belongs to the tables on the page, not to one a route reuse strategy keeps for later.
  
  Panels and groups:
  
  - In a table inside a web component, filters, saved views, menus and the command palette stay open when they are pressed, menus and dialogs keep their keys, and the fullscreen button leaves fullscreen again.
  - A group the server only counts shows no checkbox, as none of its rows can be selected yet.
  - A menu, panel or dialog that is open closes with its page when a route reuse strategy keeps the page for later.
  - The table's own ids in a page a server renders stay the same from request to request, and as the page hydrates.
  - The Saved views menu draws its divider once there is a view above it.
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
- bd09170: An arrow key goes on from the cell the reader is in, also after a click on a
  link, a checkbox or an editable text inside the cell.
- c31741d: - The open column menu carries the same `data-adapttable-part` names in every Angular kit, so one stylesheet reaches all of them.
  - Every kit outlines a pinned column's button when the system uses high-contrast colors.
  - Escape in a header filter gives the focus back to its button inside a shadow root too.
- 1bd11f7: With several tables on a page, or a table nested in a row, one of them answers:
  Ctrl+F, Ctrl+K, a right click and a press on a row are the innermost table's.
- a8e4859: ngx-bootstrap and Taiga UI: the command palette opens with the keyboard in its search field, from the toolbar and from an open filters panel.
- cb92e70: Renaming a saved view to a name another view has keeps the field open and says
  why, in all 20 languages (`labels.viewNameTaken`).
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
- Updated dependencies [47c8391]
- Updated dependencies [c31741d]
- Updated dependencies [47c8391]
- Updated dependencies [47c8391]
- Updated dependencies [47c8391]
- Updated dependencies [6f0d066]
- Updated dependencies [47c8391]
- Updated dependencies [1bd11f7]
- Updated dependencies [a8e4859]
- Updated dependencies [47c8391]
- Updated dependencies [47c8391]
- Updated dependencies [cb92e70]
- Updated dependencies [a9b4a8e]
- Updated dependencies [e68576f]
- Updated dependencies [e61cee7]
- Updated dependencies [04af413]
  - @adapttable/core@6.1.0
  - @adapttable/i18n@4.1.2

## 0.17.1

### Patch Changes

- Updated dependencies [944f93e]
  - @adapttable/core@6.0.1
  - @adapttable/i18n@4.1.1

## 0.17.0

### Minor Changes

- 15b123f: `columnLayout()` applies the layout a table is given: the hidden columns, order,
  pins, widths and names of `[columnLayout]` or `[defaultColumnLayout]`. It draws no
  control. Import it from `@adapttable/<kit>/column-layout`, or from
  `@adapttable/angular/features`.
  
  **Breaking:** a kit table applies those parts of a passed layout only when a
  layout feature is composed — `columnLayout()`, the columns menu, resizing,
  fitting, collapsible column groups, the context menu or Saved Views. A table
  with none of them draws its columns as they are declared, and says so in development. Add `columnLayout()` to its `features` to apply the
  layout. `injectDataTable` applies the layout it is given;
  `injectDataTableLean` is the same table for a kit whose features bring it.
- 0204ca2: Features of an Angular table work together the way they do on their own.
  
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
- d534915: `<thead adaptFilterHeaderRow [columns]="columns" [defs]="defs" [source]="source" [labels]="labels">` draws the compact filter row in a table your application writes, under the header row you put inside it, and hydrates on a page the server renders. `<adapt-filter-header-row>` works as before in an application that renders in the browser only.
- d534915: - `injectTableData` filters its rows by the `filters` it is given without an `engine` option. `injectTableDataLean` takes the same options and builds filters only with the `engine` it is handed; the kits' tables use it, so a table without the filters feature carries no filter engine.
  - `@adapttable/angular/adapter` exports `AdaptTableRegion`, `AdaptStatusBar` and `AdaptSelectionStatsBar`, the plain parts a kit can use as they are.
  - A `sparklineColumn` in a table draws with its own `kind`, `width`, `height`, `color` and `label`.
  - The table's root element lists the composed features that cannot run in `data-adapttable-notices`, with or without a status bar.
  - `@adapttable/angular/adapter` holds what the kits share: the inputs of a filter header row (`AdaptFilterHeaderRowModel`), a header filter's state (`injectHeaderFilterTrigger`), a context menu's (`injectLiveContextMenu`), and directives for the find box, the command box and native sheets, menus and panels.
- d534915: Angular tables use more of their library's own components, and phone cards read at a glance.
  
  - **Cards** open with a title line that holds the selection checkbox, the tree and detail toggles and the row's title (its first column with `mobileLabel: ""`), list one field to a line with the label beside its value, and end with the row actions. Material, Bootstrap, NG-ZORRO and Spartan draw the card with their own card component. Toggles, editors and buttons inside a card are at least 44 px, and compact density brings the fields closer together.
  - Progress bars, spinners, error alerts, filter chips, count badges, dividers, loading placeholders and tooltips are the library's own components in Material, Bootstrap, NG-ZORRO, Spartan and Taiga UI. Angular CDK and Angular Aria show the active filters as a line of chips. In every kit a long filter value wraps inside its chip, and the buttons that remove a filter, a grouping level or a saved view are at least 44 px on a phone. In those five libraries, a blocked row action says why in a tooltip and in the row's menu.
  - Every column of a sort by several columns shows the arrow of its own direction.
  - A footer total follows its column's `align`, and the pivot panel shows each zone in a titled frame with its fields and buttons on one line.
  - **Saved views**: one Escape closes one layer. It ends a rename, or clears the name typed for a new view, and the menu or dialog around the field closes on the next one. `AdaptFieldEscape` from `@adapttable/angular/adapter` does the same for a field of your own.
  - A checkbox shows the selection the host holds: when `onSelectionChange` leaves `selectedIds` as it was, the checkbox that was clicked goes back.
  - NG-ZORRO's column resize line takes the theme's primary colour, its column separators and a header filter's list of choices follow dark mode, and a selected range over a pinned cell keeps the theme's surface. A Taiga UI table paints its background inside its own box.
  - The chevrons that open a tree branch or a column group have a press area of at least 24 px in every kit, and your own classes still set the button's size and margin. On a phone, a group's checkbox and the row move menu's button are 44 px targets, and a long group name wraps inside its card.
  - **Taiga UI**: the right-click menu and an export's progress stand above the assistant's window.
  - **Taiga UI**: the table and its cards use Taiga's own body fonts, 16 px with 14 px card labels. `--tui-typography-family-text` on the table's root sets another family.
  - For a kit of your own: a phone card's `controls`, `footer` and `detail` are `null` when the row has nothing for them, so a card can leave out their boxes.
  - **Angular Aria**: Enter and Space run the row action the arrow keys are on.
  
  The library's tooltip on a blocked row action comes with `rowActions()`, and the refresh bar of Material, Spartan and Taiga UI loads at the first refresh, so a table without them carries neither.
  
  With the new cards and the long-list window, a plain table's first load is 0.6 to 2.2 KiB gzip larger, one with text filters 4.2 to 5.5 KiB, and one with `standardFeatures()` 10.9 to 13.0 KiB.
- 2690040: **Breaking:** a plain table loads only what it draws: 19 to 21 KiB less code in every kit (gzip, Material 81.0 → 61.3 KiB). The parts below come with a feature. `standardFeatures()` includes them (with it a table loads 9 to 11 KiB more than before, for what its features gained in this release), and `npx @adapttable/cli migrate-v6` adds them to your tables. The [upgrade guide](https://adapttable.orwamahmoud.com/angular/migrating-to-0-17/) shows each change before and after.
  
  - **Address:** add `urlState({ key, adapter })` from `/url-state` to each table whose page, sort, search and filters a link should hold. It replaces `[urlKey]` and `[urlSync]`, and a table without it does not read `ADAPTTABLE_URL_ADAPTER`. Without it the view stays in memory, and nothing else tells you.
  - **Phone cards:** add `cards()` from `/cards`. Without it the table scrolls sideways on a phone.
  - **Search box:** add `search()` from `/search`.
  - **Row checkboxes and row actions:** import `selection`, `bulkActions` and `rowPinning` from the kit's own entries, not from `@adapttable/angular/features`. `columnSelectionCheckbox()` and `selectionStats()` no longer add row checkboxes. `renderRowActions` needs `rowActions()` or `rowPinning()`.
  - **Column layout:** add `columnLayout()` to a table that is given a layout and has no other layout feature.
  - **Sorting is a list:** `sortLevels` and `setSortLevels` replace `sortBy`, `sortDir` and `setSort`. Older links and saved views still open sorted.
  - **Features and kits of your own:** one that fills the status strip extends `statusBar()` or `selectionStats()`; one that sets `renderRowDetail`, `nestedTable`, `densityChooser` or `fullscreen` is written with `feature(id, { … })`; and a kit draws its Filters button from `filters()` and its header rename from `columnMenu()`.
- d5e8e58: Draw your own loading, error and empty views in an Angular table, and hold which rows, nodes and groups are open.
  
  - `<ng-template #loading>`, `<ng-template #error let-error let-retry="retry" let-retrying="retrying">` and `<ng-template #empty let-noResults let-clear="clear">` inside `<adapt-data-table>` replace the kit's own views.
  - `rowDetail` and `nestedTable` take `expandedRowIds` with `onExpandedRowIdsChange`; pass a signal to follow it.
  - `tree({ defaultExpandedIds })` starts with those nodes open, and `grouping(by, { defaultCollapsedGroupIds })` with those groups closed.
- d534915: Your own types flow through a table's features.
  
  - A callback written inside `features` knows the table's row, in React and in a Vue template: `editing((row) => save(row.id))`, `rowAppearance`, `cellSpan`, `grouping`, `rowDetail`, `tree`, `filters` and the rest need no annotation. `aggregate({ budget: "sum" }, { columns })` takes its row from the columns, and `exportCsv()`, `exportXlsx()` and `exportPdf()` compile on their own in any table.
  - `getParentId` accepts `null` for a root row.
  - `applyRowPatches` and the updater a row stream hands to `onPatch` return the kind of array they are given, so `useState(rows)` and its setter work with them as they are.
  - Every entry exports the types its own functions take and return. React's `tree()` options are `TreeFeatureOptions`, from `@adapttable/react/features`, the name Vue and Angular use.
  - A development warning about a handler that threw, an export that was refused or filter options that did not load carries the error itself, with its stack.
  - A `groupAggregates` function that reads your own state, such as a currency, gives new totals when you hand over a new one over the same rows. The same function reads no row again. A column's own `calculate` does the same.
  - In Vue and Angular, group totals, `groupFilter` and `groupSort` follow the refs or signals they read.
- 5cdc4b0: The `cards` view and `forceMobile` fit as many equal cards in a line as the table's own width allows: four at 1440 px, three at 1024 and one on a phone, in every kit. Windowing, group headings, reordering and the arrow keys follow the grid, and a tree keeps one card to a line. The cards of a nested group step in by its level, as a tree's cards do. For a kit of your own, `cardListStyle` on each binding's `./adapter` entry is the style of that list.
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
- 0204ca2: The controls of an Angular table say more to a screen reader. A group's toggle and its checkbox name their group ("Collapse group: Asia", "Select all: Asia"), the density button says the density in use ("Density: Compact"), and the eye and pin of the Columns menu state each column once.
  
  - Each field of a row form names its column ("Edit cell: Price"), and the phone's sort direction button shows the words it is named by.
  - A native select opens on the value in use: the phone's sort choice of a table that starts sorted, a pivot measure's aggregation and the Columns menu's total.
  - The keyboard stays in the table when the control it pressed is gone: a removed filter or grouping chip, a deleted or renamed view, the selection bar's Clear all, a column action, a row action and the find bar's close.
  - A sort by several columns is announced with every column, and so is a column moved or resized with the keys.
  - The command palette keeps the highlighted command in view as the arrow keys move, and says when nothing matches.
  - Scrolling back to the table jumps when the reader prefers reduced motion.
  - In the ng-bootstrap and ngx-bootstrap kits, menus and selects follow a right-to-left table.
  - `classNames.rowActionsList` reaches the open row action menu in every kit.
  - A stylesheet that styles a shown or pinned column in the Columns menu reads `data-active` in place of `aria-pressed`.
  - A panel opened from its button takes the keyboard, wherever the kit draws it, and the row move menu walks with the arrow keys, Home and End. Its confirmation opens on Cancel.
  - The Columns, Saved views and Filters buttons announce a dialog, and the panel that opens carries the same name.
  - The selection bar says how many rows are selected when the count changes.
  - While the assistant waits for an answer, its field is named "Your answer" and its button "Answer".
  - Choosing another value in a filter scrolls back to the table, as adding or removing one does.
  - The context menu's arrow keys walk past a blocked entry in Unstyled, Material, Spartan and Taiga UI, and Home and End reach its ends in every kit.
  - The Saved views menu says "Saved views could not be updated", in all 20 languages, when a view could not be saved or deleted; `labels.savedViewsError` changes the words. `adapt-saved-views-panel` shows the same line when its `error` is bound to that of `injectSavedViews`.
  - The filters drawer keeps the focus in the field being typed in Unstyled, Angular Aria and Taiga UI.
  - The row move menu closes after a move and on Escape, and a press outside cancels its question.
  - Focus returns to the button after Done in the filters card, an applied view and a header filter. It stays near a removed filter condition, a pivot field, the batch bar and a row's editors when they go away, and follows a pivot field as it moves.
  - Escape while an input method composes a word closes neither the assistant nor the command palette.
  - A checklist or a menu opened in a header or a cell is no longer cut off or covered in Unstyled, Angular Aria and ng-bootstrap.
- d534915: - A server-rendered table hydrates on a phone: it starts from the desktop table the server drew, then turns into cards. `injectMediaQuery`, `injectIsMobile` and `injectPrefersReducedMotion` answer `false` during a component's hydrating draw, as they do on the server.
  - An NG-ZORRO loading skeleton drawn by the server hydrates with its table head in place.
  - A row's actions menu opened before the page hydrates shows its actions, in Unstyled and Angular Aria.
  - A floating assistant that is open in the server's page keeps the server's markup on a phone, then becomes a sheet.
  - A page rendered on a server opens no assistant connection and attaches no table agent: both begin in the browser.
  - A table whose address names a page past the end renders on a server too.
  - In the native kit, the Filters popover, the column menu and the saved views menu open and follow their button where `ResizeObserver` does not exist.
- d534915: An Angular table does less work each time it draws.
  
  - A row's action menu builds its items when it is first opened. Showing 100 rows with seven actions each takes 4 to 8% less main-thread work in Angular Aria, Material, ng-bootstrap and Unstyled at 4× CPU slowdown.
  - Selection, expand, drag and action rails are no longer measured on every render, and the table gives the room back when a rail goes away.
  - A table without row reorder no longer listens for drags on its rows.
  - Material, NG-ZORRO and Spartan do no work for a checkbox, select or row menu that is neither changing nor open.
  - A table loads the state of filters, groups, trees, pinned rows, row reorder, find and undo only when a feature brings it. A feature object that leaves that code out is named in a development warning. A find, an edit history, a tree or another implementation of your own runs when you file it with `withFeatureImplementation()`.
  - An Angular pivot loads about 2.5 KiB gzip less.
  - A windowed table whose rows differ in height places them by their own heights after a sort or a live change.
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
- d534915: - `hideOnMobile` and `hideOnDesktop` hold in a React table that lets the reader arrange columns, move by cell, find, export or draw a tree. Arrow keys, find, the range figures and pinned columns follow the columns on screen.
  - An exported file holds the same columns on a phone and on a desktop in every framework. An export of your own can name the columns on screen through `ExportContext.rangeColumns`.
  - With `headerFilters()`, a phone card list has the filter fields in the Filters panel in React and Angular, as in Vue: cards have no header cells to hold them. A table that changes between cards and rows follows.
  - In a custom view layout, `noResults` is true only while there are no rows to show.
  - In React, a phone card keeps the columns that `responsivePriority` gives up in a narrow table, as in Vue and Angular.
- d534915: Copied cells and exported files hold what the table shows.
  
  - A column that names only its `key` keeps its value's type in a file: Excel sums a number and shows a boolean as `TRUE`, and a negative number in a CSV is `-5`. A formula column's numbers are numbers in Excel too. A custom cell in Vue and Angular receives the value itself. Excel keeps 15 digits of a number, so a long numeric id needs `exportValue: (row) => String(row.id)`.
  - `rowsToCsv`, `buildTableXlsx`, `buildTablePdf` and `buildExportTable` write the value of such a column as well.
  - A copied date, and a date in a CSV, is its day, with its time when it has one: `2026-03-15 09:30`. Several choices are copied and exported as a list, `New, Hot`, which pastes back as the same choices.
  - In React, exporting a grouped or tree table with `virtualize()` writes every row, not the ones on screen.
  - A PDF of a right-to-left table draws numbers, prices, percentages and dates the way they read, and `-5` keeps its sign in front. An Arabic sentence with a number in it stays whole in a left-to-right cell.
  - A cell whose accessor returns `null`, `undefined` or an empty text, in a column without a renderer of its own, stays empty for find, copy, exports, the status bar and the assistant. `formatValue` or `exportValue` gives it a text.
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
- cd0edbb: A table that holds its own state tells your handler about it.
  
  - In React, `selection({ onSelectionChange })` without `selectedIds` is called with the rows selected at the start and after every change, once each. In React and Angular, `onCollapsedGroupIdsChange` and `onExpandedIdsChange` are called after every change when you leave out the matching ids. The React hooks `useSelection`, `useGroupCollapse` and `useTreeExpansion` tell their handler of every change too.
  - `useTableChrome` and `useDataTable` with `bulkActions` start from `defaultSelectedIds`.
  - The table agent's `bridge.publish` is called when a column is hidden, moved or pinned and when the selection changes, in React as in Vue and Angular. A feature follows the table's commits with `useTableRuntime().subscribe`.
  - React: `densityChooser()` keeps the density a reader picks in the address, so a reload, a shared link and a saved view bring it back. The table prop `defaultDensity` names the one it starts at.
  - React: `rowDetail` and `nestedTable` take `expandedRowIds` and `onExpandedRowIdsChange`, `tree` takes `defaultExpandedIds`, and `grouping` takes `defaultCollapsedGroupIds`.
  - React: `useSavedViews` returns `error`, why the last change to the views was not kept.
  - An assistant drawn inside the table, on the session from `useFeatureState(TABLE_AGENT_STATE)`, finishes its answer when the table draws again.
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
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [4ff2e7b]
- Updated dependencies [d534915]
- Updated dependencies [06a3513]
- Updated dependencies [8214422]
- Updated dependencies [54e9ab7]
- Updated dependencies [96476e1]
- Updated dependencies [23b155b]
- Updated dependencies [57c879c]
- Updated dependencies [069559c]
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [5c6d883]
- Updated dependencies [5e18fb7]
- Updated dependencies [b8b08b8]
- Updated dependencies [cd0edbb]
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [93e3c64]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [96476e1]
- Updated dependencies [d534915]
  - @adapttable/core@6.0.0
  - @adapttable/i18n@4.1.0

## 0.16.0

### Minor Changes

- 9c97e3d: An Angular table downloads the row-window arithmetic only when it composes `virtualize()`, and the
  label catalog only when it names a locale: every Angular table starts 0.4–1.7 KiB gzip smaller, and
  phone cards reach first rows as fast as 4.3.0 again. The virtualize feature installs the arithmetic
  through `ensureWindowMath`, exported from `@adapttable/angular`.
- c3ebaac: A table can leave its pager out with `pager={false}` and keep paging, and a page can draw the kit's own pager anywhere: every kit exports `PaginationFooter`, fed by `usePagination(link)` in React and Vue or `injectPagination(link)` in Angular.
- c3ebaac: One API across React, Vue and Angular. Feature factories take an options object: `cellSpan(getCellSpan, { appearance })`, `print(onPrint, { button })`, `rowDetail(render, { defaultExpandedRowIds })` and `nestedTable(nested, { defaultExpandedRowIds })`. Spanning column headers draw when the table composes `columnGroups()` or `collapsibleColumnGroups()`, which every kit exports from its `/column-groups` entry; without either, the leaves share one header row. `EditingOptions` types the options of `editing`, `rowEditing` and `batchEditing` in every binding.
  
  Names follow one rule: a hook `useX` takes `UseXOptions`, an Angular `injectX` takes `XInjectOptions`. React's `flattenReactColumnTree` is `flattenColumns`; Angular's `injectRowSelection` is `injectSelection`, `injectTableEditHistory` is `injectEditHistory`, `filterOptionsFor` is `injectFilterOptions`, and every `inject*` takes `{ injector }`. Kit machinery (pin styles, row-pin and row-action keys, shortcuts, filter-chrome helpers) lives on each binding's `/adapter` entry. Every binding's main entry serves the same core names, and Vue gains `useTableData`, `useTableVirtualization`, `useHighlight`, `useEditConflict`, `useBulkActionRunner` and the media composables. `npx @adapttable/cli migrate-v5 src` rewrites the renamed and moved imports.

### Patch Changes

- 6b3c64a: Spartan's stylesheet works without a Tailwind build, Angular tables no longer report a ResizeObserver loop, and Vue header filter triggers show an icon instead of label text. MUI sort headers are real buttons. `filterFields: true` shows the filter fields even with header filters on, and an editor written as `{ type: "number" }` resolves to the built-in editor. Exact peer pins on Angular Aria, ngx-bootstrap, Taiga UI and Quasar are now caret ranges.
- db6abf3: A negative number now reads minus first in right-to-left tables. Pinned columns that do not fit the scroll box stop sticking instead of covering each other, and stick again when the box grows; a Vue table with a pinned column scrolls inside its own box. React page buttons say "Go to page N", and ngx-bootstrap's filters card opens above or below its trigger without errors.
- c3ebaac: Smaller and faster tables. A table without column groups ships no header planner (175 of 197 measured tables are 227 to 742 B gzip smaller), every Vue kit table is 0.6 to 0.7 KiB gzip smaller, Angular draws 1,000 phone cards in 1.3 s instead of 6.3 s, and a keystroke filters 50,000 rows in 3.1 ms instead of 8.2 ms.
- Updated dependencies [6b3c64a]
- Updated dependencies [db6abf3]
- Updated dependencies [9c97e3d]
- Updated dependencies [c3ebaac]
- Updated dependencies [c3ebaac]
  - @adapttable/core@5.0.0
  - @adapttable/i18n@4.0.7

## 0.15.1

### Patch Changes

- Updated dependencies [cb94bea]
  - @adapttable/core@4.5.1
  - @adapttable/i18n@4.0.6

## 0.15.0

### Minor Changes

- ac3ed9f: An Angular table takes `[defaultDensity]`, as Vue's does: the density an uncontrolled table starts at, with or without `densityChooser()`. A controlled `[density]` still wins.
- 71c78d4: An Angular table takes `[onClearFilters]`, as React's does: it is called after the table clears its filters from the chip strip, the drawer or the no-results view.
- 3eec83f: An Angular table takes `[onRowsChange]`, as React's does: it receives the rows the table holds whenever they change, first load included.
- ff8f6fb: An Angular table takes `[prefetch]`, as React's does: it is called with a desktop row when the pointer enters it. Cards and pinned summary rows do not prefetch.
- f47cf91: An Angular table scrolls the page back to its top when search, sort, filters or a paged table's page change, as React's does, leaving `[scrollTopGap]` (8 pixels) below `[stickyTop]`. This is on by default: pass `[scrollToTopOnChange]="false"` to keep the old behaviour. Load more on an infinite list never scrolls.
- f38c71c: An Angular table pins its toolbar with a sticky header, as React's does, and the header sits under the toolbar instead of sliding beneath it. This is on by default for a table with `[stickyHeader]`: pass `[stickyToolbar]="false"` to let the toolbar scroll away as before. Inside a `maxHeight` box the toolbar never pins, since it already sits outside the scroller. Every kit draws it.

### Patch Changes

- Updated dependencies [d3bb936]
- Updated dependencies [698b60d]
  - @adapttable/core@4.5.0
  - @adapttable/i18n@4.0.5

## 0.14.0

### Minor Changes

- edcffb6: `filtersDeclared(widgets, specs)` is the named opt-in beside `filtersWith`: it builds the filter engine from the specs the caller passes and nothing else. `filters` and `filtersWith` keep the engines they already use. Core exports `filterEngineForDeclared`; every kit's `filters` entry exports `filtersDeclared`. A filter whose type is missing from the declared list warns once, matches every row, and draws no field or chip.
- 1e669e0: A long infinite table windows on its own above a measured row count when it holds the full filtered set and is neither grouped nor a tree: Vue desktops from 1,000 rows. The count follows the layout the table paints; a cards view stays direct at any width, since no phone layout windows by default, and a host view that replaces the body stays direct. React stays direct unless the host composes `virtualize()`. Vue phones and Angular stay direct. A paged table, and a source that already owns its page, stay direct. `virtualize()` and `virtualize(false)` still decide. The browser's Find does not see rows that are not mounted; the table's own find searches the data.
- 064d59b: A plain Vue or Angular table loads the row window when its painted row count calls for it, and keeps the rows it already has while that code loads. React stays direct unless the host composes `virtualize()`. `useTableVirtualization` is still imported from `@adapttable/react`. `useKeyedVirtualization`, `useTableVirtualization` and `KEYED_WINDOW_RENDER` are still imported from `@adapttable/react/adapter`, and those are the same values `@adapttable/react/window` exports. `useVirtualChromeBodyData` stays on `@adapttable/react/adapter`. On Angular, `injectKeyedVirtualization`, `injectKeyedVirtualizer`, `injectTableVirtualization` and `injectTableVirtualizer` are still imported from `@adapttable/angular`, and those are the same functions `@adapttable/angular/virtualize` exports. `virtualize` and `VirtualizeOptions` are still imported from `@adapttable/angular/features`, and `virtualize()` is the same function `@adapttable/angular/virtualize` exports.

### Patch Changes

- bfe0c9a: Infinite scroll no longer shows a rows-per-page control and keeps `page` and `limit` out of the URL: each load adds the developer's `defaults.limit` rows, and a reload starts at the top. Paged tables keep their rows-per-page control and URL params.
- 1fd13dd: Browser print includes every loaded row in windowed tables and card lists. Closing the print preview returns to the same position in the list.
- Updated dependencies [c9219ea]
- Updated dependencies [30dcbab]
- Updated dependencies [edcffb6]
- Updated dependencies [dfb01e1]
- Updated dependencies [bfe0c9a]
- Updated dependencies [1fd13dd]
- Updated dependencies [2fba883]
- Updated dependencies [1cc5816]
- Updated dependencies [c800fde]
- Updated dependencies [1e669e0]
  - @adapttable/core@4.4.0
  - @adapttable/i18n@4.0.4

## 0.13.1

### Patch Changes

- 067648a: Windowed Vue and Angular tables report the full dataset size and visible row or card positions to assistive technology, including when all data is loaded.
- e194a6f: Share desktop row templates across row parts to reduce the JavaScript shipped by all nine Angular kits.
- Updated dependencies [067648a]
- Updated dependencies [ef7e656]
- Updated dependencies [e01f8fd]
- Updated dependencies [27f0501]
- Updated dependencies [f5a6b28]
- Updated dependencies [4ceb45f]
  - @adapttable/core@4.3.0
  - @adapttable/i18n@4.0.3

## 0.13.0

### Minor Changes

- d6cf4bb: An Angular table hands a paste or fill to `cellNavigation({ onPaste, onFill })` in one call, as React's does. The options were missing, so every paste and fill went cell by cell to the editor's callback.
- f2d2e6d: An Angular table takes `[sortByOptions]`, as React's does: the toolbar's sort select lists those entries with your captions, and shows on desktop too, while the sort-direction button stays on the card layout. Without them nothing changes — the card layout offers every sortable column with a text header. `@adapttable/angular` exports `SortByOption`.
- 416fe2f: An Angular table draws your own toolbar controls: project `<ng-template #toolbarStart>`, `#toolbar` or `#toolbarEnd` into `<adapt-data-table>`. The start sits ahead of search, the middle after the sort select and before the Filters button, and the end after every built-in control — the places React's `toolbarSlots.start`, `toolbar` and `toolbarSlots.end` fill. Every kit draws them, on desktop and on cards.
- c30bc2e: `views()` adds view modes to a table: the built-in `table` and `cards`, which shows the kit's cards at every width, and layouts of your own drawn in place of the body. A custom layout gets keyboard navigation, selection, an active row kept in the URL, and windowing for large data with `virtualize()`; the assistant sees the mode and the active row.
- c30bc2e: Draw a table's filter, sort and search controls anywhere on the page. A filter marked `external` leaves the built-in filter UI, and a table link binds your own controls to the table: `useFilter`, `useSort` and `useSearch` in React and Vue, `injectFilter`, `injectSort` and `injectSearch` in Angular. The URL, chips, saved views and the assistant follow the same values.

### Patch Changes

- Updated dependencies [c30bc2e]
- Updated dependencies [c30bc2e]
- Updated dependencies [564ebe8]
  - @adapttable/core@4.2.0
  - @adapttable/i18n@4.0.2

## 0.12.2

### Patch Changes

- 32eb469: An Angular table now words its filter chips with the `filterLabels` a host passes to `filters(defs, { filterLabels })`. The option was accepted but ignored, so chips always used the wording derived from the filter definitions; the host's labels now win over those, as they do in React.

## 0.12.1

### Patch Changes

- ea5761c: React, Vue and Angular warn about a duplicate column key with the same development message, from one check: `warnDuplicateColumnKeys(columns)` on `@adapttable/core/binding`.
- 93bf6f1: Row reorder reports positions in your data while a search or filter hides rows. On a table given `data`, React and Angular now pass `onRowReorder(from, to, row)` the row's index in that array, as Vue does, so `applyRowReorder(rows, from, to)` moves the row that was dragged, and a pointer drop lands on the edge its drop line shows. The table engine gains `rowIndex(rowKey)`.
- Updated dependencies [ea5761c]
- Updated dependencies [93bf6f1]
  - @adapttable/core@4.1.0
  - @adapttable/i18n@4.0.1

## 0.12.0

### Minor Changes

- bc19944: `@adapttable/angular/xlsx` and `@adapttable/angular/pdf` each load only their own writer, and they are the one home of `exportXlsx` and `exportPdf`: `@adapttable/angular/features` no longer forwards them. A native Node import of the XLSX entry no longer reads the 59.2 kB PDF writer.
- 7dbd509: Angular kits ship the feature families: `editingFamily(save)` from `/editing`, `filteringFamily(defs)` from `/filtering` and `columnLayoutFamily()` from `/column-layout`, each passed to `features` as one entry and each on its own entry, so a member imported alone still loads alone. The kit preset is `standardFeatures` with `StandardFeatureOptions`, the same members and options as the React and Vue kits: columns menu, resizing, fitting, density, CSV export, keyboard Find (`findButton: true` adds its toolbar control), fullscreen, multi-sort, header filters and status bar. `standardPreset` and `StandardPresetOptions` are removed.
- 35abf7a: Angular toolbar controls read the state their feature publishes. `injectDensityToolbar`, `injectFullscreenToolbar`, `injectExportToolbar`, `injectPrintToolbar` and `injectUndoRedoToolbar` return the control's state as a signal, and every toolbar entry receives `ToolbarEntrySlotProps` (labels and class map) in place of core's `ToolbarExtrasSlotProps`. Saved views and the Columns menu are toolbar entries (`SAVED_VIEWS_ENTRY`, `COLUMN_MENU_ENTRY` on the new `@adapttable/angular/toolbar` entry) that each kit adds beside its menu, so every kit's template draws one toolbar outlet fed `toolbarEntry`, and the table view no longer carries `toolbarExtras`, `savedViews`, `columnMenu` or `columnMenuProps`. Inside a slot component, `[adaptSlot]` draws in that component's table when `[adaptSlotTable]` is left out. `adapttable migrate-v4` reports the removed names.
- 1ea5a0b: The Angular table view builds a feature's state only while that feature is composed: `commandPalette` and `contextMenu` are `undefined` unless their feature is composed, and `rowMutations` is `undefined` unless row actions wire an add, duplicate or delete handler. The palette's and the menu's props are built by code their features bring (`withCommandPaletteView` and `withContextMenuView` on `@adapttable/angular/adapter`, which every kit's `commandPalette()` and `contextMenu()` apply), so a plain table neither ships nor runs it, and every kit's template draws those regions behind the same check.
- 35a1ec0: Row windowing ships with `virtualize()`. A table that does not compose it no longer bundles the virtualizer: the Unstyled table drops from 95.7 to 87.0 KiB gzip and the lean structural host from 46.8 to 38.0 KiB. `FEATURE_IMPLEMENTATIONS.virtualize` and its `VirtualizeImplementation` type carry the windowing code.
- ee0f202: High-contrast rules load with the features that draw them. Every table adds the base rules (focus, validation, pinned edges) to the page's one stylesheet; cell navigation, find, the editing features, saved views, the side panel, the command palette and the grouping panel each add their own, so a plain table carries 1.2 kB of rules instead of 2.1 kB. A feature, or a host plugin, carries its rules in a `contrast` field.
  
  `FORCED_COLORS_CSS` is removed, and `@adapttable/react/adapter` no longer exports `ForcedColorsStyle` or `ensureForcedColorsStyles`: `FeatureProviders` mounts the rules. `mountForcedColorsStyles` in the Vue and Angular bindings takes a reader of the composed features.
- bee0c9f: `@adapttable/core/binding` no longer re-exports a value that `@adapttable/core` already exports and that the binding entry's own signatures do not name. Import `visibleColumns`, `filterLabel`, `aggregate`, `declaredAggregates`, `computedAggregateKeys`, `autoSizeColumns`, `cellValue`, `conditionToExtra`, `sourceCapabilities`, `treeColumnKey`, `approvalArgumentPairs` and `approvalValueText` from `@adapttable/core`. `adapttable migrate-v4` moves those imports.
  
  `applyTableFeatures` is only on `@adapttable/react/features`. `useTableFeatures` is only on `@adapttable/react/adapter`. `adapttable migrate-v4` moves an import that still uses the other entry.
  
  A kit no longer publishes a `/features` barrel. Import each factory from its own subpath. A React kit's `/features` only forwarded `@adapttable/react/features`, so those imports move there. `adapttable migrate-v4` rewrites both.
  
  A table takes `data` or a `source` and infers no tier from its other props. A server table builds its source with `useServerData` (React, Vue) or `injectServerData` (Angular) and passes it as `source`; the table props `mode`, `onQueryChange`, `total`, `aggregates`, `responseKey`, `supports`, `facetKeys` and `facets`, and React's `DataModeProps`, are gone. `onViewChange` tells a table over `data` what the reader changed. `serverFilterKeys({ columns, filters })` gives a server source the filter keys its first request needs. A table over `data` no longer ships the server tier: the Unstyled table loads 1.8 KiB less up front and 5.9 KiB less in total in each framework. `adapttable migrate-v4` reports every table that passes the removed props.
  
  Filter placement, column rename, and cell cut, paste and fill are options of `filters()`, `headerFilters()`, `columnMenu()` and `cellNavigation()`. A table prop no longer sets them. `isCellFlashing` stays on the table: it marks cells the base already draws. Vue's `DataTable` no longer accepts `onCellCut`, `onCellPaste`, `onCellFill` or `onColumnRename`.
- 636d0ad: A family composes every member of an area in one call and goes into `features` as one entry: `editingFamily(save)` from each kit's `/editing` (cell editing, dirty marks, edit history and undo controls), `filteringFamily(defs)` from `/filtering` (the filter panel and header filters) and `columnLayoutFamily()` from `/column-layout` (columns menu, resizing and fitting). Each family has its own entry, so a member imported alone still loads alone. `standardFeatures` is built from the column-layout and filtering families. A Vue or Angular kit's `/features` entry gathers the families with the other factories.
- 8af4736: A feature's `setup(host)` only registers; what outlives a render goes in its `mount(context)`, which returns what releases it. Every binding keeps a mounted feature by id: declaring it again with new options, inline included, keeps the resource and hands `context.feature()` the new declaration, and only removing the feature, changing its `dependencies` or unmounting the table releases it, exactly once. A render the framework discards acquires nothing, and a failed mount rolls back what its pass acquired. React publishes the table runtime and its feature ids in layout effects, so AI and event callbacks read the last committed table; `PublishTableRuntime` is the chrome's publisher. `createFeatureMounts` and `composeMounts` on `@adapttable/core/binding` are the shared lifecycle. A `setup` that returns a cleanup is refused, and `onDispose` is no longer on the feature host. Vue's and Angular's table agent follows its latest declaration's options. `adapttable migrate-v4` reports `onDispose` calls.
- 4effc96: An update keeps a row's id: `updateRow` whose changes give the row a new id is refused with an error naming `rekeyRow`. `rekeyRow(id, changes)` changes the id in place, a later patch in the batch finds the row by its new id, and an id another row already holds throws `RowIdConflictError` without touching the rows. `rowRekeys(log)` maps each row's id before a batch to its id after it, and a rekeyed row's update event carries `from`. `applyRowPatches(…, { rekeyUpdates: true })` reads stored or sent id-changing updates as rekeys; row patch streams apply their frames that way (`STREAMED_ROW_PATCHES`) and accept `rekey` frames. `@adapttable/angular` re-exports `rekeyRow` and `RowIdConflictError`. In React, Vue and Angular, a rekey moves the selection (a host-held selection is asked to move), the pinned rows, the open row details, the expanded tree nodes, the focused cell and an open editor's draft, dirty marks, validation and save errors and conflict question to the new id in the change that brought the patched data; new data that is not a patch of the old moves nothing. A row reorder checks the dragged and target rows by id in every binding and hands the host each row as it is at the drop. Every editing store takes `rekey(moves)`; `onRowRekeys`, `onRowRekeyMoves`, `rowRekeyMoves`, `rekeyTableRows`, `commitRowRekeys`, `rekeyedIds` and the id remappers on `@adapttable/core/binding` are what a binding carries a rekey with.

### Patch Changes

- b94b20c: Every development warning in `@adapttable/angular` is guarded by `ngDevMode`, so an `ng build` production application drops the checks and their messages and a development build still prints them. A headless Angular table measures 27.1 KiB gzip instead of 27.3 and an Angular Unstyled table 86.7 instead of 87.0.
- 06e676e: An Angular table and every stateful part inside it, kit parts included, share the table's one store: the shell provides `TABLE_STORE` from `@adapttable/angular`, where the column layout, selection, editing, focus, expansion and URL state read it.
- 72b4cde: Rows without cell spans share one list of cell views, so each body refresh builds one list instead of one per drawn row.
- 536aa89: Live-update conflict handling loads when the first edit opens. A table that edits carries a small holder instead of the conflict store, about 0.5 KiB gzip less in every framework, and the store arrives before any conflict can. `createDeferredEditConflictStore` and `loadEditConflictStore` replace `createEditConflictStore` on `@adapttable/core/binding` and `@adapttable/core/editing`; the main-entry alias is gone.
- cb9f9db: `@adapttable/core`'s main entry serves the names a table uses. Binding and kit machinery comes from `@adapttable/core/binding`, and the editing, pivot, formula, grouping, stream and selection names from their own entries: `@adapttable/core/editing`, `/pivot`, `/formula`, `/grouping`, `/stream` and `/selection`. Importing every core export drops from 107.2 to 47.2 KiB gzip. The query codecs and engine constructors stay on the main entry. `@adapttable/react`'s kit machinery (the chrome, column, filter-chip and body-data hooks and their types) comes from `@adapttable/react/adapter`, which also exports `columnHeaderLabel` and `exportViewFromChrome`.
- da4baa0: The Excel and PDF writers load on the first export instead of with the table, and start loading in the background once the table is mounted, so an export still works after the connection drops. A Vue table with `exportPdf` loads 8.1 KiB gzip less up front and one with `exportXlsx` 2.4 KiB less; either now costs 0.2 KiB more than CSV export. A writer that cannot load is a failed export — no download, no `onAfterExport`, the button stays usable — and the next export loads it again. `deferredXlsxWriter`, `deferredPdfWriter` and `deferredExportWriter` give the same behaviour to a writer you configure yourself.
  
  `xlsxWriter` and `buildTableXlsx` are no longer on the main entry; import them from `@adapttable/core/xlsx`.
- 633e23c: Find in table reads only the previous hits when a query gets more specific, instead of every loaded cell on each keystroke. The matches are the same.
- ed8a86d: `@adapttable/i18n` loads no label data from its root: `getDirection`, `isRtlLocale`, `hasLocale` and the on-demand `loadLabels` read 2 files (6 kB) in Node instead of 23 (380 kB). `getLabels` and `locales` come from `@adapttable/i18n/catalog`, one language alone from `@adapttable/i18n/locales/<tag>` (21 kB for Arabic), and `@adapttable/i18n/load` is part of the root. A tag that names a script picks the preset written in it: `zh-Hant` and `zh-Hant-TW` read Traditional Chinese, `zh-Hans` Simplified; `az-Arab` and `pa-Arab` are right-to-left, `ar-Latn` and `ks-Deva` left-to-right.
- a96cfee: A kit locale whose labels fail to load no longer raises an unhandled promise rejection in React and Vue: the table keeps its current labels, logs the error with the locale, and loads the language on the next locale change or mount. In Angular the server-rendering task for the labels settles on a failure as it does on success.
- 31e5510: With entrance animation off or reduced motion preferred, the table no longer searches its rows for animation marks at mount and on every refresh.
- fbc52e8: Feature notices and disabled-control reasons take their text from the resolved labels only, in every locale: `collectFeatureNotices`, `chromeFeatureNotices` and `resolveExportDisabledReason` take resolved labels, `capabilityReason(capability, labels)` reads the `"grouping"` or `"exportScope"` sentence from them, and React's `useExportHandler(handler, labels)` requires them. A plain Unstyled table measures 64.2 KiB gzip instead of 64.4. Every other built-in string a model or chrome falls back to is its label group's default, so English lives only in the label groups: `defaultPendingRows` is gone, React's assistant shortcuts menu reads "Shortcuts" like Vue and Angular, and its revoke button names the capability ("Ask about editing cells again").
- ffd1a07: Each editing feature carries only its own code. Cell editing no longer brings the row form, the batch or edit history: on the Unstyled kit a table with only `editing` adds 10.8 KiB gzip instead of 19.3, `editHistory` alone 1.7 KiB and `dirtyIndicators` 0.4 KiB. `dirtyIndicators` only turns the marks on; the editing feature it marks brings the editing code, in React and Angular alike. Kits build each editing export with its own call through `createAdapterEditing`, `createAdapterRowEditing`, `createAdapterBatchEditing`, `createAdapterEditHistory` and `createAdapterUndoRedoButtons`.
- eb084d0: When a table's source is replaced, the runtime view and the agent read the new source's rows and columns at once, on every scope, instead of reading page rows from the old one in React. The released reader keeps answering from its own last render, and an ordinary update keeps the same handle.
- 5b7bc3c: The runtime view a feature above the table reads is built the first time it is read and kept until the next render, so a table nobody reads never builds it, and reading a rendered row no longer builds it. `TableRuntimePublisher` stages each render with `stage(chrome, actions)` and serves `view()` and `visibleRows()`; React's `usePublishTableRuntime(reader)` takes a `TableRuntimeReader` of `rows()`, `labels()` and `view()`.
- b36d160: A React table clears its selection when only the advanced filter tree changes, so a row the new filter hides no longer stays selected; React and Angular reset on one shared key, which reads the filter tree without serializing its values. A React table with selection off reads no row ids for it; `useSelection` takes `enabled: false` for the same in a headless table.
- 3b2a5bd: Each Vue feature with a toolbar control adds its own toolbar entry. Density, fullscreen, saved views, the column menu, undo/redo, find, the command palette, export and print read the state they publish and draw their kit control; the shell names none of them. `TOOLBAR_EXTRAS` takes `ToolbarEntryProps`, `toolbarEntry` and `FeatureSlotDrawer` build an entry, a kit's filters trigger and panel fill `FILTERS_PANEL`, and `UNDO_REDO_CONTROL` takes `UndoRedoControlProps` in place of `ToolbarExtrasSlotProps`. The shell's `toolbarExtrasProps` and `hasActionToolbar` are removed.
  
  A feature's `rank` places its fills in a slot several features fill, lower first, then feature id. Saved views and the column menu lead the toolbar, so every Vue kit draws Filters, Saved views, Columns, Density, Export, Find, Fullscreen, Print and Undo/Redo in that order. Core names `UndoRedoToolbarProps`, and `adapttable migrate-v4` reports the removed Vue names.
- Updated dependencies [35abf7a]
- Updated dependencies [1bf65dd]
- Updated dependencies [ee0f202]
- Updated dependencies [225b501]
- Updated dependencies [7e27f45]
- Updated dependencies [536aa89]
- Updated dependencies [20c19a9]
- Updated dependencies [04d741f]
- Updated dependencies [9c18ce9]
- Updated dependencies [29dba96]
- Updated dependencies [cdbba81]
- Updated dependencies [bf57e9b]
- Updated dependencies [7e9d071]
- Updated dependencies [069735e]
- Updated dependencies [f6d17be]
- Updated dependencies [08be47a]
- Updated dependencies [1ee8c87]
- Updated dependencies [a4464a0]
- Updated dependencies [cb9f9db]
- Updated dependencies [43cf65e]
- Updated dependencies [69c475a]
- Updated dependencies [da4baa0]
- Updated dependencies [bee0c9f]
- Updated dependencies [636d0ad]
- Updated dependencies [8af4736]
- Updated dependencies [bb9ee7a]
- Updated dependencies [633e23c]
- Updated dependencies [ed8a86d]
- Updated dependencies [d2beb5a]
- Updated dependencies [a96cfee]
- Updated dependencies [fbc52e8]
- Updated dependencies [ad4c90a]
- Updated dependencies [3ecb133]
- Updated dependencies [5a791f2]
- Updated dependencies [3c0ae19]
- Updated dependencies [6612d37]
- Updated dependencies [48cea86]
- Updated dependencies [4effc96]
- Updated dependencies [eb084d0]
- Updated dependencies [5b7bc3c]
- Updated dependencies [b36d160]
- Updated dependencies [3b2a5bd]
- Updated dependencies [c807131]
  - @adapttable/core@4.0.0
  - @adapttable/i18n@4.0.0

## 0.11.0

### Minor Changes

- 6bee472: Filters can be composed with only the widgets a table draws. `filtersWith([textFilterWidget, rangeFilterWidget])` from any kit's filters entry is the `filters` feature with those fields alone, so the other widgets stay out of the bundle: a text-only filter form is 4.4 KiB lighter on MUI, 1.3–2.4 KiB on the Vue kits and 4.8 KiB on the Angular native kit (min+gzip). Each kit exports `textFilterWidget`, `booleanFilterWidget`, `selectFilterWidget`, `multiSelectFilterWidget`, `checklistFilterWidget` and `rangeFilterWidget`; a filter whose widget was not composed throws, naming the widget to add. `filters` keeps drawing every widget.

### Patch Changes

- Updated dependencies [6bee472]
- Updated dependencies [8c8eb0a]
  - @adapttable/core@3.16.0
  - @adapttable/i18n@3.4.2

## 0.10.0

### Minor Changes

- 75dbf94: `ActionAiOptions`, the type of a row or bulk action's `ai` options, is exported from `@adapttable/react` and `@adapttable/angular`, as it already is from `@adapttable/vue`.
- 2582d80: A headless table that keeps its view state in memory no longer bundles the URL code. React and Vue gain `useLocalFrontendData` and `useLocalTableViewState`, Angular `injectLocalFrontendData` and `injectLocalTableViewState`, over core's `createLocalTableViewStore`. Search, sort, filters, grouping and paging behave as with `urlSync: false`; the table measures about 2.3 KiB smaller in React and Vue and 2.5 KiB smaller in Angular.

### Patch Changes

- fb0e3af: Doc comments name a link target only when the entry point that publishes the comment exports it; any other name is written as code. Editor hovers and the API reference show no broken links.
- Updated dependencies [308e2f8]
- Updated dependencies [fb0e3af]
- Updated dependencies [e8d3443]
- Updated dependencies [2582d80]
- Updated dependencies [55d0118]
- Updated dependencies [e1bad04]
  - @adapttable/core@3.15.0
  - @adapttable/i18n@3.4.1

## 0.9.0

### Minor Changes

- 1ee0ea3: A table bundles only the code of the features it composes. Editing, edit history, find, CSV export, filters, header filters, grouping, the grouping panel, row reorder, row pinning and the tree each bring their implementation on the feature, so every Angular kit's plain table is about 32 KiB smaller gzipped (the unstyled kit: 129.0 KiB to 97.4 KiB). New exports: `withFeatureImplementation`, `featureImplementation` and the `FEATURE_IMPLEMENTATIONS` keys with their implementation types.
- 39057e0: Angular kits draw the desktop table and the phone cards through one structure, `AdaptDesktopStructure` and `AdaptMobileStructure`. Each kit still supplies its own table, rows, cells, cards and controls, and `AdaptDesktopTable` and `AdaptMobileCards` keep the same inputs.
  
  `injectTableSurfaceHost` from `@adapttable/angular/adapter` composes a lean structural table from the features it is given and returns a `TableSurfaceView`, with `editingBundleFor` and the surface tokens in `@adapttable/angular`; kit tables keep typing their view as `TableView`. `AdaptHeaderTemplate` and `AdaptHeaderTemplateSlot` let a kit declare its header cell inside its table template.
  
  `AdaptDesktopTableHost` and `AdaptMobileCardsHost` carry a kit table's inputs and scroll box, `AdaptTableSurface` is the base the structures share, `provideAdaptTableState()` provides the find, palette and context-menu state a kit's data table needs, and `scrollBoxStyle` is the scroll box's style rule.
  
  The Angular kits no longer list `@adapttable/core` as a dependency; their types name `@adapttable/angular`.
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
- 64069d0: A row action with an `icon` renders as an icon-only button in every Vue and Angular kit, its label kept as the accessible name. Vue kits read it through `rowActionContent` / `RowActionContent` (a vnode, component or glyph); Angular kits through `rowActionIcon` (an `ng-template` or a standalone component).
- 0fca0b0: Features are typed end to end.
  
  - `defineFeature` declares a feature with types: the table options it sets, the store slices and named actions it adds, the labels it needs and the URL params it owns. `featureState(features)` returns exactly the installed features' slices and actions.
  - The built-in feature factories in `@adapttable/core/binding` take typed parameters (edit handlers for the table's row type, row and bulk actions, extra and pinned rows, cell spans, filter definitions, edit history). `RowEditHandler`, `BatchEditHandler` and `EditHistoryInput` are exported from `@adapttable/core`, `/editing` and `/binding`.
  - Row callbacks are `RowCallback`s and slots that carry the row type are `RowSlotKey`s (`rowSlotKey`), so a column or state typed over your row type is assignable where a slot reads rows as `unknown`, and the row type is still inferred. The live slots are row slot keys with their fill types, exported from `@adapttable/core/binding` and `@adapttable/react/adapter`; grouping and resize props read structural events, so a framework's own events spread onto its elements as they are. New: `overlayFeatureOptions`.
  - Feature options and slot props reach the table without type casts in React, Vue and Angular. React's `filters` accepts filter definitions or a hand-built form; Angular's edit handlers are core's and its feature lists hold features typed for any row; Angular slot props read rows as `unknown`. Vue's `GROUP_ROW` is a row slot key (`GroupRowDraw`); `groupRowSlotKey()` is deprecated and returns it.
  - A kit's `standardFeatures({ filters })` takes its row type from a filter's `getValue` again, so `features={standardFeatures({ … })}` compiles on a typed table without a type argument. Vue's grouping panel compiles against the oldest supported Vue.
- 39057e0: Vue and Angular tables take `animate`: rows and cards stagger in on mount with the shared timing, and stay still when the reader prefers reduced motion. Both mount the shared high-contrast stylesheet, so focus, selection, dirty cells, validation and find hits keep an outline under forced colors.
  
  Vue compact density shortens rows, the status bar no longer repeats the footer count, and opening a context menu no longer overflows the Vue shell. Compact and comfortable density reach cells inside nested Angular Aria hosts.
  
  The Filters panel can hold only the AND/OR tree, opened on first paint: `[filterFields]="false"` on an Angular table, `fields: false` in Vue's `filters()` options.
  
  `scheduleTick` from `@adapttable/vue/adapter` runs work after Vue commits the DOM and rethrows its failure; every Vue kit and `@adapttable/ai-vue` use it.
  
  A custom mobile card supplied after a Vue table has mounted is drawn.
  
  A Vue table in an error state shows the alert and its retry action in place of the rows.

### Patch Changes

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
- 0fca0b0: The AI packages run one definition per command.
  
  - Each built-in agent capability is one command object — schema, argument reading, live guide, preview and apply — and the session runs every capability, built-in or custom, through the same registry. `@adapttable/ai/openai` no longer loads the capability guides (about 2.7 KB gzip off that entry).
  - `describe` publishes output schemas matching what each capability returns (`rows.read`'s row envelope, `view.describe`'s columns, filters and pagination, and write results with `partial` approval, `approvalReason` and per-row `results`).
  - Dictation and the assistant run on shared helpers (`createSpeechSession` on `@adapttable/ai/voice`; `tableAssistantInputs`, `tableAssistantFields`, `assistantUndoView` on `@adapttable/ai/assistant`), so React, Vue and Angular behave the same: choosing a dictation language with voice off writes nothing, and a panel inside the table reports a write waiting on the reader as awaiting approval.
  - Approvals answer the keyboard in every binding: Vue's strip above the table moves focus to Reject when a change arrives and Escape rejects it; in Angular, Escape belongs to an open approval dialog and leaves the assistant panel open.
  - The transports and the agent contract are organized into modules by responsibility, with every export unchanged.
- 2ecf579: The lean table host follows its features after mount: adding, removing or adding again cell navigation, editing or grouping updates its grid, editing and grouping state and the body built over them.
- 68db6b2: Cell editors hand their focus target to the table after they render and again whenever it changes, and the editor layer and ngx-bootstrap's pager links attach their browser listeners only in the browser.
- 39057e0: `@adapttable/core/engine`, `/grouping`, `/editing` and `/selection` let an app import one domain without the whole root, and every root import keeps working. `createBasicTableEngine` builds the filter, sort, search and page session on its own.
  
  Grouping no longer throws on rows that carry the basic engine's view, and changing how a group total is formatted no longer recomputes it. A batch of row patches rebuilds its position indexes once instead of once per patch, so streaming updates on large tables do far less work with the same results.
  
  Decisions every binding makes the same way — source refresh, cell text, approval lines, virtualizer fields, column-select names, the built-in English labels — have one implementation in `@adapttable/core/binding`, which also exports `KitEnvironment` and `withKitEnvironment`. `renderedRowsOf` again accepts a tree entry that only carries its row.
  
  `sameItems` compares two lists item by item with `Object.is`, and `retainItems` keeps the previous list while its items are unchanged; both are exported from `@adapttable/core/binding`, with `isRecord` for a plain-record check. `sameRows` is deprecated in favour of `sameItems` and keeps working. `approvalProposalText` writes one proposed change as its review line, and `rowMoveMenuProps` builds a row's move menu and its confirmation, for every binding.
- 39057e0: Tables follow their UI library's app-wide settings. An explicit `dir`, `labels`, `density` or `size` still wins, and a setting the app left at its default stays with the page:
  
  - Ant Design: ConfigProvider direction, locale, component size and `theme.token.motion`.
  - Chakra: `LocaleProvider`. Mantine and Base UI: `DirectionProvider`. MUI: a right-to-left `theme.direction`.
  - Element Plus: `ElConfigProvider` locale and size. Naive UI: `n-config-provider` locale, `rtl` and table size. Nuxt UI: a parent `UApp` locale and `dir`. Quasar: the active language pack and its `rtl`. Reka UI and shadcn-vue: a parent `ConfigProvider`'s direction and locale. Vuetify: the locale, its RTL map and `defaults.global.density`.
  - Angular Material, Angular CDK, Angular Aria and Spartan: CDK `Directionality`. NG-ZORRO: `Directionality`, a provided `NZ_I18N` locale and `NZ_CONFIG` table size. ng-bootstrap: `NgbConfig.animation`. Taiga UI: `TUI_LANGUAGE` and reduced or disabled animation.
  
  A followed locale loads only that language's labels, the first time it is seen, so a plain table carries no label data. Server rendering and the first client render show the current labels until the language arrives; pass `labels` to render it from the first paint. `@adapttable/i18n/load` exports `loadLabels(locale)`, and `useLocaleLabels` in `@adapttable/react/adapter` and `@adapttable/vue/adapter` turns a library locale into those labels for a kit.
- 64069d0: Pinned columns paint their kit's surface in every kit, header and rails included, so cells scrolling beneath them no longer show through. In the Columns menu, a pinned column's pin button is filled with the kit's primary colour. Angular marks the expand, reorder and selection rails `data-pinned` while they stick with the start-pinned columns, as Vue does.
- 0fca0b0: A table redraws only what changed.
  
  - Selecting one row or editing one cell redraws that row alone in React, Vue and Angular. An edit the host writes back into `data` redraws only the edited row, with cell navigation and with selection on.
  - React's `useFrontendData`, `useServerData` and `useTableData` return the same source object while nothing in it changes, and a table with a column layout keeps its columns across renders that leave them unchanged, so a host re-rendering for its own state no longer re-renders every row.
  - Vue draws each body row and card in a component of its own (`tableRowView`, `keepTableControls`, `NO_CLASS_NAMES`); `rowAttrs` and `cardAttrs` take an optional `state` whose `selected` is used in place of the table's selection.
  - Angular writes row, cell and control attributes only when their value changes; a controlled `checked` or `value` the element changed is still put back.
  - A Vue table's sync option copy reads the raw record, so writing one option does not schedule another copy of the same record.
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
- Updated dependencies [0fca0b0]
- Updated dependencies [cbda297]
- Updated dependencies [39057e0]
- Updated dependencies [0fca0b0]
- Updated dependencies [9897b46]
- Updated dependencies [0fca0b0]
- Updated dependencies [8bc96c5]
- Updated dependencies [f20f914]
- Updated dependencies [39057e0]
- Updated dependencies [aa07a99]
- Updated dependencies [b8b52f4]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
  - @adapttable/core@3.14.0
  - @adapttable/i18n@3.4.0

## 0.8.1

### Patch Changes

- Updated dependencies [7dee39f]
  - @adapttable/core@3.13.1

## 0.8.0

### Minor Changes

- 5b8adbd: The table takes `stickyHeader` and `stickyTop` inputs. A sticky header stays in view inside a `maxHeight` box, in a table that scrolls sideways, or on the page below an app bar of `stickyTop` pixels, and pinned rows sit below it.
- d9bca8c: The table takes `locale`, `mobileBreakpoint` and `searchDebounceMs` inputs. With `locale`, columns that read by `i18n` path show, filter, search and sort that locale's field.

### Patch Changes

- 46f6212: A table whose sized columns outgrow its box scrolls sideways inside the table instead of widening the page.
- f009a47: Pinned summary rows read semibold, so a total stands apart from the rows of data around it.
- a3f3c45: A table whose columns set a width keeps those widths and scrolls sideways when they do not fit, instead of squeezing them; resizing a column widens it.
- 91ea216: In the inline assistant panel the composer stays at the end of the panel instead of sticking to the bottom of the screen over the conversation and the approval review. The floating window and the sheet still hold it at their bottom edge.
- b4f2c66: An AND/OR filter-tree condition still waiting for its value no longer acts as a filter: it gets no chip, is not counted on the Filters badge, cannot widen an OR group to every row, and is not sent to a server. `isFilterTreeConditionSet` and `settledFilterTree`, from `@adapttable/core` and `@adapttable/core/query`, give a backend the same rule.
- 2e930c2: A leaf row in a tree is the same height as a parent row, with its text on the row's centre line instead of a few pixels low.
- Updated dependencies [549ee08]
- Updated dependencies [702a702]
- Updated dependencies [7ee7489]
- Updated dependencies [b4f2c66]
- Updated dependencies [e50c6c8]
- Updated dependencies [858ef5b]
  - @adapttable/core@3.13.0

## 0.7.0

### Minor Changes

- e3e40e7: Add `editActivation: "click"` to open a cell's editor on the first click, the way a form field does; set it on the table or in `editing(handler, { editActivation: "click" })`. The default stays a double-click, and Enter and F2 open the editor either way. The rest of a double-click that opened an editor no longer acts inside it, so it never ticks a checkbox or toggles a list.

### Patch Changes

- ffc8540: Opening a cell editor no longer changes the table's layout: the column keeps its width, the row keeps its height, and the editor fits inside its cell in every kit and density.
- Updated dependencies [e3e40e7]
  - @adapttable/core@3.12.0

## 0.6.2

### Patch Changes

- 0f1df5a: Restore Angular 20 template compatibility by keeping conditional aliases on primary `@if` blocks. Preserve component renderers, filters, row details, mobile cards and editing branches when consuming the built packages with the minimum supported compiler.

## 0.6.1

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
- 426d44f: Add `maxHeight` for bounded Vue table/card scrolling and a custom `card` body slot to all Vue kits, supplying prepared native field renderers and editors while retaining selection, expansion and row actions. Preserve active editor focus and text selection through responsive layout changes, and leave focus on explicit layout controls. Expose the neutral `preserveEditorFocusOnLayoutChange` binding helper. Connect React and Angular row-validation failures to the affected native editors.
- Updated dependencies [b33a9ee]
- Updated dependencies [426d44f]
  - @adapttable/core@3.11.0

## 0.6.0

### Minor Changes

- 66aa1f8: Make descending sorting reachable from mobile cards with each kit's native direction button. Preserve the selected column, localized labels, keyboard activation and shared URL/Saved Views state.
  
  The Angular binding adds the protected `AdaptDataTableShell.sortDirection()` transition for native adapter templates.

### Patch Changes

- 019364c: Refresh rendered summary rows and cards when the host replaces, removes or restores its summary callback. Pivot grand totals now stay in sync with aggregation changes without rebuilding the table.
- 753873b: Expose rejected batch saves as accessible batch-level status messages and mark pending batch saves busy. Preserve drafts and native retry/cancel controls, including partial-save reconciliation without resubmitting accepted rows.
- 330566b: Render supplied dictation errors as wrapping alerts below the native composer controls. Keep typing and retries available, and stop active recognition when a React or Angular assistant is dismissed or unmounted.
- d35c348: Align a single-column group caption with its leaf header and values, honor group alignment in Vue renderers, and let pivot configuration zones fill their container with responsive axis panels and a full-width measures panel. Keep explicit group alignment, spanning headers and native kit controls intact.
- d7ddec5: Keep row-save failures visible through native React and Angular row actions. Preserve drafts for retry or cancel, and include commit transitions in the row memo signature so pending and failed saves repaint without another edit.
- Updated dependencies [c201ffb]
- Updated dependencies [d35c348]
- Updated dependencies [d7ddec5]
  - @adapttable/core@3.10.0

## 0.5.2

### Patch Changes

- c8d10ab: Align assistant headers, composers, conversation alignment and viewport placement with the Mantine reference while retaining each adapter's native controls. Correct native dialog offsets, mobile focus handoff and nested shortcuts dismissal.

## 0.5.1

### Patch Changes

- 7bedef1: Keep expanded assistant action details across the transcript width without squeezing reply text, and expose the composer input container for application layout styling. Remove presentation colors from the Angular structural composer.
- 29ff08e: Keep assistant input-container and modal-content part markers on equivalent structural elements across React, Angular and Vue.
- Updated dependencies [9213f9a]
  - @adapttable/core@3.9.1

## 0.5.0

### Minor Changes

- 7e33aa2: Organize the Angular 0.5 binding around canonical public entries: application
  hooks, column/rendering contracts, composition and `AdaptCellTemplate` at the
  root; headless factories/options under `/features`; structural Chrome, kit models,
  directives and controllers under `/adapter`. Specialized formula, pivot, router,
  sparkline and stream entries retain their declaration and DI-token identities.
  
  All nine native kits and Angular AI consume those entries; kit feature imports
  remain unchanged. Custom renderers/adapters must update binding imports using
  the migration guide. Each entry re-exports the public types its signatures return.
- f7f62c6: Allow Angular column `headerActions` to render host templates or components,
  alongside plain text. All nine native kits pass the current header context and
  place the action outside the sortable caption. Export `AdaptHeaderActions` for
  custom adapter structure. Header actions appear in desktop headers; mobile cards
  keep their existing presentation.
- f81d849: Let Angular row selection follow live source capabilities and reset keys while
  preserving host-controlled IDs and selection across paging/sorting. Current
  cell-range callbacks receive changes; attaching a callback observes the current
  range without replaying unchanged ranges to replacements.
  
  Virtualized bodies react when `maxHeight` changes between element and page
  scrolling without replacing the table or feature runtime. Live direction updates
  reach command palettes and compact headers. Browser-only controls and overlays
  respect the Angular server platform, including window-like server globals.
  Retired row/bulk controls and delayed confirmations cannot start host writes or
  clear a replacement selection. Side-panel declarations retain logical start/end.
- 32e1255: Keep Angular native filter cards and toolbar menus within the viewport on phones
  and in RTL layouts. Material filters can flip above a low trigger, retain native
  placement on rendered-size changes and scrollbar gutters, and scroll their body
  while headers/actions remain visible. The optional `injectPopoverSpace`
  `allowAbove` getter preserves existing below-only defaults.
  
  Material Clear all labels fit a text button; resize handles keep their 48px
  native targets inside the header. Aria, CDK and Unstyled menus cap/flip within the
  viewport, and Taiga UI menus preserve readable name fields and a viewport gutter.
  NG-ZORRO, ngx-bootstrap and Taiga UI restore name-field focus after saving.
  Palettes handle Escape and Tab from command buttons; rename focus work retires
  with its owner. Spartan header filters follow live inherited writing direction.

### Patch Changes

- aebbd39: Add optional tree-shape readers to export contexts. React, Angular and Vue all
  and selected exports include loaded descendants across filtered roots/pages;
  page files follow visible expansion. File, hook and request data agree, while
  summary callbacks and page request metadata retain original source-shaped rows.
  
  Headless contexts without shape readers retain conservative membership filtering.
  Runtime tree inventories and server export routes keep their existing behavior.
- Updated dependencies [0120bd4]
- Updated dependencies [f3240c8]
- Updated dependencies [19da962]
- Updated dependencies [d32983f]
- Updated dependencies [da5d11b]
- Updated dependencies [1946b61]
- Updated dependencies [05b436c]
- Updated dependencies [88840eb]
- Updated dependencies [d32983f]
- Updated dependencies [aebbd39]
  - @adapttable/core@3.9.0

## 0.4.0

### Minor Changes

- 089d5d5: Share Angular table orchestration and desktop, mobile, filter, column-menu and group models through the binding. All nine adapters inherit the shared signals while retaining their native controls, templates, overlays, styling hooks and public table inputs and outputs. Export the shared model bases and view contracts for adapter authors, and preserve existing adapter type imports as re-exports.
- 0a9cb40: Keep native Angular filter cards beneath their triggers with readable fields,
  scrolling bodies and reachable dismissal. Correct native portal coordinates
  and RTL alignment, preserve each kit's controls and themes, and refine table
  toolbars and Material fields through the supported kit tokens. Export
  `injectPopoverSpace` so adapters share viewport measurement without sharing
  surfaces, positioning or controls.
  
  Keep Angular assistants in floating native windows with usable phone sheets,
  readable titles, growing composers and nonblocking tooltip overlays. Preserve
  native search groups and icons, drawer geometry, and accessible filter counts.
  
  Keep Unstyled and Aria text filter controls paired without relying on
  platform-specific native input widths.
- 8d1e749: Correct native control labels, separator and list-item semantics, and keyboard scroll-region metadata. Preserve established Angular binding names and signal access while removing alias declarations. Share live bulk-action coordination, consolidate CSS rules, and simplify re-exports and controller code without changing subscription snapshots or filter memo invalidation.

### Patch Changes

- Updated dependencies [143d5bf]
- Updated dependencies [8d1e749]
  - @adapttable/core@3.8.1

## 0.3.0

### Minor Changes

- 6fd7108: Add signal-based controllers for local, server and Angular Query tables; Router/URL state, realtime updates and SSR; and structural Chrome for grouping, trees, mobile cards, virtualization, editing, selection, filtering, menus, export, saved views and assistants. Add `/formula`, `/pivot`, `/router`, `/sparkline` and `/stream` entry points. Core owns table behavior, and kit-provided slots supply visible controls.
  
  Controlled tree expansion, row pinning and command-palette visibility accept host signals. Registered custom filters render live Angular templates/components in forms and header filters. Replacing sources, features or URL inputs updates the mounted table, retires obsolete behavior and preserves unrelated state. Controlled density changes are reported to the host.

### Patch Changes

- Updated dependencies [42a4349]
  - @adapttable/core@3.8.0

## 0.2.0

### Minor Changes

- 2472d0d: The Angular binding composes features with slots. An `AdaptTableFeature` can
  now `apply` configuration and `renders` components into named slots, drawn by
  `AdaptSlot`; `extendFeature` lets a kit add its own controls to a core
  feature. New for kits and hosts:
  
  - column layout: `ColumnLayoutOptions` on `injectDataTable`, the table's
    `layout` signal, `injectColumnDrag` and `injectColumnRenameEditor`;
  - filters: `filterRuntimeFor`, `filterChipsFor`, `filterOptionsFor`, the
    field widgets `textFilterFor`, `rangeFilterFor` and `booleanFilterFor`, and
    the `AdaptFilterTreeChrome` and `AdaptChecklistChrome` structures that draw
    a kit's own controls;
  - actions: `injectBulkActionRunner` and `rowActionsFor`;
  - toolbar: `injectDensity`, `injectFullscreen`, `injectExportCsv`,
    `injectSavedViews` and `urlAdapterFor`;
  - `AdaptControl` and `AdaptIcon` for drawing kit controls and core glyphs.
- 986711c: The Angular binding gains what a full table needs beside its rows:
  `injectRowSelection` (row selection with the checkbox attributes),
  `injectGridFocus` (keyboard cell navigation over core's grid-focus
  controller) and `AdaptLiveRegion` (a polite, visually hidden live region).
  `injectDataTable` now takes a `selection` and reports the body region, the
  empty-state variant, the pager's pages and page sizes, loading more rows of
  an infinite list, the card attributes and the status sentence a sort or a page speaks; `AdaptAttrs` applies key,
  focus and mouse handlers, the `checked` and `indeterminate` properties and
  a `ref`.

### Patch Changes

- d6e065c: Core owns the rest of what a second binding would otherwise copy from React. `@adapttable/core/binding` gains the state shapes the binding hooks return (`SelectionState`, `GridFocusState`, `TreeExpansionState`, `RowPinningState`, the URL-state results, `UseTableDataResult` and others), the `DENSITY_STATE` and `ROW_REORDER` keys with their state types, and the column-default and same-rows helpers (`resolveColumnDefaults`, `resolveColumnHeaders`, `columnPathText`, `sameRows`). `@adapttable/core` gains the column menu's drag-and-drop rules and state (`createColumnDragController`, `startColumnDrag`, `acceptColumnDrag`, `dropColumn`, `columnReorderKeyDown`), and `@adapttable/core/formula` the formula URL-state result. `@adapttable/ai` owns `TABLE_AGENT_STATE`.
  
  `@adapttable/react`, `@adapttable/ai-react` and `@adapttable/angular` re-export or call these under their existing names; their public APIs and behaviour are unchanged.
- Updated dependencies [d6e065c]
- Updated dependencies [643545d]
- Updated dependencies [ed815b3]
- Updated dependencies [96e5cc0]
  - @adapttable/core@3.7.0

## 0.1.0

### Minor Changes

- 5c9a865: New package: `@adapttable/angular`, the headless Angular binding (Angular 20 and newer). Core's stores become signals: `injectFrontendData` is the in-memory tier, `injectTableUrlState` the URL-synced view state, and `injectDataTable` the headless table with its attribute getters. `ColumnDef` renders cells, headers and footers with an `ng-template` or a standalone component, and `provideAdaptTableFeatures` composes features through dependency injection. It draws no controls; the markup is the host's.

### Patch Changes

- Updated dependencies [4613ab6]
- Updated dependencies [73d62b5]
- Updated dependencies [8c6aeda]
- Updated dependencies [6bec4e8]
- Updated dependencies [1bce1a4]
  - @adapttable/core@3.6.0
