---
"@adapttable/core": patch
"@adapttable/angular": patch
"@adapttable/angular-material": patch
"@adapttable/ng-bootstrap": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/ng-zorro": patch
"@adapttable/spartan": patch
"@adapttable/taiga-ui": patch
---

- The open column menu carries the same `data-adapttable-part` names in every Angular kit, so one stylesheet reaches all of them.
- Every kit outlines a pinned column's button when the system uses high-contrast colors.
- Escape in a header filter gives the focus back to its button inside a shadow root too.
