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

Every React kit is smaller: a plain table loses 0.9 KiB gzip in MUI, 2.6 in Chakra and 3.7 in Base UI, and a table with a preset at least 2.2 KiB in every kit. The packages no longer depend on `react-compiler-runtime`.
