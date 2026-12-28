---
"@adapttable/angular": patch
"@adapttable/antd": patch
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

Tables with server data:

- An infinite list keeps the rows it has loaded when the next page fails, with
  the error and Retry under them.
- The pager of a cursor source offers the pages it can open: those visited and
  the next one. "Page 2 of 28" still names them all when the server counts its
  rows, and a page that has lost its rows gives way to the last one.
- A server that answers with groups is drawn in full: the rows inside a group
  are selected and edited like any other, and groups that only count their rows
  are shown. A parent goes by the rows inside its nested groups.
- A request the table replaced no longer prints "Uncaught (in promise) AbortError"
  in the console. A failure of the server still does.
