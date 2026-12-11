---
"@adapttable/core": major
"@adapttable/cli": minor
---

`@adapttable/core`'s main entry now carries only what an application uses, and importing all of it
costs 24.0 KiB gzip instead of 48.7 KiB. CSV building and the export writers moved to
`@adapttable/core/export`, `resolveLabels` to `@adapttable/core/locale`, `createTableEngine` to `@adapttable/core/engine`, `createIncrementalView` and the aggregation values (`aggregate`, `aggregationModel`, `resolveAggregatable` and the rest) to `@adapttable/core/grouping`, and binding machinery
(grouping panel controller, row-action keys, approval helpers and the rest) to
`@adapttable/core/binding`. Types stay on the main entry. `npx @adapttable/cli migrate-v5 src`
rewrites the imports; [Upgrading from v4](https://adapttable.orwamahmoud.com/react/migrate-from-v4/)
lists every move.
