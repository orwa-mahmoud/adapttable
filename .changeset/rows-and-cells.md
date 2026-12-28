---
"@adapttable/antd": patch
"@adapttable/base-ui": patch
"@adapttable/chakra": patch
"@adapttable/core": patch
"@adapttable/radix": patch
"@adapttable/react": patch
"@adapttable/shadcn": patch
"@adapttable/unstyled": patch
---

Rows and cells:

- Going back from a filtered list to page 3 of a server table lands on page 3.
- Leaving a cell unchanged hands back the value the row holds: a date keeps its
  time and an empty value stays `null`.
- A select editor shows what the cell holds when it is none of the choices, and a
  refused field of a row form or a batch tells a screen reader why.
- A pivot's measure columns sort by their figures, and windowed columns cover the
  screen at the width they declare.
- A table that keeps `useRowReorder` switched off no longer redraws without end.
- A row that leaves the data while it is being moved ends the move, and a sort on
  a column that is gone is no longer read out.
- A date and time editor opens on what an API sends, `2026-08-13T14:05:00Z` or a
  day alone, instead of empty.
- Ctrl+V and the arrow keys stay in the table they are pressed in, also with a
  table nested in a row, and a copy after Tab is of the cell now focused.
- Merged cells copy as one, and a paste or a fill writes nothing into the cells
  under them.
- Selecting, filling and resizing by drag go on while live data updates values.
