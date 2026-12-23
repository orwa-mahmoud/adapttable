---
"@adapttable/vue-ark-ui": patch
---

A row's action menu builds its list when the pointer or focus first reaches
it, so a table with a menu in every row draws no portal, positioner or list
for the rows nobody opens.
