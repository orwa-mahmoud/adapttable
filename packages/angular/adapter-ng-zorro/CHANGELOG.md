# @adapttable/ng-zorro

## 1.0.0

### Major Changes

- 52dc9e7: Vue and Angular are 1.0: the bindings and their 22 kits are stable, and a breaking change from here comes in a major version. Nothing changes in your code from 0.13 (Vue) and 0.17 (Angular).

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
- 23df58b: Load more keeps a gap from the last row or card above it.
- dfcbff0: The Columns and Saved views panels open whole and inside the screen on a phone.
- 0d7ddf9: A page whose command palette or assistant sheet starts open keeps the rows its server drew.
- c31741d: - The open column menu carries the same `data-adapttable-part` names in every Angular kit, so one stylesheet reaches all of them.
  - Every kit outlines a pinned column's button when the system uses high-contrast colors.
  - Escape in a header filter gives the focus back to its button inside a shadow root too.
- 47c8391: Looks: a column title lines up with its cells, the sort arrow and the rename mark
  keep their distance, muted text is no longer faded twice, and the Print button
  matches the export button. The page buttons carry `data-adapttable-part="pager"`
  in every kit. On a phone,
  the cards of NG-ZORRO, Reka UI, Ark UI and Headless UI stand 12 px apart, as in
  the other kits.
- 01ef6a6: Enter and Space open and close the Advanced section of the Filters panel.
- 0d7ddf9: A table with `fitColumns()` keeps its fixed column widths once a page from a server hydrates.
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
- Updated dependencies [36844fe]
- Updated dependencies [36844fe]
- Updated dependencies [47c8391]
- Updated dependencies [bd09170]
- Updated dependencies [c31741d]
- Updated dependencies [1bd11f7]
- Updated dependencies [a8e4859]
- Updated dependencies [cb92e70]
- Updated dependencies [e68576f]
- Updated dependencies [e61cee7]
- Updated dependencies [52dc9e7]
  - @adapttable/angular@1.0.0

## 0.11.1

### Patch Changes

- @adapttable/angular@0.17.1

## 0.11.0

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
- d534915: `<thead adaptFilterHeaderRow [columns]="columns" [defs]="defs" [source]="source" [labels]="labels">` draws the compact filter row in a table your application writes, under the header row you put inside it, and hydrates on a page the server renders. `<adapt-filter-header-row>` works as before in an application that renders in the browser only.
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

### Patch Changes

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
- d534915: `batchEditing(onBatchEdit, options)` takes `EditingOptions<TRow>`, as `editing` and `rowEditing` do: `validateRow`, the edit observers and the rest take effect in batch mode, and the compiler names a misspelled option.
  
  - In React, a row saved as one or in a batch is marked unsaved until your handler has saved it, and is one step for undo beside `editing()`.
  - A row or a batch is no longer asked about its own save: a live value that says what the reader typed, also in another spelling such as 1,300 and 1300, is no conflict.
  - A row form or a batch closes when its save succeeds, also when the handler or the columns are written inline and the table renders while the save runs.
  - When a batch save fails after the app has taken some of the rows, a retry sends each row as it reads now.
  - A row deleted through `applyRowPatches` no longer counts as unsaved or failed.
  - With `dirtyIndicators()`, a cell loses its changed mark once your handler has saved it, also when its row was given another id while it was saving.
- 5cdc4b0: The `cards` view and `forceMobile` fit as many equal cards in a line as the table's own width allows: four at 1440 px, three at 1024 and one on a phone, in every kit. Windowing, group headings, reordering and the arrow keys follow the grid, and a tree keeps one card to a line. The cards of a nested group step in by its level, as a tree's cards do. For a kit of your own, `cardListStyle` on each binding's `./adapter` entry is the style of that list.
- 96476e1: A column's header filter button and its overlay are announced as "Filters: Name", so a screen reader tells the button from the column's sort button.
  
  - The two boxes of a range filter in the header are named "Age From" and "Age To".
  - The multiple choice in a header's filter row is named with what is chosen, "Status: Active", so a screen reader hears what the closed menu shows.
- 96476e1: Every type a kit hands back resolves in an app that installs only the kit, with pnpm too. Row detail, batch editing, the approval strip and the pager slot no longer read as `any` there. The assistant entries of the Vue kits name the types of `@adapttable/vue` in place of a copy of their own, so a value typed by one fits the other.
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
- 26e333e: A server-rendered table with a row action menu hydrates without an error.
- c8023a2: The sort, page size, page, load more, clear and filters controls carry the same `data-adapttable-part` names in every kit, so one selector finds a control whichever kit draws it. Ant Design's own `Table` and `Badge` draw its sort button and its filter count, which carry no name. The saved-views menu of every Angular kit carries the public names too: `views-button`, `views-panel`, `views-row`, `views-item`, `views-delete`, `views-divider`, `views-error`, `views-save-row`, `views-input` and `views-save`.
  
  - The Clear and Done buttons of the filters popover and drawer are `filters-clear` and `filters-done` in every Angular kit.
  - The button that retries a failed load is `retry-button` in every React and Angular kit.
  - Base UI's loading table is `loading-table`, as in every kit.
  - A group's total in an Ant Design table is `group-aggregate` with its column's key in `data-column`, as in every kit.
- 93e3c64: A row's 3-dot menu opens as one column of named actions beside its button, without stretching the row, and closes on a press outside. In the unstyled kits the new `rowActionsList` class styles that list. For a kit of your own, `floatMenu` on each binding's `./adapter` entry puts the open list of a native `<details>` menu beside its button and closes it on a press outside.
  
  In every Vue kit:
  
  - The menu shows each action's icon beside its label.
  - A row or bulk action whose `color` is `"red"`, `"danger"` or `"error"` is drawn in the library's danger colour, in the row and in the menu.
  - A bulk action's icon shows in Reka UI, Ark UI and Headless UI too.
  - Vuetify's menu says why an action is blocked, under its label.
  - `classNames.rowActionsList` styles the open list. The `row-actions-list` part is on that list too, except in Naive UI, Quasar and Vuetify, where the list keeps the `row-actions-menu` part and also takes `classNames.rowActionsMenu`.
  - Choosing an action hands focus back to the menu's button, in Naive UI, Vuetify and Unstyled too.
- 5cdc4b0: Headings, rows, selection and page buttons line up.
  
  - A selected row is tinted in its library's own colours, pinned cells included. The selection bar lines up with the toolbar and spaces its actions, and the checkbox column stays as narrow as its checkbox.
  - The current page is marked in the paging footer, and the page buttons sit at the end of the line, in every Vue and Angular kit. The `pager` part name is on the page buttons of every Angular kit.
  - A heading follows its column's `align` in NG-ZORRO and Spartan, and starts where its cells start in every kit, editable cells included.
  - A sortable heading reads like the plain headings beside it, in every Angular kit and in Nuxt UI, Quasar and Naive UI.
  - Cells are centred in their row in Radix, Nuxt UI, Vuestic UI and the Bootstrap kits, and a merged cell has a lighter fill.
  - A column-group toggle and a header's filter icon keep a small gap from the caption, in right-to-left tables too.
  - A tree says how many rows it holds without its header row, so a screen reader ends on "row 61 of 61".
  - Once every matching row is selected, the selection bar and the status bar count them all: "16 selected".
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
- Updated dependencies [15b123f]
- Updated dependencies [0204ca2]
- Updated dependencies [0204ca2]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [2690040]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [d5e8e58]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [96476e1]
- Updated dependencies [23b155b]
- Updated dependencies [57c879c]
- Updated dependencies [069559c]
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [5e18fb7]
- Updated dependencies [cd0edbb]
- Updated dependencies [5cdc4b0]
- Updated dependencies [93e3c64]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [96476e1]
- Updated dependencies [d534915]
  - @adapttable/angular@0.17.0

## 0.10.0

### Minor Changes

- c3ebaac: A table can leave its pager out with `pager={false}` and keep paging, and a page can draw the kit's own pager anywhere: every kit exports `PaginationFooter`, fed by `usePagination(link)` in React and Vue or `injectPagination(link)` in Angular.
- c3ebaac: One API across React, Vue and Angular. Feature factories take an options object: `cellSpan(getCellSpan, { appearance })`, `print(onPrint, { button })`, `rowDetail(render, { defaultExpandedRowIds })` and `nestedTable(nested, { defaultExpandedRowIds })`. Spanning column headers draw when the table composes `columnGroups()` or `collapsibleColumnGroups()`, which every kit exports from its `/column-groups` entry; without either, the leaves share one header row. `EditingOptions` types the options of `editing`, `rowEditing` and `batchEditing` in every binding.
  
  Names follow one rule: a hook `useX` takes `UseXOptions`, an Angular `injectX` takes `XInjectOptions`. React's `flattenReactColumnTree` is `flattenColumns`; Angular's `injectRowSelection` is `injectSelection`, `injectTableEditHistory` is `injectEditHistory`, `filterOptionsFor` is `injectFilterOptions`, and every `inject*` takes `{ injector }`. Kit machinery (pin styles, row-pin and row-action keys, shortcuts, filter-chrome helpers) lives on each binding's `/adapter` entry. Every binding's main entry serves the same core names, and Vue gains `useTableData`, `useTableVirtualization`, `useHighlight`, `useEditConflict`, `useBulkActionRunner` and the media composables. `npx @adapttable/cli migrate-v5 src` rewrites the renamed and moved imports.

### Patch Changes

- Updated dependencies [6b3c64a]
- Updated dependencies [9c97e3d]
- Updated dependencies [db6abf3]
- Updated dependencies [c3ebaac]
- Updated dependencies [c3ebaac]
- Updated dependencies [c3ebaac]
  - @adapttable/angular@0.16.0

## 0.9.1

### Patch Changes

- @adapttable/angular@0.15.1

## 0.9.0

### Minor Changes

- f38c71c: An Angular table pins its toolbar with a sticky header, as React's does, and the header sits under the toolbar instead of sliding beneath it. This is on by default for a table with `[stickyHeader]`: pass `[stickyToolbar]="false"` to let the toolbar scroll away as before. Inside a `maxHeight` box the toolbar never pins, since it already sits outside the scroller. Every kit draws it.

### Patch Changes

- Updated dependencies [ac3ed9f]
- Updated dependencies [71c78d4]
- Updated dependencies [3eec83f]
- Updated dependencies [ff8f6fb]
- Updated dependencies [f47cf91]
- Updated dependencies [f38c71c]
  - @adapttable/angular@0.15.0

## 0.8.0

### Minor Changes

- edcffb6: `filtersDeclared(widgets, specs)` is the named opt-in beside `filtersWith`: it builds the filter engine from the specs the caller passes and nothing else. `filters` and `filtersWith` keep the engines they already use. Core exports `filterEngineForDeclared`; every kit's `filters` entry exports `filtersDeclared`. A filter whose type is missing from the declared list warns once, matches every row, and draws no field or chip.

### Patch Changes

- Updated dependencies [edcffb6]
- Updated dependencies [bfe0c9a]
- Updated dependencies [1fd13dd]
- Updated dependencies [1e669e0]
- Updated dependencies [064d59b]
  - @adapttable/angular@0.14.0

## 0.7.1

### Patch Changes

- e194a6f: Share desktop row templates across row parts to reduce the JavaScript shipped by all nine Angular kits.
- Updated dependencies [067648a]
- Updated dependencies [e194a6f]
  - @adapttable/angular@0.13.1

## 0.7.0

### Minor Changes

- f2d2e6d: An Angular table takes `[sortByOptions]`, as React's does: the toolbar's sort select lists those entries with your captions, and shows on desktop too, while the sort-direction button stays on the card layout. Without them nothing changes — the card layout offers every sortable column with a text header. `@adapttable/angular` exports `SortByOption`.
- 416fe2f: An Angular table draws your own toolbar controls: project `<ng-template #toolbarStart>`, `#toolbar` or `#toolbarEnd` into `<adapt-data-table>`. The start sits ahead of search, the middle after the sort select and before the Filters button, and the end after every built-in control — the places React's `toolbarSlots.start`, `toolbar` and `toolbarSlots.end` fill. Every kit draws them, on desktop and on cards.

### Patch Changes

- Updated dependencies [d6cf4bb]
- Updated dependencies [f2d2e6d]
- Updated dependencies [416fe2f]
- Updated dependencies [c30bc2e]
- Updated dependencies [c30bc2e]
  - @adapttable/angular@0.13.0

## 0.6.2

### Patch Changes

- Updated dependencies [32eb469]
  - @adapttable/angular@0.12.2

## 0.6.1

### Patch Changes

- Updated dependencies [ea5761c]
- Updated dependencies [93bf6f1]
  - @adapttable/angular@0.12.1

## 0.6.0

### Minor Changes

- 7dbd509: Angular kits ship the feature families: `editingFamily(save)` from `/editing`, `filteringFamily(defs)` from `/filtering` and `columnLayoutFamily()` from `/column-layout`, each passed to `features` as one entry and each on its own entry, so a member imported alone still loads alone. The kit preset is `standardFeatures` with `StandardFeatureOptions`, the same members and options as the React and Vue kits: columns menu, resizing, fitting, density, CSV export, keyboard Find (`findButton: true` adds its toolbar control), fullscreen, multi-sort, header filters and status bar. `standardPreset` and `StandardPresetOptions` are removed.
- 35abf7a: Angular toolbar controls read the state their feature publishes. `injectDensityToolbar`, `injectFullscreenToolbar`, `injectExportToolbar`, `injectPrintToolbar` and `injectUndoRedoToolbar` return the control's state as a signal, and every toolbar entry receives `ToolbarEntrySlotProps` (labels and class map) in place of core's `ToolbarExtrasSlotProps`. Saved views and the Columns menu are toolbar entries (`SAVED_VIEWS_ENTRY`, `COLUMN_MENU_ENTRY` on the new `@adapttable/angular/toolbar` entry) that each kit adds beside its menu, so every kit's template draws one toolbar outlet fed `toolbarEntry`, and the table view no longer carries `toolbarExtras`, `savedViews`, `columnMenu` or `columnMenuProps`. Inside a slot component, `[adaptSlot]` draws in that component's table when `[adaptSlotTable]` is left out. `adapttable migrate-v4` reports the removed names.
- bee0c9f: `@adapttable/core/binding` no longer re-exports a value that `@adapttable/core` already exports and that the binding entry's own signatures do not name. Import `visibleColumns`, `filterLabel`, `aggregate`, `declaredAggregates`, `computedAggregateKeys`, `autoSizeColumns`, `cellValue`, `conditionToExtra`, `sourceCapabilities`, `treeColumnKey`, `approvalArgumentPairs` and `approvalValueText` from `@adapttable/core`. `adapttable migrate-v4` moves those imports.
  
  `applyTableFeatures` is only on `@adapttable/react/features`. `useTableFeatures` is only on `@adapttable/react/adapter`. `adapttable migrate-v4` moves an import that still uses the other entry.
  
  A kit no longer publishes a `/features` barrel. Import each factory from its own subpath. A React kit's `/features` only forwarded `@adapttable/react/features`, so those imports move there. `adapttable migrate-v4` rewrites both.
  
  A table takes `data` or a `source` and infers no tier from its other props. A server table builds its source with `useServerData` (React, Vue) or `injectServerData` (Angular) and passes it as `source`; the table props `mode`, `onQueryChange`, `total`, `aggregates`, `responseKey`, `supports`, `facetKeys` and `facets`, and React's `DataModeProps`, are gone. `onViewChange` tells a table over `data` what the reader changed. `serverFilterKeys({ columns, filters })` gives a server source the filter keys its first request needs. A table over `data` no longer ships the server tier: the Unstyled table loads 1.8 KiB less up front and 5.9 KiB less in total in each framework. `adapttable migrate-v4` reports every table that passes the removed props.
  
  Filter placement, column rename, and cell cut, paste and fill are options of `filters()`, `headerFilters()`, `columnMenu()` and `cellNavigation()`. A table prop no longer sets them. `isCellFlashing` stays on the table: it marks cells the base already draws. Vue's `DataTable` no longer accepts `onCellCut`, `onCellPaste`, `onCellFill` or `onColumnRename`.

### Patch Changes

- 1ea5a0b: The Angular table view builds a feature's state only while that feature is composed: `commandPalette` and `contextMenu` are `undefined` unless their feature is composed, and `rowMutations` is `undefined` unless row actions wire an add, duplicate or delete handler. The palette's and the menu's props are built by code their features bring (`withCommandPaletteView` and `withContextMenuView` on `@adapttable/angular/adapter`, which every kit's `commandPalette()` and `contextMenu()` apply), so a plain table neither ships nor runs it, and every kit's template draws those regions behind the same check.
- Updated dependencies [b94b20c]
- Updated dependencies [bc19944]
- Updated dependencies [7dbd509]
- Updated dependencies [06e676e]
- Updated dependencies [72b4cde]
- Updated dependencies [35abf7a]
- Updated dependencies [1ea5a0b]
- Updated dependencies [35a1ec0]
- Updated dependencies [ee0f202]
- Updated dependencies [536aa89]
- Updated dependencies [cb9f9db]
- Updated dependencies [da4baa0]
- Updated dependencies [bee0c9f]
- Updated dependencies [636d0ad]
- Updated dependencies [8af4736]
- Updated dependencies [633e23c]
- Updated dependencies [ed8a86d]
- Updated dependencies [a96cfee]
- Updated dependencies [31e5510]
- Updated dependencies [fbc52e8]
- Updated dependencies [ffd1a07]
- Updated dependencies [4effc96]
- Updated dependencies [eb084d0]
- Updated dependencies [5b7bc3c]
- Updated dependencies [b36d160]
- Updated dependencies [3b2a5bd]
  - @adapttable/angular@0.12.0

## 0.5.0

### Minor Changes

- 6bee472: Filters can be composed with only the widgets a table draws. `filtersWith([textFilterWidget, rangeFilterWidget])` from any kit's filters entry is the `filters` feature with those fields alone, so the other widgets stay out of the bundle: a text-only filter form is 4.4 KiB lighter on MUI, 1.3–2.4 KiB on the Vue kits and 4.8 KiB on the Angular native kit (min+gzip). Each kit exports `textFilterWidget`, `booleanFilterWidget`, `selectFilterWidget`, `multiSelectFilterWidget`, `checklistFilterWidget` and `rangeFilterWidget`; a filter whose widget was not composed throws, naming the widget to add. `filters` keeps drawing every widget.

### Patch Changes

- Updated dependencies [6bee472]
  - @adapttable/angular@0.11.0

## 0.4.1

### Patch Changes

- fb0e3af: Doc comments name a link target only when the entry point that publishes the comment exports it; any other name is written as code. Editor hovers and the API reference show no broken links.
- Updated dependencies [75dbf94]
- Updated dependencies [fb0e3af]
- Updated dependencies [2582d80]
  - @adapttable/angular@0.10.0

## 0.4.0

### Minor Changes

- 39057e0: Tables follow their UI library's app-wide settings. An explicit `dir`, `labels`, `density` or `size` still wins, and a setting the app left at its default stays with the page:
  
  - Ant Design: ConfigProvider direction, locale, component size and `theme.token.motion`.
  - Chakra: `LocaleProvider`. Mantine and Base UI: `DirectionProvider`. MUI: a right-to-left `theme.direction`.
  - Element Plus: `ElConfigProvider` locale and size. Naive UI: `n-config-provider` locale, `rtl` and table size. Nuxt UI: a parent `UApp` locale and `dir`. Quasar: the active language pack and its `rtl`. Reka UI and shadcn-vue: a parent `ConfigProvider`'s direction and locale. Vuetify: the locale, its RTL map and `defaults.global.density`.
  - Angular Material, Angular CDK, Angular Aria and Spartan: CDK `Directionality`. NG-ZORRO: `Directionality`, a provided `NZ_I18N` locale and `NZ_CONFIG` table size. ng-bootstrap: `NgbConfig.animation`. Taiga UI: `TUI_LANGUAGE` and reduced or disabled animation.
  
  A followed locale loads only that language's labels, the first time it is seen, so a plain table carries no label data. Server rendering and the first client render show the current labels until the language arrives; pass `labels` to render it from the first paint. `@adapttable/i18n/load` exports `loadLabels(locale)`, and `useLocaleLabels` in `@adapttable/react/adapter` and `@adapttable/vue/adapter` turns a library locale into those labels for a kit.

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
- 68db6b2: Cell editors hand their focus target to the table after they render and again whenever it changes, and the editor layer and ngx-bootstrap's pager links attach their browser listeners only in the browser.
- 39057e0: Angular kits draw the desktop table and the phone cards through one structure, `AdaptDesktopStructure` and `AdaptMobileStructure`. Each kit still supplies its own table, rows, cells, cards and controls, and `AdaptDesktopTable` and `AdaptMobileCards` keep the same inputs.
  
  `injectTableSurfaceHost` from `@adapttable/angular/adapter` composes a lean structural table from the features it is given and returns a `TableSurfaceView`, with `editingBundleFor` and the surface tokens in `@adapttable/angular`; kit tables keep typing their view as `TableView`. `AdaptHeaderTemplate` and `AdaptHeaderTemplateSlot` let a kit declare its header cell inside its table template.
  
  `AdaptDesktopTableHost` and `AdaptMobileCardsHost` carry a kit table's inputs and scroll box, `AdaptTableSurface` is the base the structures share, `provideAdaptTableState()` provides the find, palette and context-menu state a kit's data table needs, and `scrollBoxStyle` is the scroll box's style rule.
  
  The Angular kits no longer list `@adapttable/core` as a dependency; their types name `@adapttable/angular`.
- 18dc6e2: A collapsed column group keeps the line under the header.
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
- 64069d0: Pinned columns paint their kit's surface in every kit, header and rails included, so cells scrolling beneath them no longer show through. In the Columns menu, a pinned column's pin button is filled with the kit's primary colour. Angular marks the expand, reorder and selection rails `data-pinned` while they stick with the start-pinned columns, as Vue does.
- 64069d0: A row action with an `icon` renders as an icon-only button in every Vue and Angular kit, its label kept as the accessible name. Vue kits read it through `rowActionContent` / `RowActionContent` (a vnode, component or glyph); Angular kits through `rowActionIcon` (an `ng-template` or a standalone component).
- 0fca0b0: Features are typed end to end.
  
  - `defineFeature` declares a feature with types: the table options it sets, the store slices and named actions it adds, the labels it needs and the URL params it owns. `featureState(features)` returns exactly the installed features' slices and actions.
  - The built-in feature factories in `@adapttable/core/binding` take typed parameters (edit handlers for the table's row type, row and bulk actions, extra and pinned rows, cell spans, filter definitions, edit history). `RowEditHandler`, `BatchEditHandler` and `EditHistoryInput` are exported from `@adapttable/core`, `/editing` and `/binding`.
  - Row callbacks are `RowCallback`s and slots that carry the row type are `RowSlotKey`s (`rowSlotKey`), so a column or state typed over your row type is assignable where a slot reads rows as `unknown`, and the row type is still inferred. The live slots are row slot keys with their fill types, exported from `@adapttable/core/binding` and `@adapttable/react/adapter`; grouping and resize props read structural events, so a framework's own events spread onto its elements as they are. New: `overlayFeatureOptions`.
  - Feature options and slot props reach the table without type casts in React, Vue and Angular. React's `filters` accepts filter definitions or a hand-built form; Angular's edit handlers are core's and its feature lists hold features typed for any row; Angular slot props read rows as `unknown`. Vue's `GROUP_ROW` is a row slot key (`GroupRowDraw`); `groupRowSlotKey()` is deprecated and returns it.
  - A kit's `standardFeatures({ filters })` takes its row type from a filter's `getValue` again, so `features={standardFeatures({ … })}` compiles on a typed table without a type argument. Vue's grouping panel compiles against the oldest supported Vue.
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [1ee0ea3]
- Updated dependencies [2ecf579]
- Updated dependencies [68db6b2]
- Updated dependencies [39057e0]
- Updated dependencies [39057e0]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [39057e0]
- Updated dependencies [64069d0]
- Updated dependencies [0fca0b0]
- Updated dependencies [64069d0]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [39057e0]
  - @adapttable/angular@0.9.0

## 0.3.1

### Patch Changes

- Updated dependencies [7dee39f]
  - @adapttable/core@3.13.1
  - @adapttable/angular@0.8.1

## 0.3.0

### Minor Changes

- 5b8adbd: The table takes `stickyHeader` and `stickyTop` inputs. A sticky header stays in view inside a `maxHeight` box, in a table that scrolls sideways, or on the page below an app bar of `stickyTop` pixels, and pinned rows sit below it.

### Patch Changes

- a353b2d: Each grouping chip shows its level, as in "1. Team · 2. Status".
- 3eb3845: Compact density draws NG-ZORRO's small table.
- 546758c: Selects, menus and popovers open inside the table while it is fullscreen, so they stay visible.
- b0fbee2: Pinned columns and pinned rows take the table's own surface in both NG-ZORRO themes, so scrolled rows no longer show through them and the dark theme no longer draws them white.
- Updated dependencies [46f6212]
- Updated dependencies [5b8adbd]
- Updated dependencies [f009a47]
- Updated dependencies [d9bca8c]
- Updated dependencies [a3f3c45]
- Updated dependencies [91ea216]
- Updated dependencies [549ee08]
- Updated dependencies [702a702]
- Updated dependencies [7ee7489]
- Updated dependencies [b4f2c66]
- Updated dependencies [e50c6c8]
- Updated dependencies [2e930c2]
- Updated dependencies [858ef5b]
  - @adapttable/angular@0.8.0
  - @adapttable/core@3.13.0

## 0.2.7

### Patch Changes

- ffc8540: Opening a cell editor no longer changes the table's layout: the column keeps its width, the row keeps its height, and the editor fits inside its cell in every kit and density.
- Updated dependencies [e3e40e7]
- Updated dependencies [ffc8540]
  - @adapttable/core@3.12.0
  - @adapttable/angular@0.7.0

## 0.2.6

### Patch Changes

- Updated dependencies [0f1df5a]
  - @adapttable/angular@0.6.2

## 0.2.5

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
- 07b4440: Improve mobile cards with responsive field tiles, clearer identity and action sections, native kit surfaces, larger mobile action targets, and readable light and dark theme labels. Preserve automatic mobile cards and the explicit horizontal table option. Fix horizontal table scrolling in Reka UI and mobile action contrast in Taiga UI. Mobile selection, Save/Cancel and hierarchy controls also receive comfortable native touch surfaces. Restore visible loading placeholders and shared loading parts across Angular kits.
- Updated dependencies [b33a9ee]
- Updated dependencies [426d44f]
  - @adapttable/core@3.11.0
  - @adapttable/angular@0.6.1

## 0.2.4

### Patch Changes

- 66aa1f8: Make descending sorting reachable from mobile cards with each kit's native direction button. Preserve the selected column, localized labels, keyboard activation and shared URL/Saved Views state.
  
  The Angular binding adds the protected `AdaptDataTableShell.sortDirection()` transition for native adapter templates.
- Updated dependencies [019364c]
- Updated dependencies [753873b]
- Updated dependencies [66aa1f8]
- Updated dependencies [c201ffb]
- Updated dependencies [330566b]
- Updated dependencies [d35c348]
- Updated dependencies [d7ddec5]
  - @adapttable/angular@0.6.0
  - @adapttable/core@3.10.0

## 0.2.3

### Patch Changes

- c8d10ab: Align assistant headers, composers, conversation alignment and viewport placement with the Mantine reference while retaining each adapter's native controls. Correct native dialog offsets, mobile focus handoff and nested shortcuts dismissal.
- Updated dependencies [c8d10ab]
  - @adapttable/angular@0.5.2

## 0.2.2

### Patch Changes

- eaac515: Give column resize handles visible, focusable targets at their header's inline edge. Kit theme tokens provide the grip and focus colors, while logical positioning supports both text directions.
- 62c9b3f: Keep editable Vue cell values as their accessible names, with editing instructions provided as descriptions. Reduce button chrome on Vue Unstyled, Element Plus, Reka UI and Nuxt UI cell activation controls, and align the native Vue search icon with its input.
  
  Give unlabeled mobile card values the full row width and clear heading emphasis in all eight Vue adapters.
  
  Restore visible keyboard focus on Angular editable cells without resetting the focus styles supplied by their native controls.
  
  Arrange Vue grouping and aggregation controls in compact, responsive rows with visible section labels, bounded selects, and borderless aggregation pickers. Preserve each kit's own controls and consumer class hooks. Give Element Plus column-menu icon buttons usable hit areas and keep Quasar resize handles visually light without reducing their drag targets.
  
  Keep Angular aggregation labels, operations and removal controls aligned, and add spacing and a visible grouping label across all nine adapters.
  
  Expose stable, visible grouping insertion targets during pointer drags and a clearly marked removal target in Vue and Angular adapters. Respect kit theme colors and highlight the current destination without shifting the chips. Restore native pointer dragging from Naive UI buttons, including grouping handles and sortable headers.
  
  Style active Vue filters as wrapping chips instead of browser-default lists, preserve native remove/clear controls, and provide phone-sized touch targets. Separate group labels from counts, and reduce the chrome on Naive UI sort and group-toggle buttons.
- Updated dependencies [7bedef1]
- Updated dependencies [29ff08e]
- Updated dependencies [9213f9a]
  - @adapttable/angular@0.5.1
  - @adapttable/core@3.9.1

## 0.2.1

### Patch Changes

- 00df62b: Constrain native Bootstrap and NG-ZORRO column menus to the available room beside their triggers and keep the complete menu scrollable on short viewports. Keep NG-ZORRO's native filter popover host aligned with CDK viewport coordinates across scrollbar gutters and viewport resizing.
- 2098049: Keep Angular selection, row-reorder and expand columns compact in wide tables and both reading directions. Preserve native control targets and give unused width to data columns instead of auxiliary controls.
  
  Give NG-ZORRO, CDK and Taiga UI column menus aligned rows, readable column names and native control targets.
  
  Keep Vuetify's filter trigger accessible name stable when its native menu adds an owned dialog to the accessibility tree.

## 0.2.0

### Minor Changes

- f7f62c6: Allow Angular column `headerActions` to render host templates or components,
  alongside plain text. All nine native kits pass the current header context and
  place the action outside the sortable caption. Export `AdaptHeaderActions` for
  custom adapter structure. Header actions appear in desktop headers; mobile cards
  keep their existing presentation.

### Patch Changes

- 7e33aa2: Organize the Angular 0.5 binding around canonical public entries: application
  hooks, column/rendering contracts, composition and `AdaptCellTemplate` at the
  root; headless factories/options under `/features`; structural Chrome, kit models,
  directives and controllers under `/adapter`. Specialized formula, pivot, router,
  sparkline and stream entries retain their declaration and DI-token identities.
  
  All nine native kits and Angular AI consume those entries; kit feature imports
  remain unchanged. Custom renderers/adapters must update binding imports using
  the migration guide. Each entry re-exports the public types its signatures return.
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
- Updated dependencies [7e33aa2]
- Updated dependencies [f7f62c6]
- Updated dependencies [f81d849]
- Updated dependencies [32e1255]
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
  - @adapttable/angular@0.5.0
  - @adapttable/core@3.9.0

## 0.1.1

### Patch Changes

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
- 143d5bf: Align the native search prefix and header controls, use compact text-style sort buttons, and give pinned body cells an opaque background so scrolling columns cannot bleed through them.
- Updated dependencies [089d5d5]
- Updated dependencies [143d5bf]
- Updated dependencies [0a9cb40]
- Updated dependencies [8d1e749]
  - @adapttable/angular@0.4.0
  - @adapttable/core@3.8.1

## 0.1.0

### Minor Changes

- 42a4349: Prepare the first public release of `AdaptDataTable`, `standardPreset()` and feature entry points rendered with NG-ZORRO controls, including mobile cards, localized labels, scoped RTL and optional assistant UI.
  
  Preserve requested pages during query loading, dismiss nested overlays in the correct Escape order, retain combobox focus during pointer interactions and keep fill handles visible. Host callbacks own data changes and resized widths; XLSX/PDF downloads preserve selected rows and requested visible/all-column scope. Requires Angular 22 and its Node.js range (`^22.22.3 || ^24.15.0 || >=26.0.0`), NG-ZORRO `^22.1.1` and the declared Angular/CDK peers.

### Patch Changes

- Updated dependencies [42a4349]
- Updated dependencies [6fd7108]
  - @adapttable/core@3.8.0
  - @adapttable/angular@0.3.0
