---
"@adapttable/vue": patch
---

A long Vue table that windows on its own draws its first screenful while the
window's code loads, with the rest of the body held open, instead of drawing
every row first. A print in that moment still gets every row, a table drawn
from server HTML keeps its rows, and the rows on screen keep their focus when
the window takes over.
