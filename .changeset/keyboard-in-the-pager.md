---
"@adapttable/core": minor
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

Paging to the last or first page with the keyboard keeps the focus in the pager:
it moves to the page now shown when "next" or "previous" turns itself off,
instead of back to the top of the document.
