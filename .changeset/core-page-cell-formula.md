---
"@adapttable/core": patch
---

- Going back from a filtered list to page 3 of a server table lands on page 3
  again, not on page 1.
- Opening a cell and leaving it as it was hands back the value the row holds: a
  date column keeps its time, and an empty value stays `null`.
- A formula that reads another formula follows a row changed in place.
- After a control removes itself, the keyboard goes to a control Tab can reach.
