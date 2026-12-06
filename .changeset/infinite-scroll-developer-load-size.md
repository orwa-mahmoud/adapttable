---
"@adapttable/core": minor
"@adapttable/react": patch
"@adapttable/unstyled": patch
"@adapttable/vue": patch
"@adapttable/angular": patch
---

Infinite scroll no longer shows a rows-per-page control and keeps `page` and `limit` out of the URL: each load adds the developer's `defaults.limit` rows, and a reload starts at the top. Paged tables keep their rows-per-page control and URL params.
