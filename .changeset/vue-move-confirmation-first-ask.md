---
"@adapttable/reka-ui": patch
"@adapttable/shadcn-vue": patch
"@adapttable/vue-ark-ui": patch
"@adapttable/vue-headless-ui": patch
---

A reorderable row mounts its move confirmation with the first move that asks
for one, so a table of rows nobody moved holds no closed dialog per row.
