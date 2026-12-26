---
"@adapttable/ai-react": patch
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/radix": patch
"@adapttable/react": patch
"@adapttable/shadcn": patch
"@adapttable/unstyled": patch
---

A table with `standardFeatures()` loads 9 to 13 KiB gzip less (MUI 126.2 → 116.8 KiB), and the headless hooks 2.3 KiB less (21.4 → 19.1 KiB). Rows and cards draw again only when their own data, selection or position changes, and the packages no longer depend on `react-compiler-runtime`.

A table with `editing()` alone loads 6.8 KiB gzip less (MUI 81.9 → 75.0 KiB): undo history, row editing and batch editing come with their own features.
