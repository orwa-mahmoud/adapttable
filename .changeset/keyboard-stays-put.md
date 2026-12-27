---
"@adapttable/react": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/chakra": patch
"@adapttable/antd": patch
"@adapttable/radix": patch
"@adapttable/base-ui": patch
"@adapttable/unstyled": patch
"@adapttable/shadcn": patch
---

The keyboard focus stays where the reader is working after "Clear all", undo and
redo, export, print, moving a saved view, pinning a column, folding a column
group and adding a filter condition. These could send it back to the top of the
page.
