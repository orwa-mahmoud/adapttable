---
"@adapttable/core": minor
"@adapttable/react": patch
---

React's and Angular's toolbar sort select follow one rule: `toolbarSortOptions(sortByOptions, isMobile, derived)` on `@adapttable/core/binding` returns the host's `sortByOptions` on any layout, otherwise the options the sortable columns derive on the mobile card layout, and none on desktop. React's toolbar reads it; its behaviour is unchanged.
