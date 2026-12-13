---
"@adapttable/core": major
"@adapttable/server": minor
"@adapttable/ai": minor
---

Grouping keys are a list, outermost first, everywhere a table states them: the source, the view state, the server query, `defaults.groupBy`, the engine and the AI table contract. The URL keeps `?groupBy=team,status`. `@adapttable/server` checks every key against its schema, and the agent's `view.setGroupBy` groups by several keys and undoes every level.
