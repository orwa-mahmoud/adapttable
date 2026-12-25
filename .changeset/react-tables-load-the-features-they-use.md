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

A plain table is smaller: these parts come with a feature, and `standardFeatures()` includes them. `npx @adapttable/cli migrate-v6` adds the features a table uses.

- **Phone cards:** add `cards()` from `@adapttable/<kit>/cards`. It draws the rows as cards on a phone, with the sort choice beside them. Without it the table scrolls sideways there. `renderCard`, `mobileBreakpoint`, `forceMobile`, `sortByOptions` and the `cards` view need it.
- **Search field:** add `search()` from `@adapttable/<kit>/search`. Without it the toolbar has no search field. `searchPlaceholder`, `searchDebounceMs` and a search in `defaults` need it. Typing draws the field alone until the search runs.
- **Kits of your own:** the card list, the sort choice and the search field move from `KitTable.body` and `createToolbar` to `createAdapterCardsFeature`, `createSortChoice` and `createAdapterSearchFeature`.
