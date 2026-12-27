---
"@adapttable/angular": patch
"@adapttable/angular-aria": patch
"@adapttable/angular-cdk": patch
"@adapttable/angular-material": patch
"@adapttable/angular-unstyled": patch
"@adapttable/core": patch
"@adapttable/ng-bootstrap": patch
"@adapttable/ng-zorro": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/react": patch
"@adapttable/spartan": patch
"@adapttable/taiga-ui": patch
"@adapttable/vue": patch
---

Opening or closing the side panel leaves the table as it is, with its rows, scroll position and focus. In Vue, a feature of your own that publishes `SIDE_PANEL_MODEL` gets the table laid out beside its panel, as a table with `sidePanel()` does.

- In a right-to-left table the arrow keys move between the side panel's tabs the way they point.
