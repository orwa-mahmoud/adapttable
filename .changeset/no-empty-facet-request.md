---
"@adapttable/core": patch
---

A server table whose filters need no counts sends no `facets` field, and spreading `serverFilterKeys(...)` logs no `supports.facets` warning for it.
