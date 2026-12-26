---
"@adapttable/angular": patch
"@adapttable/angular-aria": patch
"@adapttable/angular-cdk": patch
"@adapttable/angular-material": patch
"@adapttable/angular-unstyled": patch
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/bootstrap-vue-next": patch
"@adapttable/chakra": patch
"@adapttable/core": patch
"@adapttable/element-plus": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/ng-bootstrap": patch
"@adapttable/ng-zorro": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/radix": patch
"@adapttable/react": patch
"@adapttable/shadcn": patch
"@adapttable/spartan": patch
"@adapttable/taiga-ui": patch
"@adapttable/unstyled": patch
"@adapttable/vue": patch
"@adapttable/vue-headless-ui": patch
"@adapttable/vue-unstyled": patch
"@adapttable/vuestic-ui": patch
"@adapttable/vuetify": patch
---

Menus and filter panels open in place and read clearly.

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
