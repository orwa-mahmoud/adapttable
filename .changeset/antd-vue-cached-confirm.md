---
"@adapttable/ant-design-vue": patch
---

A row action's confirmation closes completely when its table is hidden by
`<KeepAlive>`, so the table never comes back with a half-closed dialog.
