---
"@adapttable/angular": minor
"@adapttable/angular-aria": minor
"@adapttable/angular-cdk": minor
"@adapttable/angular-material": minor
"@adapttable/angular-unstyled": minor
"@adapttable/ng-bootstrap": minor
"@adapttable/ng-zorro": minor
"@adapttable/ngx-bootstrap": minor
"@adapttable/spartan": minor
"@adapttable/taiga-ui": minor
---

**Breaking:** a plain Angular table loads only what it draws. Each part below
comes with a feature from its own entry. `standardFeatures()` includes them, and
`npx @adapttable/cli migrate-v6` adds them to the tables of an app.

- Phone cards come with `cards()` from `@adapttable/<kit>/cards`. A table
  without it scrolls sideways on a phone. Add it where a table uses
  `renderCard`, `mobileBreakpoint`, `forceMobile`, `sortByOptions`, a column's
  `mobileLabel` or `hideOnMobile`, or the `cards` mode of `views()`.
- The search box comes with `search()` from `@adapttable/<kit>/search`. A table
  without it still answers a search its host sets. Add it to every table that
  shows the box or passes `searchPlaceholder` or `searchDebounceMs`.
