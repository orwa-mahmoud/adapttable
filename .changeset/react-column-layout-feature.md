---
"@adapttable/antd": minor
"@adapttable/base-ui": minor
"@adapttable/chakra": minor
"@adapttable/mantine": minor
"@adapttable/mui": minor
"@adapttable/radix": minor
"@adapttable/react": minor
"@adapttable/shadcn": minor
"@adapttable/unstyled": minor
---

`columnLayout()` applies the layout a table is given: the hidden columns, order,
pins, widths and names of `columnLayout` or `defaultColumnLayout`. It draws no control.
Import it from `@adapttable/<kit>/column-layout`, or from
`@adapttable/react/features`. A table that passes a layout with no layout
feature says so in development.

- `useColumnLayoutStorageState` given another `storageKey` shows that key's own layout, or the default when nothing is saved under it.
