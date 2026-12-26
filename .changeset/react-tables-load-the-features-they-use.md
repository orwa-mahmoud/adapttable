---
"@adapttable/react": major
"@adapttable/antd": major
"@adapttable/base-ui": major
"@adapttable/chakra": major
"@adapttable/mantine": major
"@adapttable/mui": major
"@adapttable/radix": major
"@adapttable/shadcn": major
"@adapttable/unstyled": major
---

A plain table loads only what it draws: 18 to 23 KiB less code in every kit (gzip, MUI 64.0 → 46.0 KiB). The parts below come with a feature. `standardFeatures()` includes them, and `npx @adapttable/cli migrate-v6` adds them to your tables. The [upgrade guide](https://adapttable.orwamahmoud.com/react/migrate-from-v5/) shows each change before and after.

- **Address:** add `urlState({ key, adapter })` from `/url-state` to each table whose page, sort, search and filters a link should hold. It replaces `urlKey`, `urlAdapter` and `urlSync`. Without it the view stays in memory, and nothing else tells you.
- **Phone cards:** add `cards()` from `/cards`. Without it the table scrolls sideways on a phone.
- **Search field:** add `search()` from `/search`.
- **Row checkboxes and row actions:** import `selection`, `bulkActions`, `rowActions` and `rowPinning` from the kit's own entries. The ones on `@adapttable/react/features` draw nothing. `columnSelectionCheckbox()` and `selectionStats()` no longer add row checkboxes.
- **Column layout:** add `columnLayout()` to a table that is given a layout and has no other layout feature. Its column names follow the same rule.
- **Grouping:** import `grouping` and `groupingPanel` from the kit's own entries.
- **Sorting is a list:** `sortLevels` and `setSortLevels` replace `sortBy`, `sortDir` and `setSort`. Older links and saved views still open sorted.
- **Notices:** `data-adapttable-notices` is on tables with a feature that can raise one.
- **Features and kits of your own:** a provider that calls `useTableRuntime()` adds `TABLE_RUNTIME_RENDER` to its `renders`. A kit hands its cards, sort choice, search field, checkbox, row actions and Filters button to the `createAdapter…Feature` and `create…` builders, as [building an adapter](https://adapttable.orwamahmoud.com/react/building-an-adapter/) shows.
