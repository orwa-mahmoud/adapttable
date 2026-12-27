---
"@adapttable/core": patch
---

Filters:

- Options that load on their own arrive even when the filters change while they
  are on their way, and in React's strict mode.
- A number or date filter moved from a list operator to another drops the list
  from the chips and the address.
- In the filter tree, a relative date or a true-or-false condition filters by the
  value it shows from the start, and an operator the column does not have is left
  out instead of read as another.
