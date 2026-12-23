---
"@adapttable/core": minor
"@adapttable/vue": patch
"@adapttable/angular": minor
---

In an app built with esbuild, the Angular CLI included, the long-list window stays out of a plain table's first load: a plain Angular table loads 10.5 KB gzip less (104.7 to 94.2 KB) and a plain Vue table 2.5 KB less. Angular's window injectors have an entry of their own, `@adapttable/angular/window`, and `@adapttable/angular` exports them as before.
