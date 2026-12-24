---
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/core": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/radix": patch
"@adapttable/react": patch
"@adapttable/unstyled": patch
---

A React table does less work each time it draws.

- Typing in the search box, selecting a row or scrolling a windowed table no longer builds a new `ResizeObserver` or forces a layout. Mantine, Radix and Base UI follow the table's own width as well, so a column that grows turns horizontal scrolling on at once.
- Base UI, Chakra, Mantine and Radix keep one paint for every row, and MUI keeps one per theme palette.
- Ant Design reads each row's selected state in one lookup, draws a selected row once instead of twice, and no longer redraws its rows while you type in the search box.
- Chakra mounts a row's action tooltips and menu when they first open: a table with three inline actions on 100 rows keeps no hidden portals, where it kept 300.
- A custom view layout counts its items per line when the rows, the mode or a size changes, not after every render.
- Features written inline, `features={[selection()]}`, no longer draw every row and card again each time the host component renders: only the rows that changed do.
- A table renders once, not twice, for its first update after it mounts.
- A plugin written inline, `features={[myPlugin()]}`, keeps its export writers, editors, filter types, commands, menu items and panels when the host component renders again.
- The marks of `useChangedCellFlash` appear and clear in an app built with the React Compiler.
- `tableRenderModel` accepts any `table` that has `columns`, `labels` and `selection`.
- An open row detail draws what your latest render says when nothing else about its row changed, as happens in an app built with the React Compiler. A `summaryRow` that reads your own state, such as a currency, does so too.
