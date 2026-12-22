---
"@adapttable/angular": patch
"@adapttable/ng-zorro": patch
---

Scrolling a windowed table takes less work: a step over 1,000 rows of 10 columns runs 9.6 ms of script instead of 11.4 at 4× CPU slowdown. The table finds its scroll box once instead of searching its rows for it.
