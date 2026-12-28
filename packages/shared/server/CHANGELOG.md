# @adapttable/server

## 0.8.2

### Patch Changes

- Updated dependencies [47c8391]
- Updated dependencies [c31741d]
- Updated dependencies [47c8391]
- Updated dependencies [47c8391]
- Updated dependencies [47c8391]
- Updated dependencies [6f0d066]
- Updated dependencies [47c8391]
- Updated dependencies [1bd11f7]
- Updated dependencies [a8e4859]
- Updated dependencies [47c8391]
- Updated dependencies [47c8391]
- Updated dependencies [cb92e70]
- Updated dependencies [a9b4a8e]
- Updated dependencies [e68576f]
- Updated dependencies [e61cee7]
- Updated dependencies [04af413]
  - @adapttable/core@6.1.0

## 0.8.1

### Patch Changes

- 944f93e: The package pages list every feature with its import and its guide, beside clips of the table at work.
- Updated dependencies [944f93e]
  - @adapttable/core@6.0.1

## 0.8.0

### Minor Changes

- 5c6d883: A table's sort is one list, `sortLevels`, and `setSortLevels` sets it. `setSort`, `sortBy` and `sortDir` are gone. `npx @adapttable/cli migrate-v6` rewrites your code.
  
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

### Patch Changes

- d534915: Server sources page by cursor, follow the table's mode and write their query.
  
  - A cursor source that cannot count its rows has a working pager in the paged mode: it reads "Page 2 of 3" for the pages visited plus the next one, and Next stops at the last page. A link to a page whose token is gone opens page 1. A `TableSource` of your own can set `pageCount` for the same pager.
  - `paginationMode="infinite"` on the table makes a server or query source load more instead of drawing a pager. A source given its own `paginationMode` keeps it, and a source of your own can follow the table through the optional `requestPaginationMode` method of `TableSource`.
  - A multi-column sort reaches the endpoint of a query source: `useQuerySource` sends `sortLevels`, as `useServerData` does.
  - `serializeTableQuery(query)` writes the query a server source hands your handler as a query string: page, search, sort, filters, the filter tree, grouping, aggregates and the cursor. `parseTableQuery` of `@adapttable/server` reads it back.
  - A React table hidden while its request runs, as in a kept tab, asks for its rows again when it is shown.
  - An infinite server list keeps the pages it has loaded when the next one fails. Retry, or scrolling on once the error is cleared, asks for the failed page again and adds it below.
  - A live change of the last loaded page, made while the next page of an infinite server list loads, updates that page in place.
  - A React table drawing a source you built (`useServerData`, or `useFrontendData` outside the table) moves its selection, pins, open details and drafts with a row that `rekeyRow` gives a new id.
  - In React, an infinite list keeps the pages it has loaded when a router hands the table a new `urlAdapter` for each address.
  - In Angular, a row of an infinite server list keeps its selection, pin and draft when a live feed gives it a new id.
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [d534915]
- Updated dependencies [4ff2e7b]
- Updated dependencies [d534915]
- Updated dependencies [06a3513]
- Updated dependencies [8214422]
- Updated dependencies [54e9ab7]
- Updated dependencies [96476e1]
- Updated dependencies [23b155b]
- Updated dependencies [57c879c]
- Updated dependencies [069559c]
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [5c6d883]
- Updated dependencies [5e18fb7]
- Updated dependencies [b8b08b8]
- Updated dependencies [cd0edbb]
- Updated dependencies [d534915]
- Updated dependencies [5cdc4b0]
- Updated dependencies [93e3c64]
- Updated dependencies [5cdc4b0]
- Updated dependencies [d534915]
- Updated dependencies [96476e1]
- Updated dependencies [d534915]
  - @adapttable/core@6.0.0

## 0.7.0

### Minor Changes

- c3ebaac: Grouping keys are a list, outermost first, everywhere a table states them: the source, the view state, the server query, `defaults.groupBy`, the engine and the AI table contract. The URL keeps `?groupBy=team,status`. `@adapttable/server` checks every key against its schema, and the agent's `view.setGroupBy` groups by several keys and undoes every level.

### Patch Changes

- Updated dependencies [6b3c64a]
- Updated dependencies [db6abf3]
- Updated dependencies [9c97e3d]
- Updated dependencies [c3ebaac]
- Updated dependencies [c3ebaac]
  - @adapttable/core@5.0.0

## 0.6.6

### Patch Changes

- Updated dependencies [cb94bea]
  - @adapttable/core@4.5.1

## 0.6.5

### Patch Changes

- Updated dependencies [d3bb936]
- Updated dependencies [698b60d]
  - @adapttable/core@4.5.0

## 0.6.4

### Patch Changes

- Updated dependencies [c9219ea]
- Updated dependencies [30dcbab]
- Updated dependencies [edcffb6]
- Updated dependencies [dfb01e1]
- Updated dependencies [bfe0c9a]
- Updated dependencies [1fd13dd]
- Updated dependencies [2fba883]
- Updated dependencies [1cc5816]
- Updated dependencies [c800fde]
- Updated dependencies [1e669e0]
  - @adapttable/core@4.4.0

## 0.6.3

### Patch Changes

- Updated dependencies [067648a]
- Updated dependencies [ef7e656]
- Updated dependencies [e01f8fd]
- Updated dependencies [27f0501]
- Updated dependencies [f5a6b28]
- Updated dependencies [4ceb45f]
  - @adapttable/core@4.3.0

## 0.6.2

### Patch Changes

- Updated dependencies [c30bc2e]
- Updated dependencies [c30bc2e]
- Updated dependencies [564ebe8]
  - @adapttable/core@4.2.0

## 0.6.1

### Patch Changes

- Updated dependencies [ea5761c]
- Updated dependencies [93bf6f1]
  - @adapttable/core@4.1.0

## 0.6.0

### Minor Changes

- a43602b: `prepareQuerySchema(schema)` reads a schema's allowed columns, declared filters, their parameters and static choices once, for a route that checks every request against the same schema. `parseTableQuery` takes the prepared schema in place of the schema and answers exactly as the schema would; a schema built per request is checked fresh as before.
- 9f42474: `splitFilterValues` is gone; `splitListParam` splits a multi-value filter parameter, from `@adapttable/server` and `@adapttable/core/query`.

### Patch Changes

- 56c5305: `parseTableQuery` reads a page or page size only when it is a whole decimal number, so `12abc` and `1.5` fall back to the default instead of reading as 12 and 1. A page whose offset would pass the largest safe integer is refused and reported, keeping `offset` exact. Dates the calendar does not have, such as February 30, are refused as not an ISO date. A filter tree with a malformed condition is refused whole and reported, instead of reaching the route with that condition pruned out of it.
- Updated dependencies [35abf7a]
- Updated dependencies [1bf65dd]
- Updated dependencies [ee0f202]
- Updated dependencies [225b501]
- Updated dependencies [7e27f45]
- Updated dependencies [536aa89]
- Updated dependencies [20c19a9]
- Updated dependencies [04d741f]
- Updated dependencies [9c18ce9]
- Updated dependencies [29dba96]
- Updated dependencies [cdbba81]
- Updated dependencies [bf57e9b]
- Updated dependencies [7e9d071]
- Updated dependencies [069735e]
- Updated dependencies [f6d17be]
- Updated dependencies [08be47a]
- Updated dependencies [1ee8c87]
- Updated dependencies [a4464a0]
- Updated dependencies [cb9f9db]
- Updated dependencies [43cf65e]
- Updated dependencies [69c475a]
- Updated dependencies [da4baa0]
- Updated dependencies [bee0c9f]
- Updated dependencies [636d0ad]
- Updated dependencies [8af4736]
- Updated dependencies [bb9ee7a]
- Updated dependencies [633e23c]
- Updated dependencies [d2beb5a]
- Updated dependencies [a96cfee]
- Updated dependencies [fbc52e8]
- Updated dependencies [ad4c90a]
- Updated dependencies [3ecb133]
- Updated dependencies [5a791f2]
- Updated dependencies [3c0ae19]
- Updated dependencies [6612d37]
- Updated dependencies [48cea86]
- Updated dependencies [4effc96]
- Updated dependencies [eb084d0]
- Updated dependencies [5b7bc3c]
- Updated dependencies [b36d160]
- Updated dependencies [3b2a5bd]
- Updated dependencies [c807131]
  - @adapttable/core@4.0.0

## 0.5.2

### Patch Changes

- Updated dependencies [6bee472]
- Updated dependencies [8c8eb0a]
  - @adapttable/core@3.16.0

## 0.5.1

### Patch Changes

- Updated dependencies [308e2f8]
- Updated dependencies [fb0e3af]
- Updated dependencies [e8d3443]
- Updated dependencies [2582d80]
- Updated dependencies [55d0118]
- Updated dependencies [e1bad04]
  - @adapttable/core@3.15.0

## 0.5.0

### Minor Changes

- 0fca0b0: Server, CLI and i18n read from core.
  
  - `@adapttable/core/query` carries everything a server needs to read a table link: the parameter names, `DEFAULT_LIMIT` and `MAX_LIMIT`, `FILTER_TYPE_OPS`, `parseDateOp`, `isListFilterOp`, `isValuelessFilterOp`, `parseGroupAggregateOverrides`, `splitListParam` and `safeDecode`.
  - `@adapttable/server`'s `parseTableQuery` takes its limits, parameter names, operators and filter types from there, so every state the table writes reads back as the same query. It reads group aggregation (`groupAgg`) into `groupAggregates`, refusing columns outside the schema, and never throws on a sort key whose escape is not valid UTF-8. `splitListParam` replaces `splitFilterValues`, kept as a deprecated alias.
  - A table that moves onto the server tier at runtime, or whose `onQueryChange` returns after a page change, asks the host for the page it is showing.
  - `init` writes the React, Angular and Vue starters from one scaffold core; the files, commands and steps it prints are unchanged.
  - Every locale is checked against core's per-feature label groups, so each language carries every string of every feature.

### Patch Changes

- 0fca0b0: Each entry point serves one audience, and the three bindings publish the same ones.
  
  - `@adapttable/core`'s main entry advertises the names a table reaches for. 651 names only the bindings use, or that no table, guide or example uses, are exported from `@adapttable/core/binding` (internal to AdaptTable packages) and stay on the main entry as deprecated aliases of the same value or type, so existing imports keep working. Undeprecated main-entry names: 1,494 → 845. The bindings take that machinery from `@adapttable/core/binding`.
  - React's main entry moves the 41 names only kits use to `@adapttable/react/adapter`, with deprecated aliases left on the main entry.
  - `@adapttable/react/pdf`, `/xlsx` and `@adapttable/angular/pdf`, `/xlsx` carry `exportPdf` / `exportXlsx` and core's PDF and XLSX helpers, as `@adapttable/vue` does; Angular's `exportPdf` and `exportXlsx` on `/features` are deprecated. Every Vue kit publishes the same entry points (`/export-csv`, `/export-pdf`, `/export-xlsx`, `/columns`, `/rows` where they were missing).
  - New on the bindings so hosts and kits do not reach into core: `applyRowPatches`, `updateRow`, `createMemoryAdapter` on `@adapttable/angular`; `createTableEngine` on `@adapttable/vue`; `treeRowAria` / `treeTableAria` on `@adapttable/react/adapter`. New on core: `filterTreeConditionChips`, `checklistSlice`, `nextChecklistViewport` (the three bindings' chips and checklists are built on them) and `EditableCellEditorCtrl`.
- Updated dependencies [0fca0b0]
- Updated dependencies [cbda297]
- Updated dependencies [39057e0]
- Updated dependencies [0fca0b0]
- Updated dependencies [9897b46]
- Updated dependencies [0fca0b0]
- Updated dependencies [8bc96c5]
- Updated dependencies [f20f914]
- Updated dependencies [aa07a99]
- Updated dependencies [b8b52f4]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
- Updated dependencies [0fca0b0]
  - @adapttable/core@3.14.0

## 0.4.16

### Patch Changes

- Updated dependencies [7dee39f]
  - @adapttable/core@3.13.1

## 0.4.15

### Patch Changes

- Updated dependencies [549ee08]
- Updated dependencies [702a702]
- Updated dependencies [7ee7489]
- Updated dependencies [b4f2c66]
- Updated dependencies [e50c6c8]
- Updated dependencies [858ef5b]
  - @adapttable/core@3.13.0

## 0.4.14

### Patch Changes

- Updated dependencies [e3e40e7]
  - @adapttable/core@3.12.0

## 0.4.13

### Patch Changes

- Updated dependencies [b33a9ee]
- Updated dependencies [426d44f]
  - @adapttable/core@3.11.0

## 0.4.12

### Patch Changes

- Updated dependencies [c201ffb]
- Updated dependencies [d35c348]
- Updated dependencies [d7ddec5]
  - @adapttable/core@3.10.0

## 0.4.11

### Patch Changes

- Updated dependencies [9213f9a]
  - @adapttable/core@3.9.1

## 0.4.10

### Patch Changes

- Updated dependencies [0120bd4]
- Updated dependencies [f3240c8]
- Updated dependencies [19da962]
- Updated dependencies [d32983f]
- Updated dependencies [da5d11b]
- Updated dependencies [1946b61]
- Updated dependencies [05b436c]
- Updated dependencies [88840eb]
- Updated dependencies [d32983f]
- Updated dependencies [aebbd39]
  - @adapttable/core@3.9.0

## 0.4.9

### Patch Changes

- Updated dependencies [143d5bf]
- Updated dependencies [8d1e749]
  - @adapttable/core@3.8.1

## 0.4.8

### Patch Changes

- Updated dependencies [42a4349]
  - @adapttable/core@3.8.0

## 0.4.7

### Patch Changes

- Updated dependencies [d6e065c]
- Updated dependencies [643545d]
- Updated dependencies [ed815b3]
- Updated dependencies [96e5cc0]
  - @adapttable/core@3.7.0

## 0.4.6

### Patch Changes

- Updated dependencies [4613ab6]
- Updated dependencies [73d62b5]
- Updated dependencies [8c6aeda]
- Updated dependencies [6bec4e8]
- Updated dependencies [1bce1a4]
  - @adapttable/core@3.6.0

## 0.4.5

### Patch Changes

- Updated dependencies [e5615bd]
  - @adapttable/core@3.5.0

## 0.4.4

### Patch Changes

- Updated dependencies [7ee30f8]
- Updated dependencies [343239c]
  - @adapttable/core@3.4.0

## 0.4.3

### Patch Changes

- Updated dependencies [36d14b9]
- Updated dependencies [36d14b9]
- Updated dependencies [36d14b9]
- Updated dependencies [36d14b9]
  - @adapttable/core@3.3.0

## 0.4.2

### Patch Changes

- cbe937e: The docs and live demo now live at [adapttable.orwamahmoud.com](https://adapttable.orwamahmoud.com/), with React docs under `/react/`. Package homepages and README links point there; the previous addresses redirect.
- Updated dependencies [cbe937e]
  - @adapttable/core@3.2.2

## 0.4.1

### Patch Changes

- Updated dependencies [32677fd]
- Updated dependencies [068ba7e]
- Updated dependencies [6911b24]
- Updated dependencies [46a9ec3]
- Updated dependencies [7565dc4]
- Updated dependencies [79c9956]
- Updated dependencies [57d1217]
  - @adapttable/core@3.2.1

## 0.4.0

### Minor Changes

- cc920fc: `groupByKeys` is opt-in for every schema: `parseTableQuery` lists every grouping key only when the schema sets `groupByKeys: true`. Schemas with `columns: "any"` or declared `filters` now return `groupByKeys` only with the flag; `groupBy` is unchanged.

### Patch Changes

- Updated dependencies [3cf4297]
- Updated dependencies [037c2a5]
  - @adapttable/core@3.2.0

## 0.3.0

### Minor Changes

- ea48c20: `parseTableQuery` checks at the level the schema asks for: `columns: "any"` parses and shapes every filter into `shapedFilters`; `filters` — a `{ key: type }` shorthand or the table's own `FilterDef[]` — types each one into `typedFilters`, checks its operator, numbers, dates and static options, and refuses undeclared filters and bad tree conditions. `groupByKeys` reports nested grouping, `pickFilters` scopes filters per user or role, and `splitFilterValues` reads a multi-value filter. A column-list schema returns exactly what it did before. `@adapttable/core/query` exports the filter model a server needs.

### Patch Changes

- Updated dependencies [96110a1]
- Updated dependencies [9c0d3ef]
- Updated dependencies [c587812]
- Updated dependencies [d90cdd1]
- Updated dependencies [832d63d]
- Updated dependencies [e245987]
- Updated dependencies [d91b4f1]
- Updated dependencies [d6e7d65]
- Updated dependencies [ea48c20]
- Updated dependencies [091be10]
  - @adapttable/core@3.1.0

## 0.2.0

### Minor Changes

- 65fcbed: Raise the supported Node.js minimum from 18.18.0 to 22.12.0.
  Consumers using an earlier Node release must upgrade their development,
  build and server environments.
  
  Browser React integrations continue to support React 18 and 19. Package
  versions are independent; consumers do not need to match version numbers
  across AdaptTable packages.

### Patch Changes

- e2e22c3: Publish exact AdaptTable runtime dependency versions rather than major-caret
  ranges. Each package resolves the sibling versions it was released with;
  consumers do not need to align package version numbers manually.
- Updated dependencies [28b3c3d]
- Updated dependencies [65fcbed]
- Updated dependencies [278a6d5]
- Updated dependencies [cd45219]
- Updated dependencies [4d05d7b]
- Updated dependencies [cd45219]
- Updated dependencies [4d05d7b]
  - @adapttable/core@3.0.0

## 0.1.1

### Patch Changes

- f8ba086: The README states the query parser's measured size, 1.6 KB gzipped, and the
  bundle budget now checks that figure against the build.
- Updated dependencies [f8ba086]
- Updated dependencies [f8ba086]
- Updated dependencies [f8ba086]
- Updated dependencies [f8ba086]
- Updated dependencies [f8ba086]
- Updated dependencies [f8ba086]
- Updated dependencies [f8ba086]
- Updated dependencies [f8ba086]
- Updated dependencies [f8ba086]
- Updated dependencies [f8ba086]
  - @adapttable/core@2.9.0

## 0.1.0

### Minor Changes

- 96f8e42: New package: `@adapttable/server` parses and validates an AdaptTable query on
  the server.

  The table's URL is state in the browser and user input everywhere else.
  `parseTableQuery` takes the columns a client is allowed to name and drops
  anything else — a `sortBy` chosen by the caller never reaches your database.

  It never throws: a stale bookmark degrades to a simpler table rather than an
  error page, and everything refused is reported so a route that would rather
  answer 400 can. Filter trees are all-or-nothing, because dropping one condition
  out of an AND quietly widens the result set.

  Takes a `Request`, a `URL`, a query string or `URLSearchParams`, so Next.js
  route handlers, Remix loaders and Server Actions all work without an adapter.

### Patch Changes

- ce10f8e: A shared pivot keeps its subtotals, its grand totals and its folded groups.

  The `pivot` parameter carries all of it —
  `pivot=rows:region,team;cols:quarter;sum:amount;sub:0;hide:EU/Alpha` — so a link
  or a saved view reopens showing what its sender was looking at, not the axes
  with everything else switched back on. `usePivotUrlState` returns `collapsed`
  and `onCollapsedChange` beside the configuration, and `collapsed` is what
  `pivot`'s option takes, so the link and the rendering cannot disagree.

  `serializePivotState` and `deserializePivotState` are the encoding including the
  folded set, as a `PivotUrlState`; both are on `@adapttable/core/pivot` and on the
  React-free `@adapttable/core/query`. Only departures from the defaults are
  written, so a link or a view from before these fields existed reads back exactly
  as it did.

  `parseTableQuery` keeps the switches on its `pivot` and reports the folded keys
  as `pivotCollapsed`. They are dimension values rather than column names, so no
  schema vouches for them: parameterise them like a search term.

- 4cc9283: Runs in a backend with no React. The codecs come from `@adapttable/core/query`,
  so nothing in the installed graph imports React or carries a `"use client"`
  boundary — `npm install @adapttable/server` in an Express or Fastify service
  gets a 1.5 KB parser and no UI library.
- Updated dependencies [0bfd172]
- Updated dependencies [8845b98]
- Updated dependencies [1bb8ad7]
- Updated dependencies [894a534]
- Updated dependencies [e4bfb52]
- Updated dependencies [6f2be24]
- Updated dependencies [aec669e]
- Updated dependencies [fa40ade]
- Updated dependencies [d506851]
- Updated dependencies [e27bd64]
- Updated dependencies [0a2dbfc]
- Updated dependencies [2401b28]
- Updated dependencies [96a0b6e]
- Updated dependencies [eec7ebc]
- Updated dependencies [dc8dfda]
- Updated dependencies [57dde1f]
- Updated dependencies [2ac7bbd]
- Updated dependencies [31a5bf5]
- Updated dependencies [b3475de]
- Updated dependencies [42b6d58]
- Updated dependencies [96515e8]
- Updated dependencies [7fd1e26]
- Updated dependencies [0dee45f]
- Updated dependencies [5df7f9f]
- Updated dependencies [340f14b]
- Updated dependencies [8845b98]
- Updated dependencies [29d155e]
- Updated dependencies [b3475de]
- Updated dependencies [1a20be6]
- Updated dependencies [5c3d728]
- Updated dependencies [19467ec]
- Updated dependencies [31a5bf5]
- Updated dependencies [b30f8ae]
- Updated dependencies [25d4981]
- Updated dependencies [9384217]
- Updated dependencies [ce10f8e]
- Updated dependencies [2b184ca]
- Updated dependencies [d1753b2]
- Updated dependencies [50ca0c5]
- Updated dependencies [241f9d4]
- Updated dependencies [7477cde]
- Updated dependencies [aec3bf8]
- Updated dependencies [8845b98]
- Updated dependencies [d490ff8]
- Updated dependencies [853385d]
- Updated dependencies [d9bbd70]
- Updated dependencies [aa88f46]
- Updated dependencies [26d6855]
- Updated dependencies [010beb4]
- Updated dependencies [6997d72]
- Updated dependencies [adbd98e]
- Updated dependencies [44df311]
- Updated dependencies [c4ffc69]
- Updated dependencies [8e9c854]
- Updated dependencies [8359d83]
- Updated dependencies [4b8e0aa]
- Updated dependencies [0b58368]
- Updated dependencies [fb30d4a]
- Updated dependencies [2ac7bbd]
- Updated dependencies [b3475de]
- Updated dependencies [864ef5d]
- Updated dependencies [b3475de]
  - @adapttable/core@2.6.0
