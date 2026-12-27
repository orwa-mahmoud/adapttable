---
"@adapttable/quasar": patch
"@adapttable/vuetify": patch
---

- A destructive entry of the right-click menu carries `data-danger`, so one stylesheet rule reaches it in every Vue kit.
- Quasar: the row actions menu is a named menu, opens on its first action and answers the arrow keys. The column menu keeps each column on one line on a phone, and the select-all line spaces its text and button.
- Vuetify: opening a filter panel takes the keyboard into it, from the toolbar and from a column.
- Vuetify: a column that is not sorted shows its arrow only while its title is pointed at or focused, as in `VDataTable`.
- Vuetify: a side panel with tabs hydrates without a warning.
