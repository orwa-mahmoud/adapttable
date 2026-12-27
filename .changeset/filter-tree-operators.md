---
"@adapttable/core": patch
---

A filter tree never reads one operator as another. `neq` or `notIn` on a choice,
from a link or your own code, used to match as `eq`, which keeps the opposite
rows; it is now left out, with a development warning that lists the operators
the column has.
