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

Every React table loads less code first: 0.8 to 4.3 KiB gzip less for a plain table (MUI 64.0 → 62.9 KiB), 6.0 to 9.4 KiB less with `standardFeatures()` (MUI 126.2 → 120.1 KiB) and 2.1 KiB less for the headless hooks (21.4 → 19.3 KiB). Rows and cards draw again only when their own data, selection or position changes, and the packages no longer depend on `react-compiler-runtime`.

A table with `editing()` alone loads 6.8 KiB gzip less (MUI 81.9 → 75.0 KiB): undo history, row editing and batch editing come with their own features.
