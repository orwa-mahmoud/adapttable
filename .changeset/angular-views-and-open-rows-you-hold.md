---
"@adapttable/angular": minor
"@adapttable/angular-aria": minor
"@adapttable/angular-cdk": minor
"@adapttable/angular-material": minor
"@adapttable/angular-unstyled": minor
"@adapttable/ng-bootstrap": minor
"@adapttable/ng-zorro": minor
"@adapttable/ngx-bootstrap": minor
"@adapttable/spartan": minor
"@adapttable/taiga-ui": minor
---

Draw your own loading, error and empty views in an Angular table, and hold which rows, nodes and groups are open.

- `<ng-template #loading>`, `<ng-template #error let-error let-retry="retry" let-retrying="retrying">` and `<ng-template #empty let-noResults let-clear="clear">` inside `<adapt-data-table>` replace the kit's own views.
- `rowDetail` and `nestedTable` take `expandedRowIds` with `onExpandedRowIdsChange`; pass a signal to follow it.
- `tree({ defaultExpandedIds })` starts with those nodes open, and `grouping(by, { defaultCollapsedGroupIds })` with those groups closed.
