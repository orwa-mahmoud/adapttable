---
"@adapttable/core": major
"@adapttable/server": minor
"@adapttable/ai": minor
---

A table's sort is one list, `sortLevels`, and `setSortLevels` sets it. `setSort`, `sortBy` and `sortDir` are gone. `npx @adapttable/cli migrate-v6` rewrites your code.

- `source.setSort("name", "desc")` is `source.setSortLevels([{ key: "name", dir: "desc" }])`, and an empty list clears the sort.
- `defaults: { sortBy: "name" }` is `defaults: { sortLevels: [{ key: "name", dir: "asc" }] }`.
- A sort by one column is a list of one level. A query handler that reads `query.sortBy` and `query.sortDir` reads `query.sortLevels[0]`.
- The address holds `sort=name:desc`. Links and saved views with `sortBy` and `sortDir` still open sorted, and `parseTableQuery` reads both forms. A backend that parses the query string itself reads `sort`.
- The engine takes `{ type: "setSortLevels", levels }`, and `createTableEngine` takes `defaults.sortLevels`.
- `@adapttable/ai`: the capability `view.setSort` is `view.setSortLevels`, with `{ levels: [{ key, dir }] }`, so an assistant can sort by several columns. The context, the observation and `view.describe` give `sortLevels`. A backend or a policy that names the capability uses the new name.
- `@adapttable/ai`: the context's `pinnedRows` takes only `{ top, bottom }`, two lists of row ids.
- A sort by several columns blocks dragging rows, as a sort by one does.
- A `FilterEngine` you write by hand adds the member `createTableFilters`, exported from `@adapttable/core/binding`. An engine made by `createFilterEngine` has it.
- The defaults a nested table is handed (`NestedTableDefaults`) have no `urlSync`: a table keeps its view in memory unless it composes `urlState()`. Remove a binding such as `[urlSync]="d.urlSync"`.
- `coreColumnSelectionCheckbox()` and `coreSelectionStats()` work on the selected cells and add no row checkboxes. Compose `coreSelection()` or `coreBulkActions()` for them.
- `@adapttable/core/binding`: `nextSortLevels`, `sortLevelOf` and `readSortLevels` take the place of `nextSort`, `headerSortDir` and `readSortDir`. `PARAM_SORT_BY` and `PARAM_SORT_DIR` are on `@adapttable/core/query`.
