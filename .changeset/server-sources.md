---
"@adapttable/angular": minor
"@adapttable/core": minor
"@adapttable/ng-zorro": patch
"@adapttable/ngx-bootstrap": patch
"@adapttable/react": minor
"@adapttable/server": patch
"@adapttable/vue": minor
---

Server sources page by cursor, follow the table's mode and write their query.

- A cursor source that cannot count its rows has a working pager in the paged mode: it reads "Page 2 of 3" for the pages visited plus the next one, and Next stops at the last page. A link to a page whose token is gone opens page 1. A `TableSource` of your own can set `pageCount` for the same pager.
- `paginationMode="infinite"` on the table makes a server or query source load more instead of drawing a pager. A source given its own `paginationMode` keeps it, and a source of your own can follow the table through the optional `requestPaginationMode` method of `TableSource`.
- A multi-column sort reaches the endpoint of a query source: `useQuerySource` sends `sortLevels`, as `useServerData` does. A single sort is still `sortBy` and `sortDir` alone.
- `serializeTableQuery(query)` writes the query a server source hands your handler as a query string: page, search, sort, filters, the filter tree, grouping, aggregates and the cursor. `parseTableQuery` of `@adapttable/server` reads it back.
- A React table hidden while its request runs, as in a kept tab, asks for its rows again when it is shown.
- An infinite server list keeps the pages it has loaded when the next one fails. Retry, or scrolling on once the error is cleared, asks for the failed page again and adds it below.
- A live change of the last loaded page, made while the next page of an infinite server list loads, updates that page in place.
- A React table drawing a source you built (`useServerData`, or `useFrontendData` outside the table) moves its selection, pins, open details and drafts with a row that `rekeyRow` gives a new id.
- In React, an infinite list keeps the pages it has loaded when a router hands the table a new `urlAdapter` for each address.
- In Angular, a row of an infinite server list keeps its selection, pin and draft when a live feed gives it a new id.
