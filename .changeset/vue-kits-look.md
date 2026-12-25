---
"@adapttable/ant-design-vue": minor
"@adapttable/bootstrap-vue-next": minor
"@adapttable/element-plus": minor
"@adapttable/naive-ui": minor
"@adapttable/nuxt-ui": minor
"@adapttable/quasar": minor
"@adapttable/reka-ui": minor
"@adapttable/shadcn-vue": minor
"@adapttable/vue": minor
"@adapttable/vue-ark-ui": minor
"@adapttable/vue-headless-ui": minor
"@adapttable/vue-unstyled": minor
"@adapttable/vuestic-ui": minor
"@adapttable/vuetify": minor
---

Vue tables use more of their library's own components, and phone cards read at a glance.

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
