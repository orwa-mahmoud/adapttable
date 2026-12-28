# @adapttable/vuetify

## 1.0.1

### Patch Changes

- Updated dependencies [dccb9e3]
  - @adapttable/vue@1.0.1

## 1.0.0

### Major Changes

- 52dc9e7: Vue and Angular are 1.0: the bindings and their 22 kits are stable, and a breaking change from here comes in a major version. Nothing changes in your code from 0.13 (Vue) and 0.17 (Angular).

### Patch Changes

- a3b342f: A Vue table follows what the app declares now:
  
  - Rows and columns added to or removed from the app's own `ref([])`, with `push`, `splice` or an index assignment.
  - `useFilter`, `useSort`, `useSearch`, `usePagination` and `useViews` in the component that also draws the table.
  - The handlers and options of `rowReorder()`, `views({ modes })`, `rowActions([...])` and `groupAggregates` when they are declared again, also while a question is open.
  - A feature added to a table on screen starts with its own options, and a filter's loaded choices stay while its loader runs again.
  - After `KeepAlive`, a term typed just before the page left filters the table. After a retried load, a windowed table scrolls on.
  - A page drawn on a server is the page the browser shows first: pinned rows stand in their place, and row actions, "Add row", Undo and Redo are there, turned off until the page is live. Resize handles and column checkboxes keep their place too. A load-more list starts at its first rows, and a link with `?find=` opens the find bar without a hydration warning.
- a3b342f: The keyboard and screen readers:
  
  - The keyboard stays where the reader works once a press is done: in the pager, on a moved or pinned row, on the row after a deleted one, and beside Undo, Redo, Print, Export, "Clear all", saved views, column pins, filter conditions and a saved batch of edits.
  - A row that moves as live data arrives keeps the focus of its open editor, checkbox or button. When live data removes the row, the focus goes to the same control of the row now in its place.
  - The side panel's arrow keys take the keyboard to the tab they open, and follow a right-to-left table.
  - Ctrl+K opens the palette of the table the reader is in, and of the first table on the page while the focus is in none.
  - While a filters panel has the keyboard, Ctrl+K opens the palette over it and Ctrl+F opens nothing behind it.
  - A screen reader hears where a moved row went: "Row moved from 1 to 2".
  - An arrow key draws the two rows the focus moves between, whatever is on screen.
  - Ant Design Vue, BootstrapVueNext and Element Plus: the command palette opens with the keyboard in its search field, and closing it gives the keyboard back.
- 474f24c: - A destructive entry of the right-click menu carries `data-danger`, so one stylesheet rule reaches it in every Vue kit.
  - Quasar: the row actions menu is a named menu, opens on its first action and answers the arrow keys. The column menu keeps each column on one line on a phone, and the select-all line spaces its text and button.
  - Vuetify: opening a filter panel takes the keyboard into it, from the toolbar and from a column.
  - Vuetify: a column that is not sorted shows its arrow only while its title is pointed at or focused, as in `VDataTable`.
  - Vuetify: a side panel with tabs hydrates without a warning.
- 474f24c: Rows, cells and groups:
  
  - `tree({ selectDescendants: true })` ticks a whole branch with its parent, open or folded, in the table and on cards, and marks a parent of which only some rows are ticked. A branch whose rows are being fetched carries `data-loading` on its control, for a style of your own.
  - Copy, paste and fill act where the reader clicked last, also when the click lands on the text of an editable cell. Dragging over that text selects.
  - A table inside a row keeps to itself: Ctrl+F opens the find bar of the table the reader is in.
  - A grouped table, which shows every row, offers no page size. A long column name breaks inside its chip in the grouping panel, and the chip is as tall as its buttons.
  - A failed load shows the message the server sent, in small text under "We couldn't load this data." A kit of your own gets it as `detail` in its `Error` slot.
  - A server source that supports grouping says nothing of grouping being unavailable while its groups load.
  - The Saved views menu draws its line only under saved views.
  - The row checkbox keeps its room in a table whose columns fit their container.
  - `classNames` reach the same parts in every kit, the filters drawer and its buttons and the row move controls included.
- Updated dependencies [47c8391]
- Updated dependencies [bd09170]
- Updated dependencies [47c8391]
- Updated dependencies [cb92e70]
- Updated dependencies [c31741d]
- Updated dependencies [e68576f]
- Updated dependencies [e61cee7]
- Updated dependencies [52dc9e7]
- Updated dependencies [a3b342f]
- Updated dependencies [a3b342f]
- Updated dependencies [474f24c]
  - @adapttable/vue@1.0.0

## 0.9.1

### Patch Changes

- @adapttable/vue@0.13.1

## 0.9.0

### Minor Changes

- 2ee542a: `columnLayout()` applies the layout a table is given: the hidden columns, order,
  pins, widths and names of `columnLayout` or `defaultColumnLayout`. It draws no control.
  Import it from `@adapttable/<kit>/column-layout`, or from
  `@adapttable/vue/features`.
  
  **Breaking:** a kit table applies those parts of a passed layout only when a
  layout feature is composed — `columnLayout()`, the columns menu, resizing,
  fitting, collapsible column groups, the context menu or Saved Views. A table
  with none of them draws its columns as they are declared, and says so in
  development. Add `columnLayout()` to its `features` to apply the layout.
  `collapsibleColumnGroups()` brings the group headings, their toggles and the
  layout.
- d534915: Vue tables use more of their library's own components, and phone cards read at a glance.
  
  - **Cards** open with the select control, the row's title (its first column with `mobileLabel: ""`) and the detail toggle, list one field to a line with the label beside its value, and end with reordering, editing and the row's actions. The nine styled kits draw them with the library's own card. A selected card takes the primary border, a long value wraps, and every control is a 44 px target. A kit of your own without a `Card` slot gets the same card.
  - With a `card` slot of your own, the card draws the detail toggle above your content, and the first field's `value` holds the value alone.
  - A filter panel shows the whole focus ring of its fields.
  - **Library components**: filter chips, the empty table, a failed load, the refresh line and icon-button hints. In Ant Design Vue, Element Plus, Vuestic UI, Vuetify and Quasar, date filters and date cells open the library's date picker; values stay `YYYY-MM-DD` text. Vuetify and Quasar open filters in their own dialog drawer, and Nuxt UI draws export progress with its progress bar.
  - **Editing**: Save and Cancel of a row, and the buttons of the batch bar, no longer touch. A cell editor takes the whole width of its cell, and an editable value that wraps starts at the line's start.
  - **Sorting**: a sorted column's header shows an arrow for its direction, and every other sortable column a faint one, in all kits. A header of your own reads that direction from `sortDir` with a single sort too.
  - **The assistant** waits as its reply will come: beside its own face, with three moving dots that hold still when the reader's system asks for less motion. Its Send, Stop and microphone buttons name themselves in a hint. The end of the conversation stays in view when a proposal arrives, a proposal scrolls where the window is low, and focus goes to the composer when Stop or a decided proposal leaves. Closing an assistant that was open from the start gives the focus back to the page. A long value in a receipt wraps, and the window stays inside a low screen in Reka UI, Ark UI and Headless UI.
  - **Selects** with nothing chosen say what they are for in the pivot, grouping and sort controls, and Ark UI and Headless UI selects show their arrow. On a phone the sort line keeps its label, choice and direction readable.
  - **Export**: the progress of a long export stays in the corner of the screen, so the toolbar and the rows keep their place. A class on `classNames.exportProgress` styles the card as before.
  - **Row reordering**: the drag column is as narrow as its grip, its header keeps its name for screen readers without drawing it, and every kit's grip shows six dots.
  - **Pivot**: a measure's name, aggregation and buttons share one line, each zone has a single frame that suits dark mode, and the grand total row keeps its label when the row headers have a custom renderer.
  - `classNames.filterHeaderInput` reaches the header filter's native input in Element Plus, Vuestic UI and Vuetify. `@adapttable/vue/adapter` gains `useElementClass`, which keeps a class on a native element a UI library draws inside its own wrapper.
  - `classNames.contextMenuSeparator` reaches the right-click menu's lines in Reka UI, Ark UI, Headless UI and shadcn-vue.
  - `classNames.filterHeaderButton` and `filterHeaderTrigger` reach the header filter button in Vuetify.
  - `classNames.filtersBackdrop` reaches the filter drawer's backdrop in Quasar, which carries the `filters-backdrop` part.
  - A multiple choice in the header's filter row is named with its column and what is chosen, such as "Status: Active".
  - For a kit of your own, `@adapttable/vue/adapter` gains the parts the kits share: `useManagedPanel`, `useCellEditorHost`, `useInheritedDirection`, `skeletonLoading`, `sortGlyph`, `pivotSlots` and the factory types, listed on the API page.
  - **Saved views**: one Escape closes one layer. It ends a rename, or clears the name typed for a new view, and the panel, dialog or menu around the field closes on the next one.
  - In a phone's list, a pinned row's card has the frame, the selected look and the 44 px controls of the other cards. The box that selects a group is a 44 px target, and groups, group totals and "more" sit on a card in every styled kit.
  - A card's open detail stands apart from the fields, a long label wraps inside its column, and the cards of Reka UI, Ark UI, Headless UI and the native kit draw one line above their actions.
  - The cards of a tree are indented by the same step at every level in Reka UI, Ark UI and Headless UI.
  - `@adapttable/vue/adapter` gains `touchTarget`, a 44 px label around a small control.
  - The list of a select in a cell editor opens above the table in Ant Design Vue, Element Plus, Naive UI, Nuxt UI and Vuestic UI, so a short table or a pinned column no longer cuts it off. The header filter row's select does the same. In Ant Design Vue, Element Plus, Naive UI and Nuxt UI so do the lists of the filter panel, drawer and header filter, and in Ant Design Vue and Element Plus their calendar: the panel's edge no longer cuts them off.
  - In fullscreen, the assistant opens inside the table: its launcher, window, drawer and examples. In Vuetify so do every select, menu, date picker and dialog of the table.
  - What opens from an overlay stands in front of it. In Nuxt UI, lists, drawers and dialogs open above the assistant's window, and above the sticky header in fullscreen. In Vuestic UI, hints show above the assistant and the Saved views panel, and a cell's calendar above pinned rows. In Ant Design Vue and BootstrapVue Next, the command palette covers an open panel in fullscreen. In Reka UI and Ark UI, a dialog dims the panel it was opened from.
  - The buttons that remove a grouping, an aggregation, a filter chip or a saved view are 44 px targets on a phone in every kit.
  - A phone list's totals sit on a card like the rows' in Ant Design Vue, BootstrapVue Next, Element Plus, Vuestic UI and Vuetify.
  - Every kit's `/assistant` entry exports the types of its approval props, such as `ActionApprovalPolicy` and `AgentApprovalProposal`.
  - Ark UI: a tap on Columns or Saved views while Filters is open closes Filters and opens the panel you tapped.
  - In the native kit, the grouping panel's remove area reads on a dark page: its text takes the page's own colour.
  - In Quasar, Vuetify and Headless UI, the dialog that asks before a row changes group has its question as its description, so a screen reader reads it.
  - The column menu's show and pin buttons and the fullscreen button say what a press does. A stylesheet that reads `aria-pressed` on them reads `data-active` instead.
  - The page scrolls back to the table's top when the search, sort, filters or page change while that top is out of view. `scrollTopGap` sets the space above it, and `scrollToTopOnChange={false}` turns it off.
  - With `headerFilters()`, the filter panel keeps the AND/OR builder and leaves the fields to the headers; phone cards keep the fields in the panel. `filters(defs, { fields: true })` keeps them in both.
  - **Vuetify**: the Columns menu puts the focus in its search field once, as it opens, and leaves it alone when the list scrolls.
  - The assistant's shortcuts menu stays open when the assistant offers the same shortcuts again, and closes when they change. Reka UI's selects report their list as open or closed once for each change. `classNames` on `SavedViewsPanel` no longer appears as an attribute on the panel in Quasar, Reka UI, Ark UI, Headless UI and shadcn-vue.
  - **Element Plus, Quasar, Reka UI and shadcn-vue**: a dialog or a field of your own that a row's action or move opens keeps the focus while the menu closes.
  
  A library's date picker loads with the first date field, and in BootstrapVue Next and shadcn-vue the tooltip with the first hinted control in use, so a table with other filters carries neither.
  
  A plain table's first load is up to 1.4 KiB gzip smaller in eight kits, and up to 1.2 KiB larger in Ant Design Vue, BootstrapVue Next, Naive UI, shadcn-vue and Vuetify. One with `standardFeatures()` is 11.7 to 19.1 KiB larger.
- f59c5c4: **Breaking:** a plain table loads only what it draws: 7 to 10 KiB less code in every kit (gzip, Vuetify 59.2 → 51.2 KiB). The parts below come with a feature. `standardFeatures()` includes them (with it a table loads 10 to 18 KiB more than before, for what its features gained in this release), and `npx @adapttable/cli migrate-v6` adds them to your tables. The [upgrade guide](https://adapttable.orwamahmoud.com/vue/migrating-to-0-13/) shows each change before and after.
  
  - **Address:** add `urlState({ key, adapter })` from `/url-state` to each table whose page, sort, search and filters a link should hold. It replaces `url-key`, `url-adapter` and `url-sync`. Without it the view stays in memory, and nothing else tells you.
  - **Phone cards:** add `cards()` from `/cards`. Without it the table scrolls sideways on a phone.
  - **Search field:** add `search()` from `/search`.
  - **Row checkboxes and row actions:** import `selection`, `bulkActions`, `rowActions` and `rowPinning` from the kit's own entries. The ones on `@adapttable/vue/features` draw nothing. `columnSelectionCheckbox()` and `selectionStats()` no longer add row checkboxes.
  - **Column groups:** import `collapsibleColumnGroups` from the kit's `/column-groups` entry. The one on `@adapttable/vue/features` draws a plain button.
  - **Props that are features:** `multi-sort`, `fit-columns` and `collapsible-column-groups` are `multiSort()`, `fitColumns()` and `collapsibleColumnGroups()`.
  - **Sorting is a list:** `sortLevels` and `setSortLevels` replace `sortBy`, `sortDir` and `setSort`. Older links and saved views still open sorted.
  - **Features and kits of your own:** one that fills the status strip extends `statusBar()` or `selectionStats()`, and one that sets `filterEngine` extends `filters()`. A kit hands its card, search field, checkbox, row actions and group toggle to the `createAdapter…Feature` builders.

### Patch Changes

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
- 96476e1: Every type a kit hands back resolves in an app that installs only the kit, with pnpm too. Row detail, batch editing, the approval strip and the pager slot no longer read as `any` there. The assistant entries of the Vue kits name the types of `@adapttable/vue` in place of a copy of their own, so a value typed by one fits the other.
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
- d534915: A change to one row's data redraws that row alone in every Vue kit, on desktop and on phone cards, also with windowing, grouping, tree rows, row details, pinned rows or row styling. A host component that renders again redraws no row, a dragged row redraws only the rows whose marks change, and a table with `virtualizeColumns` keeps its rows while it scrolls down. One changed row among 100 phone cards takes 5 to 7 ms at 4× CPU slowdown instead of 10 to 28, and in a window of 1,000 rows 8 to 12 ms instead of 14 to 20.
  
  **Breaking:** a change to a row needs a new row object, or a reactive one. Writing to a plain row object and handing over a new array that holds the same object no longer redraws the row in a table with one of those features: replace `row.score = 40` with a copy, `{ ...row, score: 40 }`.
- d534915: Vue tables answer as the React and Angular ones do.
  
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
- d534915: A Vue table does less work each time it draws.
  
  - Row selection, pinned and sized columns, cell navigation, find, editing and row reorder load their code only when one of their features is composed. `feature()` brings the code for the options it sets. A feature object written by hand that sets `selectable` needs `selection()` or `feature()` beside it, and development says so.
  - Naive UI, Nuxt UI and Quasar draw a body cell as the kit's own cell component, without a wrapper: a page of 200 rows by 10 columns takes about a third less time.
  - Features written inline in a template, `:features="[editing(save)]"`, no longer draw every row again each time the host component renders.
  - A windowed table redraws only the rows a scroll brings in and builds its headers once, and a desktop table no longer builds its cards. `@adapttable/vue/adapter` gains `tableCellProps` for kits that draw their own cells.
  - Ark UI and Vuestic UI mount a row's action menu when it is first used, and Reka UI, shadcn-vue, Ark UI and Headless UI mount a row's move confirmation when a move first asks for one.
  - Ant Design Vue, Vuestic UI and BootstrapVue Next carry no language loader, 3.2 to 3.8 KiB gzip, and emit no language files: these kits read no locale from their UI library. Pass `locale` and `labels` to `DataTable` as before.
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [23b155b]
- Updated dependencies [57c879c]
- Updated dependencies [069559c]
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [5e18fb7]
- Updated dependencies [5cdc4b0]
- Updated dependencies [93e3c64]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [96476e1]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [2ee542a]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [f59c5c4]
  - @adapttable/vue@0.13.0

## 0.8.1

### Patch Changes

- Updated dependencies [218c3e1]
  - @adapttable/vue@0.12.1

## 0.8.0

### Minor Changes

- c3ebaac: A table can leave its pager out with `pager={false}` and keep paging, and a page can draw the kit's own pager anywhere: every kit exports `PaginationFooter`, fed by `usePagination(link)` in React and Vue or `injectPagination(link)` in Angular.
- c3ebaac: One API across React, Vue and Angular. Feature factories take an options object: `cellSpan(getCellSpan, { appearance })`, `print(onPrint, { button })`, `rowDetail(render, { defaultExpandedRowIds })` and `nestedTable(nested, { defaultExpandedRowIds })`. Spanning column headers draw when the table composes `columnGroups()` or `collapsibleColumnGroups()`, which every kit exports from its `/column-groups` entry; without either, the leaves share one header row. `EditingOptions` types the options of `editing`, `rowEditing` and `batchEditing` in every binding.
  
  Names follow one rule: a hook `useX` takes `UseXOptions`, an Angular `injectX` takes `XInjectOptions`. React's `flattenReactColumnTree` is `flattenColumns`; Angular's `injectRowSelection` is `injectSelection`, `injectTableEditHistory` is `injectEditHistory`, `filterOptionsFor` is `injectFilterOptions`, and every `inject*` takes `{ injector }`. Kit machinery (pin styles, row-pin and row-action keys, shortcuts, filter-chrome helpers) lives on each binding's `/adapter` entry. Every binding's main entry serves the same core names, and Vue gains `useTableData`, `useTableVirtualization`, `useHighlight`, `useEditConflict`, `useBulkActionRunner` and the media composables. `npx @adapttable/cli migrate-v5 src` rewrites the renamed and moved imports.

### Patch Changes

- 6b3c64a: Spartan's stylesheet works without a Tailwind build, Angular tables no longer report a ResizeObserver loop, and Vue header filter triggers show an icon instead of label text. MUI sort headers are real buttons. `filterFields: true` shows the filter fields even with header filters on, and an editor written as `{ type: "number" }` resolves to the built-in editor. Exact peer pins on Angular Aria, ngx-bootstrap, Taiga UI and Quasar are now caret ranges.
- c3ebaac: Smaller and faster tables. A table without column groups ships no header planner (175 of 197 measured tables are 227 to 742 B gzip smaller), every Vue kit table is 0.6 to 0.7 KiB gzip smaller, Angular draws 1,000 phone cards in 1.3 s instead of 6.3 s, and a keystroke filters 50,000 rows in 3.1 ms instead of 8.2 ms.
- Updated dependencies [6b3c64a]
- Updated dependencies [db6abf3]
- Updated dependencies [c3ebaac]
- Updated dependencies [c3ebaac]
- Updated dependencies [c3ebaac]
- Updated dependencies [9c97e3d]
  - @adapttable/vue@0.12.0

## 0.7.2

### Patch Changes

- @adapttable/vue@0.11.2

## 0.7.1

### Patch Changes

- @adapttable/vue@0.11.1

## 0.7.0

### Minor Changes

- edcffb6: `filtersDeclared(widgets, specs)` is the named opt-in beside `filtersWith`: it builds the filter engine from the specs the caller passes and nothing else. `filters` and `filtersWith` keep the engines they already use. Core exports `filterEngineForDeclared`; every kit's `filters` entry exports `filtersDeclared`. A filter whose type is missing from the declared list warns once, matches every row, and draws no field or chip.

### Patch Changes

- a2c5387: New entries `@adapttable/vue/adapter/headless-rows`, `@adapttable/vue/adapter/grouping-panel`, `@adapttable/vue/adapter/row-reorder` and `@adapttable/vue/adapter/grouping-mount`. A plain Vue table no longer loads the grouping, row reorder or headless row code: the Vue Unstyled table's first load is 1.8 KiB smaller. `@adapttable/vue/adapter` still exports every name it did.
- Updated dependencies [99880dc]
- Updated dependencies [edcffb6]
- Updated dependencies [bfe0c9a]
- Updated dependencies [1fd13dd]
- Updated dependencies [a2c5387]
- Updated dependencies [4c13cc9]
- Updated dependencies [3788322]
- Updated dependencies [1e669e0]
  - @adapttable/vue@0.11.0

## 0.6.6

### Patch Changes

- Updated dependencies [067648a]
  - @adapttable/vue@0.10.2

## 0.6.5

### Patch Changes

- Updated dependencies [1ca751d]
  - @adapttable/vue@0.10.1

## 0.6.4

### Patch Changes

- Updated dependencies [c30bc2e]
- Updated dependencies [c30bc2e]
  - @adapttable/vue@0.10.0

## 0.6.3

### Patch Changes

- cbef136: README examples declare a column by its `key` alone and add a `header` or `accessor` only where the caption or the cell value differs from what the key gives.
- Updated dependencies [61b6f95]
  - @adapttable/vue@0.9.1

## 0.6.2

### Patch Changes

- 89fc463: The column header's rename button is a quiet pencil after the column name, and it opens a compact editor: the field, a primary Save and a quiet Cancel on one row. Column-menu pin buttons show a pin in every kit. `ColumnMenuButtonProps` gains optional `variant` (`"primary"` or `"quiet"`) and `compact`, which each kit maps to its own button.
- Updated dependencies [89fc463]
- Updated dependencies [fc4d824]
  - @adapttable/vue@0.9.0

## 0.6.1

### Patch Changes

- Updated dependencies [ea5761c]
  - @adapttable/vue@0.8.1

## 0.6.0

### Minor Changes

- bee0c9f: `@adapttable/core/binding` no longer re-exports a value that `@adapttable/core` already exports and that the binding entry's own signatures do not name. Import `visibleColumns`, `filterLabel`, `aggregate`, `declaredAggregates`, `computedAggregateKeys`, `autoSizeColumns`, `cellValue`, `conditionToExtra`, `sourceCapabilities`, `treeColumnKey`, `approvalArgumentPairs` and `approvalValueText` from `@adapttable/core`. `adapttable migrate-v4` moves those imports.
  
  `applyTableFeatures` is only on `@adapttable/react/features`. `useTableFeatures` is only on `@adapttable/react/adapter`. `adapttable migrate-v4` moves an import that still uses the other entry.
  
  A kit no longer publishes a `/features` barrel. Import each factory from its own subpath. A React kit's `/features` only forwarded `@adapttable/react/features`, so those imports move there. `adapttable migrate-v4` rewrites both.
  
  A table takes `data` or a `source` and infers no tier from its other props. A server table builds its source with `useServerData` (React, Vue) or `injectServerData` (Angular) and passes it as `source`; the table props `mode`, `onQueryChange`, `total`, `aggregates`, `responseKey`, `supports`, `facetKeys` and `facets`, and React's `DataModeProps`, are gone. `onViewChange` tells a table over `data` what the reader changed. `serverFilterKeys({ columns, filters })` gives a server source the filter keys its first request needs. A table over `data` no longer ships the server tier: the Unstyled table loads 1.8 KiB less up front and 5.9 KiB less in total in each framework. `adapttable migrate-v4` reports every table that passes the removed props.
  
  Filter placement, column rename, and cell cut, paste and fill are options of `filters()`, `headerFilters()`, `columnMenu()` and `cellNavigation()`. A table prop no longer sets them. `isCellFlashing` stays on the table: it marks cells the base already draws. Vue's `DataTable` no longer accepts `onCellCut`, `onCellPaste`, `onCellFill` or `onColumnRename`.
- 636d0ad: A family composes every member of an area in one call and goes into `features` as one entry: `editingFamily(save)` from each kit's `/editing` (cell editing, dirty marks, edit history and undo controls), `filteringFamily(defs)` from `/filtering` (the filter panel and header filters) and `columnLayoutFamily()` from `/column-layout` (columns menu, resizing and fitting). Each family has its own entry, so a member imported alone still loads alone. `standardFeatures` is built from the column-layout and filtering families. A Vue or Angular kit's `/features` entry gathers the families with the other factories.
- 97ca02e: `classNames.actionButton` styles a row action and `classNames.tableStatusAnnouncer` the status announcer; the `rowAction` and `status` keys are gone from Vue's `DataTableClassNames` and every Vue kit.
- 97ca02e: Every Vue kit serves `exportCsv` from its `/export` entry only; the `/export-csv` entry is gone. `/export-pdf` and `/export-xlsx` stay separate, so a CSV table never loads a PDF or Excel writer: Vue Unstyled with `/export` measures 62.1 KiB gzip.
- 3b2a5bd: Each Vue feature with a toolbar control adds its own toolbar entry. Density, fullscreen, saved views, the column menu, undo/redo, find, the command palette, export and print read the state they publish and draw their kit control; the shell names none of them. `TOOLBAR_EXTRAS` takes `ToolbarEntryProps`, `toolbarEntry` and `FeatureSlotDrawer` build an entry, a kit's filters trigger and panel fill `FILTERS_PANEL`, and `UNDO_REDO_CONTROL` takes `UndoRedoControlProps` in place of `ToolbarExtrasSlotProps`. The shell's `toolbarExtrasProps` and `hasActionToolbar` are removed.
  
  A feature's `rank` places its fills in a slot several features fill, lower first, then feature id. Saved views and the column menu lead the toolbar, so every Vue kit draws Filters, Saved views, Columns, Density, Export, Find, Fullscreen, Print and Undo/Redo in that order. Core names `UndoRedoToolbarProps`, and `adapttable migrate-v4` reports the removed Vue names.

### Patch Changes

- Updated dependencies [e0ed9dd]
- Updated dependencies [ee0f202]
- Updated dependencies [536aa89]
- Updated dependencies [9c18ce9]
- Updated dependencies [cdbba81]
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
- Updated dependencies [4effc96]
- Updated dependencies [eb084d0]
- Updated dependencies [5b7bc3c]
- Updated dependencies [3c15620]
- Updated dependencies [97ca02e]
- Updated dependencies [d174bb1]
- Updated dependencies [3b2a5bd]
- Updated dependencies [9382e94]
- Updated dependencies [054986e]
  - @adapttable/vue@0.8.0

## 0.5.0

### Minor Changes

- 6bee472: Filters can be composed with only the widgets a table draws. `filtersWith([textFilterWidget, rangeFilterWidget])` from any kit's filters entry is the `filters` feature with those fields alone, so the other widgets stay out of the bundle: a text-only filter form is 4.4 KiB lighter on MUI, 1.3–2.4 KiB on the Vue kits and 4.8 KiB on the Angular native kit (min+gzip). Each kit exports `textFilterWidget`, `booleanFilterWidget`, `selectFilterWidget`, `multiSelectFilterWidget`, `checklistFilterWidget` and `rangeFilterWidget`; a filter whose widget was not composed throws, naming the widget to add. `filters` keeps drawing every widget.

### Patch Changes

- Updated dependencies [6bee472]
  - @adapttable/vue@0.7.0

## 0.4.1

### Patch Changes

- Updated dependencies [2582d80]
  - @adapttable/vue@0.6.0

## 0.4.0

### Minor Changes

- 0fca0b0: Each entry point serves one audience, and the three bindings publish the same ones.
  
  - `@adapttable/core`'s main entry advertises the names a table reaches for. 651 names only the bindings use, or that no table, guide or example uses, are exported from `@adapttable/core/binding` (internal to AdaptTable packages) and stay on the main entry as deprecated aliases of the same value or type, so existing imports keep working. Undeprecated main-entry names: 1,494 → 845. The bindings take that machinery from `@adapttable/core/binding`.
  - React's main entry moves the 41 names only kits use to `@adapttable/react/adapter`, with deprecated aliases left on the main entry.
  - `@adapttable/react/pdf`, `/xlsx` and `@adapttable/angular/pdf`, `/xlsx` carry `exportPdf` / `exportXlsx` and core's PDF and XLSX helpers, as `@adapttable/vue` does; Angular's `exportPdf` and `exportXlsx` on `/features` are deprecated. Every Vue kit publishes the same entry points (`/export-csv`, `/export-pdf`, `/export-xlsx`, `/columns`, `/rows` where they were missing).
  - New on the bindings so hosts and kits do not reach into core: `applyRowPatches`, `updateRow`, `createMemoryAdapter` on `@adapttable/angular`; `createTableEngine` on `@adapttable/vue`; `treeRowAria` / `treeTableAria` on `@adapttable/react/adapter`. New on core: `filterTreeConditionChips`, `checklistSlice`, `nextChecklistViewport` (the three bindings' chips and checklists are built on them) and `EditableCellEditorCtrl`.
- 39057e0: Tables follow their UI library's app-wide settings. An explicit `dir`, `labels`, `density` or `size` still wins, and a setting the app left at its default stays with the page:
  
  - Ant Design: ConfigProvider direction, locale, component size and `theme.token.motion`.
  - Chakra: `LocaleProvider`. Mantine and Base UI: `DirectionProvider`. MUI: a right-to-left `theme.direction`.
  - Element Plus: `ElConfigProvider` locale and size. Naive UI: `n-config-provider` locale, `rtl` and table size. Nuxt UI: a parent `UApp` locale and `dir`. Quasar: the active language pack and its `rtl`. Reka UI and shadcn-vue: a parent `ConfigProvider`'s direction and locale. Vuetify: the locale, its RTL map and `defaults.global.density`.
  - Angular Material, Angular CDK, Angular Aria and Spartan: CDK `Directionality`. NG-ZORRO: `Directionality`, a provided `NZ_I18N` locale and `NZ_CONFIG` table size. ng-bootstrap: `NgbConfig.animation`. Taiga UI: `TUI_LANGUAGE` and reduced or disabled animation.
  
  A followed locale loads only that language's labels, the first time it is seen, so a plain table carries no label data. Server rendering and the first client render show the current labels until the language arrives; pass `labels` to render it from the first paint. `@adapttable/i18n/load` exports `loadLabels(locale)`, and `useLocaleLabels` in `@adapttable/react/adapter` and `@adapttable/vue/adapter` turns a library locale into those labels for a kit.

### Patch Changes

- 0fca0b0: Editing, filtering and layout behave the same in every framework.
  
  - Row editing and batch editing apply `validateRow` in React and Angular as in Vue: a refused row is not saved and its message shows. `rowEditorControl` and `batchEditorControl` are on `@adapttable/core`.
  - The "no results" view's "Clear all" clears the search as well as the filters (`clearSearchAndFilters` on `@adapttable/core/binding`, the React table chrome and the Angular table).
  - A pinned column stays put while the table scrolls sideways, past the expand, reorder, selection and actions columns at their rendered widths; in Vue those columns stick too, and an Angular table's minimum width holds them, so widening a column scrolls instead of squeezing. New: `readRailWidths` and `observeRailWidths` on `@adapttable/core/binding`, `railCellAttrs` and `TableRail` on `@adapttable/vue/adapter`.
  - A Vue row action that opens the row form (`editsRow`) renders only where row-mode editing gives it a form. Material's fill handle stays above a cell's content, and its saved-views panel fits a 320px screen with icon buttons. Vuetify's compact rows are 36px, with row actions on one line. Angular CDK cells take 6px of block padding when comfortable and 4px when compact.
  - In Vue, Ctrl or Cmd+Z on a control inside a cell undoes the last committed edit; an open editor keeps its own keys.
  - React's grouping panel shows a group total the app computes as the app set it.
  - ngx-bootstrap's edit activator fills its cell, so a double-click anywhere in a wrapped row opens the editor.
  - An editable cell taller than one line grows its edit button instead of spilling past it in Angular Material, Vuetify and shadcn-vue.
- 64069d0: Pinned columns paint their kit's surface in every kit, header and rails included, so cells scrolling beneath them no longer show through. In the Columns menu, a pinned column's pin button is filled with the kit's primary colour. Angular marks the expand, reorder and selection rails `data-pinned` while they stick with the start-pinned columns, as Vue does.
- 0fca0b0: A table redraws only what changed.
  
  - Selecting one row or editing one cell redraws that row alone in React, Vue and Angular. An edit the host writes back into `data` redraws only the edited row, with cell navigation and with selection on.
  - React's `useFrontendData`, `useServerData` and `useTableData` return the same source object while nothing in it changes, and a table with a column layout keeps its columns across renders that leave them unchanged, so a host re-rendering for its own state no longer re-renders every row.
  - Vue draws each body row and card in a component of its own (`tableRowView`, `keepTableControls`, `NO_CLASS_NAMES`); `rowAttrs` and `cardAttrs` take an optional `state` whose `selected` is used in place of the table's selection.
  - Angular writes row, cell and control attributes only when their value changes; a controlled `checked` or `value` the element changed is still put back.
  - A Vue table's sync option copy reads the raw record, so writing one option does not schedule another copy of the same record.
- 64069d0: A row action with an `icon` renders as an icon-only button in every Vue and Angular kit, its label kept as the accessible name. Vue kits read it through `rowActionContent` / `RowActionContent` (a vnode, component or glyph); Angular kits through `rowActionIcon` (an `ng-template` or a standalone component).
- 0fca0b0: A table ships only the code and strings it uses.
  
  - Strings: a plain table carries the base strings and each composed feature brings its own, so a plain kit table is 3–4 KiB gzip smaller in React, Vue and Angular. A host's `labels` still override any string, and `defaultLabels` still holds every string.
  - Server tier: its engine ships as its own file and loads the first time a table is on the server tier (`createLazyServerSource()` on `@adapttable/core/binding`). `mode="server"` and `onQueryChange` work as before: the first query goes out on mount while the engine loads beside it, and a query asking for aggregates follows the engine. A failed load reaches the app's error handler. Every plain table is about 2.4 KiB gzip smaller.
  - Production build: `@adapttable/core`'s default export condition compiles out every development warning; the `development` condition keeps them (Node needs `--conditions=development`). About 0.8 KiB gzip off every plain table.
  - A table without editing no longer carries the code that keeps an editor's focus across a responsive layout change (`notifyLayoutChange()` on `@adapttable/core/binding`), about 0.4 KiB gzip; `toggleGroupLeaves` no longer brings the grouping selection model into a table without grouping, about 0.1 KiB; `applyGroupLeafSelection` applies the same rule as `toggleIds`; bundlers drop the lookup tables of core modules a table does not use (the pivot entry 0.6 KiB smaller).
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
- a1638fa: Every Vue kit component declares its prop defaults by destructuring `defineProps`, with the same defaults as before.
- 64069d0: The Vue toolbar lays its controls out in the same order as React and Angular — host content, Filters, Saved views, Columns, then undo, find, display and export — whatever order the features were installed in. In every Vue kit the search icon sits inside the field and the controls sit at the end of the row.
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [39057e0]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [39057e0]
- Updated dependencies [0fca0b0]
- Updated dependencies [64069d0]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [39057e0]
- Updated dependencies [0e7e0bb]
- Updated dependencies [64069d0]
  - @adapttable/vue@0.5.0

## 0.3.3

### Patch Changes

- @adapttable/vue@0.4.1

## 0.3.2

### Patch Changes

- Updated dependencies [b4f2c66]
- Updated dependencies [2e930c2]
- Updated dependencies [5ff3cee]
- Updated dependencies [20122b2]
- Updated dependencies [e21f5a5]
  - @adapttable/vue@0.4.0

## 0.3.1

### Patch Changes

- 39b2e49: Select cell editors take keyboard focus when they open, so typing, arrow keys and Escape work at once and Escape returns focus to the cell.
- ffc8540: Opening a cell editor no longer changes the table's layout: the column keeps its width, the row keeps its height, and the editor fits inside its cell in every kit and density.
- Updated dependencies [e3e40e7]
- Updated dependencies [ffc8540]
  - @adapttable/vue@0.3.0

## 0.3.0

### Minor Changes

- 426d44f: Add `maxHeight` for bounded Vue table/card scrolling and a custom `card` body slot to all Vue kits, supplying prepared native field renderers and editors while retaining selection, expansion and row actions. Preserve active editor focus and text selection through responsive layout changes, and leave focus on explicit layout controls. Expose the neutral `preserveEditorFocusOnLayoutChange` binding helper. Connect React and Angular row-validation failures to the affected native editors.

### Patch Changes

- 07b4440: Improve mobile cards with responsive field tiles, clearer identity and action sections, native kit surfaces, larger mobile action targets, and readable light and dark theme labels. Preserve automatic mobile cards and the explicit horizontal table option. Fix horizontal table scrolling in Reka UI and mobile action contrast in Taiga UI. Mobile selection, Save/Cancel and hierarchy controls also receive comfortable native touch surfaces. Restore visible loading placeholders and shared loading parts across Angular kits.
- Updated dependencies [b33a9ee]
- Updated dependencies [426d44f]
- Updated dependencies [2bdf4e3]
  - @adapttable/vue@0.2.0

## 0.2.0

### Minor Changes

- d9f78ab: Add an optional `./features` entry collecting each kit's native feature factories and their existing signatures. Preserve individual feature subpaths and keep optional composition out of the base DataTable graph.

### Patch Changes

- d35c348: Align a single-column group caption with its leaf header and values, honor group alignment in Vue renderers, and let pivot configuration zones fill their container with responsive axis panels and a full-width measures panel. Keep explicit group alignment, spanning headers and native kit controls intact.
- Updated dependencies [330566b]
- Updated dependencies [d35c348]
  - @adapttable/vue@0.1.4

## 0.1.3

### Patch Changes

- c8d10ab: Align assistant headers, composers, conversation alignment and viewport placement with the Mantine reference while retaining each adapter's native controls. Correct native dialog offsets, mobile focus handoff and nested shortcuts dismissal.
- Updated dependencies [c8d10ab]
  - @adapttable/vue@0.1.3

## 0.1.2

### Patch Changes

- 62c9b3f: Keep editable Vue cell values as their accessible names, with editing instructions provided as descriptions. Reduce button chrome on Vue Unstyled, Element Plus, Reka UI and Nuxt UI cell activation controls, and align the native Vue search icon with its input.
  
  Give unlabeled mobile card values the full row width and clear heading emphasis in all eight Vue adapters.
  
  Restore visible keyboard focus on Angular editable cells without resetting the focus styles supplied by their native controls.
  
  Arrange Vue grouping and aggregation controls in compact, responsive rows with visible section labels, bounded selects, and borderless aggregation pickers. Preserve each kit's own controls and consumer class hooks. Give Element Plus column-menu icon buttons usable hit areas and keep Quasar resize handles visually light without reducing their drag targets.
  
  Keep Angular aggregation labels, operations and removal controls aligned, and add spacing and a visible grouping label across all nine adapters.
  
  Expose stable, visible grouping insertion targets during pointer drags and a clearly marked removal target in Vue and Angular adapters. Respect kit theme colors and highlight the current destination without shifting the chips. Restore native pointer dragging from Naive UI buttons, including grouping handles and sortable headers.
  
  Style active Vue filters as wrapping chips instead of browser-default lists, preserve native remove/clear controls, and provide phone-sized touch targets. Separate group labels from counts, and reduce the chrome on Naive UI sort and group-toggle buttons.
- a6c8243: Animate filter drawers from their inline edge and fade the backdrop without scaling the full viewport. Respect right-to-left layouts and reduced motion.
- Updated dependencies [7bedef1]
- Updated dependencies [54dd62a]
- Updated dependencies [b267b30]
- Updated dependencies [eaac515]
  - @adapttable/vue@0.1.2

## 0.1.1

### Patch Changes

- 2098049: Keep Angular selection, row-reorder and expand columns compact in wide tables and both reading directions. Preserve native control targets and give unused width to data columns instead of auxiliary controls.
  
  Give NG-ZORRO, CDK and Taiga UI column menus aligned rows, readable column names and native control targets.
  
  Keep Vuetify's filter trigger accessible name stable when its native menu adds an owned dialog to the accessibility tree.
- Updated dependencies [00df62b]
  - @adapttable/vue@0.1.1

## 0.1.0

### Minor Changes

- 1946b61: Add Vue column management, header rename, command palettes, context menus,
  Saved Views and controlled side panels across all eight native kits. URL and
  browser-storage layout persistence support reactive destinations and SSR-safe
  hydration; saving or applying a view flushes pending layout and Find state.
  
  Menus preserve native keyboard/typeahead navigation, labels and nested Escape
  handling. Stable anchors and accepted focus survive ordinary rerenders; retired
  callbacks, superseded destinations and disposed owners reject late work. Side
  panels keep valid tab/body associations for opaque and Unicode keys.
- a06027e: Add focused Vue kit factories for grid navigation, Find, range and column
  selection, virtualization, row pinning/reordering, grouping, trees, row details,
  nested tables, summaries, footer renderers, pivoting, formulas, streams and
  sparklines. All eight adapters supply native controls through the shared Vue
  models, including dedicated grouping, movement, status and selection panels.
  
  Preserve controlled updates, authoritative row identity, mobile layouts and
  pinned-column geometry. Release removed row measurements, invalidate delayed
  moves and focus requests when their owner changes, and report grouping/stream
  updates through the current callback. Existing column-selection and nested-table
  aliases remain available alongside the canonical feature paths.
- 7ba801b: Add opt-in filtering, compact header filters, removable filter chips, cell and
  row editing, batch editing and edit history to the Vue binding and all eight
  native kits. Host-owned writes keep drafts, saving state and errors attached to
  the active edit session. Native editors preserve generic row/column inference.
  
  Filter drawers and popovers keep native dismissal, nested Select Escape handling,
  input labels and focus restoration. Retained controls stop acting after their
  field, feature, component or KeepAlive activity is replaced or retired.
- 78f6e38: Add Vue kit standard-feature presets, bulk actions, print and export factories.
  The canonical export entry retains the CSV alias; focused PDF and XLSX entries
  keep format writers out of plain-table, CSV and preset bundles.
  
  Exports follow the active source and ignore late outcomes after replacement or
  retirement. Native bulk confirmations cannot write through a retired owner.
  All data changes remain host-controlled.
- dedb4b1: Introduce the experimental Vue binding and eight native adapters: Unstyled,
  Element Plus, Naive UI, Nuxt UI, Quasar, Reka UI, shadcn-vue and Vuetify.
  Tables support controlled selection, sorting, search, pagination, responsive
  cards, column layout, loading states and host-rendered header actions. Each kit
  renders its own controls and exposes the shared semantic parts and class hooks.
  
  Include localized, keyboard-accessible density choices, RTL layouts, SSR-safe
  controls and native fullscreen ownership. Keep labels on native inputs, table
  headers aligned with selection controls, and checkbox/button colors readable
  without a host CSS reset. The packages require Vue 3.5.0 or newer; Nuxt UI
  requires Vue 3.5.18 or newer. The first release is 0.1.0.
- 2153f11: Add optional Vue agents, conversations and speech input with native assistant
  and approval surfaces in every kit. The binding adapts neutral execution stores,
  host-confirmed controlled updates, KeepAlive suspension and disposal; dedicated
  assistant UI entries remain free of AI runtime dependencies.
  
  Approval widgets can open a full review with Back/Escape focus return and
  controlled expansion. Reviews follow the approval's identity across snapshots;
  receipts expose scoped action/turn undo, blocked explanations, speaker/question
  structure and a dedicated live region. Examples are keyboard-accessible native
  menus. Retained actions retire with their displayed message or conversation.

### Patch Changes

- Updated dependencies [1946b61]
- Updated dependencies [aebbd39]
- Updated dependencies [1946b61]
- Updated dependencies [a06027e]
- Updated dependencies [7ba801b]
- Updated dependencies [78f6e38]
- Updated dependencies [dedb4b1]
- Updated dependencies [2153f11]
- Updated dependencies [1e47ceb]
  - @adapttable/vue@0.1.0
