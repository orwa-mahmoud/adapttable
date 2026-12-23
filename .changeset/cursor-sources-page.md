---
"@adapttable/core": minor
"@adapttable/react": minor
"@adapttable/vue": minor
"@adapttable/angular": minor
"@adapttable/ng-zorro": patch
"@adapttable/ngx-bootstrap": patch
---

A cursor source that cannot count its rows has a working pager in the paged mode: it reads "Page 2 of 3" for the pages visited plus the next one, and Next stops at the last page. The pager counts the next page in the same draw as the rows. The next page's token is recorded only once its rows have arrived, and a link to a page whose token is gone opens page 1. A `TableSource` of your own can set `pageCount` for the same pager.
