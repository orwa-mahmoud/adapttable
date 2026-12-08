---
"@adapttable/react": patch
"@adapttable/mantine": patch
---

Kit controls keep their element attached across re-renders. The Mantine Filters button no longer re-anchors its popover on every render, which could send the popover into a render loop; every kit's buttons and menus, and the Cards and Details views, keep their refs the same way.
