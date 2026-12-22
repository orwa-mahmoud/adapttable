---
"@adapttable/antd": patch
---

An Ant Design table reads each row's selected state in one lookup, so a render with every row selected no longer compares every row against every selected id. A table with no summary row and no row expansion no longer keeps a `MutationObserver` over its whole body, and a merged-cell table builds each cell's focus props and style once instead of twice.
