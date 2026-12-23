---
"@adapttable/react": patch
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/mantine": patch
"@adapttable/mui": patch
"@adapttable/radix": patch
"@adapttable/shadcn": patch
"@adapttable/unstyled": patch
"@adapttable/ai-react": patch
---

Every React table loads less code first: 2.3 to 6.4 KiB gzip less for a plain table (MUI 64.0 → 61.7 KiB), 14 to 17.7 KiB less with `standardFeatures()` (MUI 126.2 → 112.2 KiB) and 1.9 KiB less for the headless hooks (21.4 → 19.5 KiB). Rows and cards draw again only when their own data, selection or position changes, and the packages no longer depend on `react-compiler-runtime`.
