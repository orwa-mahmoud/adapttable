---
"@adapttable/angular": minor
"@adapttable/angular-aria": minor
"@adapttable/angular-cdk": minor
"@adapttable/angular-unstyled": minor
"@adapttable/angular-material": minor
"@adapttable/ng-bootstrap": minor
"@adapttable/ng-zorro": minor
"@adapttable/ngx-bootstrap": minor
"@adapttable/spartan": minor
"@adapttable/taiga-ui": minor
---

An Angular table pins its toolbar with a sticky header, as React's does, and the header sits under the toolbar instead of sliding beneath it. This is on by default for a table with `[stickyHeader]`: pass `[stickyToolbar]="false"` to let the toolbar scroll away as before. Inside a `maxHeight` box the toolbar never pins, since it already sits outside the scroller. Every kit draws it.
