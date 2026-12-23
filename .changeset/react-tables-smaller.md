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

Every React table loads less code first: 2.0 to 6.4 KiB gzip less for a plain table (MUI 64.0 → 61.8 KiB), 13.6 to 17.5 KiB less with `standardFeatures()` (MUI 126.2 → 112.4 KiB) and 1.9 KiB less for the headless hooks (21.4 → 19.5 KiB). Rows and cards draw again only when their own data, selection or position changes, and the packages no longer depend on `react-compiler-runtime`.
