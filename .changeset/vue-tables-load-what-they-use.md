---
"@adapttable/vue": minor
"@adapttable/ant-design-vue": minor
"@adapttable/bootstrap-vue-next": minor
"@adapttable/element-plus": minor
"@adapttable/naive-ui": minor
"@adapttable/nuxt-ui": minor
"@adapttable/quasar": minor
"@adapttable/reka-ui": minor
"@adapttable/shadcn-vue": minor
"@adapttable/vue-ark-ui": minor
"@adapttable/vue-headless-ui": minor
"@adapttable/vue-unstyled": minor
"@adapttable/vuestic-ui": minor
"@adapttable/vuetify": minor
---

**Breaking:** a plain table loads only what it draws: 7 to 10 KiB less code in every kit (gzip, Vuetify 59.2 → 51.2 KiB). The parts below come with a feature. `standardFeatures()` includes them (with it a table loads 10 to 18 KiB more than before, for what its features gained in this release), and `npx @adapttable/cli migrate-v6` adds them to your tables. The [upgrade guide](https://adapttable.orwamahmoud.com/vue/migrating-to-0-13/) shows each change before and after.

- **Address:** add `urlState({ key, adapter })` from `/url-state` to each table whose page, sort, search and filters a link should hold. It replaces `url-key`, `url-adapter` and `url-sync`. Without it the view stays in memory, and nothing else tells you.
- **Phone cards:** add `cards()` from `/cards`. Without it the table scrolls sideways on a phone.
- **Search field:** add `search()` from `/search`.
- **Row checkboxes and row actions:** import `selection`, `bulkActions`, `rowActions` and `rowPinning` from the kit's own entries. The ones on `@adapttable/vue/features` draw nothing. `columnSelectionCheckbox()` and `selectionStats()` no longer add row checkboxes.
- **Column groups:** import `collapsibleColumnGroups` from the kit's `/column-groups` entry. The one on `@adapttable/vue/features` draws a plain button.
- **Props that are features:** `multi-sort`, `fit-columns` and `collapsible-column-groups` are `multiSort()`, `fitColumns()` and `collapsibleColumnGroups()`.
- **Sorting is a list:** `sortLevels` and `setSortLevels` replace `sortBy`, `sortDir` and `setSort`. Older links and saved views still open sorted.
- **Features and kits of your own:** one that fills the status strip extends `statusBar()` or `selectionStats()`, and one that sets `filterEngine` extends `filters()`. A kit hands its card, search field, checkbox, row actions and group toggle to the `createAdapter…Feature` builders.
