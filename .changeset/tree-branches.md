---
"@adapttable/core": minor
"@adapttable/react": minor
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/radix": patch
"@adapttable/shadcn": patch
"@adapttable/unstyled": patch
---

- `tree({ selectDescendants: true })` ticks a whole branch with its parent, open
  or folded, and marks a parent of which only some rows are ticked.
- Select all on a tree takes every row it shows, not its top level alone.
