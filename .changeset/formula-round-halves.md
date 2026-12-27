---
"@adapttable/core": patch
---

`ROUND` in a table formula rounds halves away from zero, as spreadsheets do: `ROUND(-2.5, 0)` is `-3`, not `-2`. It also rounds a decimal as it is written, so `ROUND(1.005, 2)` is `1.01`, not `1`. A multiplied amount follows the same rule: `ROUND(4.5 * 0.15, 2)` is `0.68`.

A formula tells an empty cell from a zero: `=qty = ""` is `FALSE` when `qty` is 0.
