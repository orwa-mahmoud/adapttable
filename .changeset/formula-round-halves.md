---
"@adapttable/core": patch
---

`ROUND` in a table formula rounds halves away from zero, as spreadsheets do: `ROUND(-2.5, 0)` is `-3`, not `-2`. It also rounds a decimal as it is written, so `ROUND(1.005, 2)` is `1.01`, not `1`.
