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
- **Row actions:** import `rowActions` and `rowPinning` from the kit's `/row-actions` and `/row-pinning` entries. They bring the kit's buttons and menu; the ones on `@adapttable/react/features` draw none.
- **Row selection:** import `selection` and `bulkActions` from the kit's `/selection` and `/bulk-actions` entries. They bring the kit's checkboxes; the ones on `@adapttable/react/features` draw none.
- **Row checkboxes:** add `selection()` or `bulkActions()` for them. `columnSelectionCheckbox()` and `selectionStats()` work on the selected cells and add no row checkboxes.
- **Notices of a feature that cannot run:** `virtualize()`, `rowPinning()`, `grouping()`, `exportCsv()` and the editing features raise them in `TableChrome.featureNotices` and in `data-adapttable-notices` on the root. `statusBar()` and `selectionStats()` show them and write the attribute. A table with none of these has an empty list and no attribute.
- **Filters button:** the toolbar's button and popover come with the kit's `filters()`. A column's `filter` or a form of your own does nothing without it, and the table says so in development.
- **Kits of your own:** the card list, the sort choice and the search field move from `KitTable.body` and `createToolbar` to `createAdapterCardsFeature`, `createSortChoice` and `createAdapterSearchFeature`. A row's actions move from `RowActions` of `createDesktopTable` and `createMobileCards` to `createAdapterRowActionsFeature` and `createAdapterRowPinningFeature`, and `KitRowActionsProps` is `RowActionButtonsProps`. The filters button moves from `createToolbar` to `createFiltersControl`, whose result `createAdapterFiltersFeature` takes as `FiltersControl`. The selection checkbox moves from `Checkbox` of `createDesktopTable` to `createAdapterSelectionFeature` and `createAdapterBulkActionsFeature`.
