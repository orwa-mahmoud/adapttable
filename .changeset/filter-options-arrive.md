---
"@adapttable/core": patch
---

- A filter's options that load on their own arrive even when the filters change
  while they are on their way, and in React's strict mode.
- A number or date filter moved from a list operator to another drops the list,
  which stayed in the chips and the address.
- A relative date, or a true-or-false condition, in the filter tree filters by
  the value it shows from the start.
- Development names a filter that reads a key no row has.
