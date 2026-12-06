---
"@adapttable/core": minor
---

`@adapttable/core/incremental-flat` is a filtered and sorted snapshot for a patch log that never groups. `createFlatIncrementalView`, `configureFlatIncrementalView`, `applyFlatRowPatches` and `applyFlatRowPatchLog` build no groups or totals. A named `groupBy`, a summary row, or an aggregate spec is refused. An empty `groupBy` is no grouping, the same check `createIncrementalView` uses. The extra-filter bag is that snapshot's bag. `createIncrementalView` is unchanged.
