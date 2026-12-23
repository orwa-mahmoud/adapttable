---
"@adapttable/vue": patch
---

A Vue table says when a composed feature cannot run: `virtualize()` over a paged source, `rowPinning()` under grouped or tree rows, `grouping()` on a source that cannot group, and `exportCsv()` with `scope: "all"` and no full-export route. The root lists the active kinds in `data-adapttable-notices`, and the status strip prints each notice when `statusBar()` or `selectionStats()` is composed.
