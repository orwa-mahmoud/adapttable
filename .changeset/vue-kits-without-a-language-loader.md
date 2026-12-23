---
"@adapttable/ant-design-vue": patch
"@adapttable/vuestic-ui": patch
"@adapttable/bootstrap-vue-next": patch
---

A table's build is 3.3 to 3.9 KiB gzip smaller and emits no language files: these kits read no locale from their UI library, so the on-demand language loader is no longer part of them. Pass `locale` and `labels` to `DataTable` as before.
