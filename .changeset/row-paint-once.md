---
"@adapttable/react": patch
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/radix": patch
---

A desktop row no longer builds its kit's paint for itself: Base UI, Chakra, Mantine and Radix keep one paint for every row, and MUI keeps one per theme palette. A cell with no pin, merged span or highlight keeps its column's own style object instead of a fresh copy, so React has no style to compare when such a row draws again.
