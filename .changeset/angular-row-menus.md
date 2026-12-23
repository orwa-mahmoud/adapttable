---
"@adapttable/angular-aria": patch
"@adapttable/angular-material": patch
"@adapttable/angular-unstyled": patch
"@adapttable/ng-bootstrap": patch
"@adapttable/ng-zorro": patch
"@adapttable/ngx-bootstrap": patch
---

A row's action menu builds its items when it is first opened. Showing 100 rows with seven actions each takes 4 to 8% less main-thread work in Angular Aria, Material, ng-bootstrap and Unstyled at 4× CPU slowdown.
