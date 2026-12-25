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
- **Pinned columns and column groups:** nothing to change. The code that places pinned columns, draws group headers and, in antd, resizes columns now loads with the feature that uses it.
- **Kits of your own:** the card list and the sort choice move from `KitTable.body` and `createToolbar` to `createAdapterCardsFeature` and `createSortChoice`. `useDesktopTableAssembly` places pinned columns inside a table whose features own the layout; a paint's `group` receives the shared group-header style as its second argument.
