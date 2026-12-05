---
"@adapttable/core": minor
---

`@adapttable/core/incremental-flat` is a filtered and sorted snapshot for a patch log that never groups. `createFlatIncrementalView`, `configureFlatIncrementalView`, `applyFlatRowPatches` and `applyFlatRowPatchLog` load no grouping or totals code. A config that sets `groupBy`, `summaryRow` or `aggregateSpec` is refused. `createIncrementalView` is unchanged.
