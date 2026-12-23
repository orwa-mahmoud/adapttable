---
"@adapttable/chakra": patch
---

A row's action tooltips and its actions menu mount their portal when they first open. A table with three inline actions on 100 rows no longer keeps 300 hidden portals, each with its own theme element in `document.body`, while every tooltip is closed.
