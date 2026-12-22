---
"@adapttable/ant-design-vue": patch
"@adapttable/vuestic-ui": patch
"@adapttable/bootstrap-vue-next": patch
---

A table is about 0.8 KB smaller on first load (gzip) and its build emits no language files: these kits read no locale from their UI library, so the on-demand language loader is no longer part of them. Pass `locale` and `labels` to `DataTable` as before.
