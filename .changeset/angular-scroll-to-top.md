---
"@adapttable/angular": minor
---

An Angular table scrolls the page back to its top when search, sort, filters or a paged table's page change, as React's does, leaving `[scrollTopGap]` (8 pixels) below `[stickyTop]`. This is on by default: pass `[scrollToTopOnChange]="false"` to keep the old behaviour. Load more on an infinite list never scrolls.
