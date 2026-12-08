---
"@adapttable/core": minor
"@adapttable/react": patch
---

React's and Angular's scroll-back follow one rule: `tableTopScrollDelta(top, offset, gap)` on `@adapttable/core/binding` returns how far to scroll so the table sits `gap` below the sticky chrome, or nothing when its top is in view. React's behaviour is unchanged.
