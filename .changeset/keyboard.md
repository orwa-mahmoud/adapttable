---
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/core": minor
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/radix": patch
"@adapttable/react": patch
"@adapttable/shadcn": patch
"@adapttable/unstyled": patch
---

The keyboard focus stays where the reader works: in the pager on the last and
first page, and after "Clear all", undo and redo, export, print, moving a saved
view, pinning a row or a column, folding a column group and adding a filter
condition. The page no longer scrolls when a row is pinned.
When live data removes the row the keyboard is in, the focus goes to the row in
its place.
