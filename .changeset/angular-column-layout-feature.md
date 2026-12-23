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

`columnLayout()` applies the layout a table is given: the hidden columns, order,
pins and widths of `[columnLayout]` or `[defaultColumnLayout]`. It draws no
control. Import it from `@adapttable/<kit>/column-layout`, or from
`@adapttable/angular/features`.

**Breaking:** a kit table applies those parts of a passed layout only when a
layout feature is composed — `columnLayout()`, the columns menu, resizing,
fitting, collapsible column groups, the context menu or Saved Views. A table
with none of them draws its declared columns under the layout's display names,
and says so in development. Add `columnLayout()` to its `features` to apply the
layout. `injectDataTable` applies the layout it is given;
`injectDataTableLean` is the same table for a kit whose features bring it.
