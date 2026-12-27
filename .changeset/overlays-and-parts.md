---
"@adapttable/mui": patch
"@adapttable/mantine": patch
"@adapttable/chakra": patch
"@adapttable/antd": patch
"@adapttable/radix": patch
"@adapttable/base-ui": patch
---

- MUI: the column menu opens on the side with room and stays inside the window
  when a column's actions open.
- Mantine, Chakra UI, Ant Design, Radix, Base UI: the open column menu carries
  `data-adapttable-part="column-menu-panel"`, as in the other kits.
