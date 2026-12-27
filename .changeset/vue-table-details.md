---
"@adapttable/vue": patch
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

- A grouped table, which shows every row, offers no page size.
- The row checkbox keeps its room in a table whose columns fit their container.
- A long column name breaks inside its chip in the grouping panel on a narrow screen, and the chip is as tall as its buttons.
- The Saved views menu draws its line only under saved views.
- Development says where `defaults` go when a table has a `source`: `useServerData({ defaults })`.
- An infinite server list keeps the rows it has loaded when the next page fails, with the error and Retry under them.
- The pager of a cursor source offers the pages it can open and still names them all when the server counts its rows: "Page 2 of 28".
- Rows a server sends inside its groups can be edited, selected and acted on like any other, and groups sent with counts alone are drawn.
- A server source that supports grouping no longer says grouping is unavailable while its groups load.
- The control of a tree branch carries `data-loading` while the rows under it are fetched, for a style of your own.
- Quasar's column menu keeps each column on one line on a phone.
- A failed load shows the message the server sent, in small text under "We couldn't load this data."
- Vuestic UI: the Retry button on a failed load is written in the alert's own colour, light and dark.
- Reka UI, Headless UI, Ark UI: the check mark of a ticked box reads in a dark theme.
- The keyboard stays in the table once a batch of edits is saved.
- A row that moves while its cell is edited, as live data arrives, keeps the editor's keyboard focus, and so does any other control of the row.
- Vuetify: opening a filter panel takes the keyboard into it, from the toolbar and from a column.
- Quasar: the row actions menu is a named menu, opens on its first action and answers the arrow keys.
- The side panel's arrow keys take the keyboard to the tab they open when the panel is declared in the template, and Headless UI's follow a right-to-left table.
- In the assistant's panel, undoing a turn or an action and taking a permission back leave the keyboard in the panel: on the next button of that kind, else in the message box.
- A table inside a row keeps to itself: Ctrl+F opens the find bar of the table the reader is in, and deleting a row of the outer table leaves the keyboard on its own next row.
- Copy, paste and fill act where the reader clicked last, also when the click lands on the text of an editable cell, and dragging over that text selects.
- A screen reader hears where a moved row went: "Row moved from 1 to 2".
- While a filters panel has the keyboard, Ctrl+K and Ctrl+F open nothing behind it.
