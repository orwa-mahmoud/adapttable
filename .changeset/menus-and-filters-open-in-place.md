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
"@adapttable/i18n": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/ng-bootstrap": patch
"@adapttable/ng-zorro": patch
"@adapttable/ngx-bootstrap": patch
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
"@adapttable/radix": patch
---

Menus and filter panels open in place and read clearly.

- Column menus, saved views and row menus stay inside the page in MUI, ng-bootstrap and ngx-bootstrap.
- A header filter opens over its own column in Unstyled, Vue Unstyled and Headless UI, and on a solid surface in Base UI. Chakra keeps the filter button on the caption's line, and Vuestic UI's header buttons read as the header.
- The filter drawer's title and buttons sit on one line in Element Plus, NG-ZORRO, Taiga UI and ngx-bootstrap.
- A filter with nothing chosen says so in MUI, Mantine and Ant Design.
- A saved view's name starts at the row's edge and keeps its line on a narrow panel, with the delete buttons in one column.
- Base UI's command palette opens in the kit's own dialog above its backdrop, lists one command to a line, and closes on a press outside.
- A blocked row action or menu entry does not run when it is clicked in Chakra.
- Renaming a saved view in the panel puts the cursor in the name on React 18.
- A blocked row action states its reason as text in the row menu of every React kit, on touch screens too.
- The filter tree names a relative date's count in the reader's language, and in Angular the two boxes of a header's range are named apart: "Age From" and "Age To".
- In React, Enter saves a view under the name typed, and a view that cannot be changed offers neither Delete nor saving over it.
- In React, changing a filter in the table's own filter panel scrolls back to the top with `scrollToTopOnChange`.
- A select filter set to a number shows that option in Ant Design.
- MUI's multiple choice filter shows and keeps a value from a link or a saved view that its options do not list.
- Moving a column from its grip with the arrow keys says where it stands now, "Price moved to 3 of 8", and resizing one says its new width, in all 20 languages.
- In React, removing a filter chip, a grouping or a saved view, clearing the selection and closing find keep the keyboard focus in the table.
- Ant Design's row actions menu takes the focus when it opens, is walked with the arrow keys and gives the focus back to its button. Its entries are 44 px targets on a card.
- The Columns, Saved views, Filters and header filter panels take the focus when they open in Ant Design, Mantine, MUI, Unstyled and shadcn, so Tab goes on inside them, and Escape gives it back to their button.
- The row move menu is walked with the arrow keys in Ant Design, Unstyled and shadcn, and the question before a move opens with the focus on the answer that keeps the row, in Mantine too.
- The buttons beside a saved view say which view they act on: "Delete view: Overdue".
- A select's list opens above the pinned rows and the header in Vuestic UI.
