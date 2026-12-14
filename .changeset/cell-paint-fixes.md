---
"@adapttable/core": patch
"@adapttable/react": patch
"@adapttable/vue": patch
"@adapttable/angular": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/antd": patch
"@adapttable/mantine": patch
---

A negative number now reads minus first in right-to-left tables. Pinned columns that do not fit the scroll box stop sticking instead of covering each other, and stick again when the box grows; a Vue table with a pinned column scrolls inside its own box. React page buttons say "Go to page N", and ngx-bootstrap's filters card opens above or below its trigger without errors.
