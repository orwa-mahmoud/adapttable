---
"@adapttable/core": minor
"@adapttable/react": patch
"@adapttable/vue": patch
"@adapttable/angular": patch
---

`paginationMode` on the table reaches a server source. With
`paginationMode="infinite"` on `<DataTable>`, a `useServerData` or
`useQuerySource` source (`injectServerData` and `injectQuerySource` in Angular)
loads more instead of drawing a pager; a source given its own `paginationMode`
keeps it. A source of your own can follow the table through the optional
`requestPaginationMode` method of `TableSource`.
