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
- Selection, expand, drag and action rails are measured when one appears, leaves or changes size, not on every render, and the table gives the room back when a rail goes away.
- A table without row reorder no longer listens for drags on its rows.
- Material, NG-ZORRO and Spartan checkboxes, selects and row menus are looked up and listened to only while they change or are open.
- A table loads the state of filters, groups, trees, open rows, pinned rows, row reorder, column resizing, density and fullscreen only when it composes the feature.
- An Angular pivot loads about 4.1 KiB gzip less of strings.
- A windowed table whose rows differ in height places them by their own heights after a sort or a live change.
