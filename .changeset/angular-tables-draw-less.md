---
"@adapttable/angular": patch
"@adapttable/angular-aria": patch
"@adapttable/angular-cdk": patch
"@adapttable/angular-material": patch
"@adapttable/angular-unstyled": patch
"@adapttable/ng-bootstrap": patch
"@adapttable/ng-zorro": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/spartan": patch
"@adapttable/taiga-ui": patch
---

An Angular table does less work each time it draws.

- A row's action menu builds its items when it is first opened. Showing 100 rows with seven actions each takes 4 to 8% less main-thread work in Angular Aria, Material, ng-bootstrap and Unstyled at 4× CPU slowdown.
- Selection, expand, drag and action rails are no longer measured on every render, and the table gives the room back when a rail goes away.
- A table without row reorder no longer listens for drags on its rows.
- Material, NG-ZORRO and Spartan do no work for a checkbox, select or row menu that is neither changing nor open.
- A table loads the state of filters, groups, trees, pinned rows, row reorder, find and undo only when a feature brings it. A feature object that leaves that code out is named in a development warning. A find, an edit history, a tree or another implementation of your own runs when you file it with `withFeatureImplementation()`.
- An Angular pivot loads about 4.1 KiB gzip less.
- A windowed table whose rows differ in height places them by their own heights after a sort or a live change.
