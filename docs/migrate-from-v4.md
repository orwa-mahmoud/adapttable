# Upgrading from v4

v5 keeps `@adapttable/core`'s main entry to the vocabulary an application
uses: tables, engines, sources, columns, sorting, filtering, paging and their
types. The values only a framework binding calls, and the export writers, now
live on the entries that own them. The types of those values stay on
`@adapttable/core`; a type import changes only where the type itself has a new
name, listed under [Renamed](#renamed). Saved views and links written by v4
open the same view in v5.

## Run the codemod

The import moves are mechanical, and the CLI applies them:

```bash
npx @adapttable/cli migrate-v5 src
```

It moves each named value import to the entry that serves it now, and imports
each renamed value or type under its v5 name while keeping the name the file
uses: `import type { EditingLifecycleExtras }` becomes
`import type { EditingOptions as EditingLifecycleExtras }`. It reads `.vue`
components as well as script files. `--check` reports without writing and
exits non-zero when a file would change.

## Moved imports

| v4 import from `@adapttable/core`                                                                                                                                                                                                                                                                                                                                                                          | v5 import                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| CSV and export values: `buildTableCsv`, `downloadTableCsv`, `makeExportCsvHandler`, `rowsToCsv`, `csvWriter`, `deferredPdfWriter`, `deferredXlsxWriter` and the rest of the export helpers                                                                                                                                                                                                                 | `@adapttable/core/export`   |
| `createTableEngine`                                                                                                                                                                                                                                                                                                                                                                                        | `@adapttable/core/engine`   |
| `createIncrementalView` and the aggregation values: `aggregate`, `aggregationModel`, `declaredAggregates`, `resolveAggregatable`, `resolveEffectiveAggregation` and the rest                                                                                                                                                                                                                               | `@adapttable/core/grouping` |
| `resolveLabels`                                                                                                                                                                                                                                                                                                                                                                                            | `@adapttable/core/locale`   |
| Binding machinery: the grouping panel controller and projection, the row-reorder controller (`createRowReorderController`, `rowReorderRowAttributes`, `isRowMovePending`), row-pin and row-action keys, context-menu and filter-chrome helpers (`collectChecklistValues`, `HEADER_FILTER_SESSION_ATTR`, `offersAllMatching`), sparkline and panel helpers, `approvalReview` and the other approval helpers | `@adapttable/core/binding`  |

The full list is the codemod's table in
`packages/shared/cli/src/migrateV5Moves.ts`.

## Typed editing options

`editing`, `rowEditing` and `batchEditing` take an `EditingOptions<TRow>` second argument in
every binding, the same fields everywhere (core's `EditingOptions` plus the binding's
`onDirtyChange`). React's and Angular's took an untyped object, so a misspelled option was
ignored; the compiler now names it. Code that compiled and passed real options keeps working.

## Options objects

These feature factories take an options object where they took a positional flag, so a later
option is an added field rather than a new argument:

| v4                                                                                                                                                                                                                                                                        | v5                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `print(onPrint, true)`                                                                                                                                                                                                                                                    | `print(onPrint, { button: true })`                                                                             |
| Vue `useColumnLayout(columns, options, groups, collapsible)`                                                                                                                                                                                                              | `useColumnLayout(() => ({ columns, ...options, columnGroups: groups, collapsibleColumnGroups: collapsible }))` |
| `cellSpan(getCellSpan, "plain")`                                                                                                                                                                                                                                          | `cellSpan(getCellSpan, { appearance: "plain" })`                                                               |
| Angular `injectFullscreen`, `injectHighlight`, `injectMediaQuery`, `injectPrefersReducedMotion`, `injectCommandPalette`, `injectShortcuts`, `injectColumnDrag`, `injectContextMenu`, `injectFeatureState`, `injectRowMutations`, `injectTableEditHistory`: `…, injector)` | `…, { injector })`, the `InjectorOptions` every other `inject*` already takes                                  |
| `rowDetail(render, ids)`, `nestedTable(nested, ids)`                                                                                                                                                                                                                      | `rowDetail(render, { defaultExpandedRowIds: ids })`, `nestedTable(nested, { defaultExpandedRowIds: ids })`     |
| Vue `rowDetail(render, ids, options)`                                                                                                                                                                                                                                     | `rowDetail(render, { defaultExpandedRowIds: ids, ...options })`                                                |

## Kit machinery off the binding main entries

A binding's main entry serves what a table uses; kit machinery lives on its
`/adapter` entry. The codemod moves these imports:

| v4 import                                                                                                                                                                                                                                                                                                                                                                                                                | v5 import                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- |
| From `@adapttable/react`: `PIN_Z`, `edgePinStyle`, `pinnedCellStyle`, `partitionPinnedRows`, `EMPTY_ROW_PIN_STATE`, the row-action keys (`DELETE_`, `DUPLICATE_`, `PIN_TOP_`, `PIN_BOTTOM_`, `UNPIN_ROW_ACTION_KEY`), `DEFAULT_SHORTCUTS`, the `CHECKLIST_*` sizes, `filterDefForColumn`, `filterOpLabel`, `filterTreeChipLabel`, `parseBooleanChoice`, `scalarFilterText`, `isDeclarativeFilters`, `withKitEnvironment` | `@adapttable/react/adapter`   |
| From `@adapttable/vue`: `partitionPinnedRows`, `EMPTY_ROW_PIN_STATE` and the row-action keys                                                                                                                                                                                                                                                                                                                             | `@adapttable/vue/adapter`     |
| From `@adapttable/vue`: `createTableEngine`                                                                                                                                                                                                                                                                                                                                                                              | `@adapttable/core/engine`     |
| From `@adapttable/angular`: `DEFAULT_SHORTCUTS`, `featureStateKey`, `slotRender`                                                                                                                                                                                                                                                                                                                                         | `@adapttable/angular/adapter` |

## Grouping keys are a list

`groupBy` is a list of keys, outermost first, everywhere past the URL: the source
(`source.groupBy`), `setGroupBy(keys)`, `initializeGroupBy(keys)`, the view state, the
`TableQueryParams` a query handler receives, `defaults.groupBy` and the engine's
`{ type: "setGroupBy", keys }` operation. An empty list is no grouping. The URL still reads
`?groupBy=team,status`; each key is percent-encoded, so a key may hold a comma. The `groupBy`
prop and `grouping(…)` still take one key or a list.

| v4                                                    | v5                                                 |
| ----------------------------------------------------- | -------------------------------------------------- |
| `source.groupBy === "team,status"`                    | `source.groupBy` is `["team", "status"]`           |
| `source.setGroupBy("team")` / `setGroupBy(undefined)` | `source.setGroupBy(["team"])` / `setGroupBy([])`   |
| `defaults: { groupBy: "team" }`                       | `defaults: { groupBy: ["team"] }`                  |
| server `groupByKeys: true` and `query.groupByKeys`    | `query.groupBy`, always a list                     |
| AI table `setGroupBy?(key)`, `groupBy?: string`       | `setGroupBy?(keys)`, `groupBy?: readonly string[]` |

The codemod cannot rewrite values, so these call sites are changed by hand; the compiler names each one.

## Spanning column headers are a feature

Grouped columns (a parent with `children`, or leaves sharing `group`) draw their
spanning header rows only when the table composes `columnGroups()` or
`collapsibleColumnGroups()`. Without either, the leaves sit under one flat header row,
and a development build warns once. A table that already composes
`collapsibleColumnGroups()` needs no change; a table with static groups, a pivot table
included, adds `columnGroups()` from the kit's `/column-groups` entry. A table without
groups no longer ships the header planner.

| v4                                                      | v5                                                                    |
| ------------------------------------------------------- | --------------------------------------------------------------------- |
| Grouped columns draw spanning headers with no feature   | `features={[columnGroups()]}`, from `@adapttable/<kit>/column-groups` |
| `pivotTableModel(result)` straight into the `DataTable` | the same, with `columnGroups()` in the table's `features`             |

The codemod cannot tell which tables group their columns, so this one is added by hand.

## AI session machinery

`@adapttable/ai` serves what an application composes: the agent session, the adapters, the
catalog, the errors it throws and the types it writes against. The transaction, approval, undo,
receipt, stream and view-stamp machinery its own entries and the AI bindings compose lives on
`@adapttable/ai/runtime`, an internal entry. The codemod moves those imports.

## Renamed

| v4 name                                                                                                                                                                                                           | v5 name                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `computed` from `@adapttable/core`, `@adapttable/react` and `@adapttable/vue`                                                                                                                                     | `computedColumn`                                                                                                                                                                                                                                             |
| Vue `LazyChildrenVueOptions`, `BatchEditStoreOptions`, `CellEditSessionOptions`, `CellSaveStoreOptions`, `RowEditStoreOptions`, `DirtyCellsOptions`, `EditHistoryControllerOptions`, `EditValidationStoreOptions` | `UseLazyChildrenOptions`, `UseBatchEditingOptions`, `UseCellEditingOptions`, `UseCellSaveStateOptions`, `UseRowEditingOptions`, `UseDirtyCellsOptions`, `UseEditHistoryOptions`, `UseEditValidationOptions` (a hook `useX` takes `UseXOptions`, as in React) |
| Vue `VueSelectionOptions`, Angular `SelectionOptions`                                                                                                                                                             | `SelectionFeatureOptions`, the name React uses                                                                                                                                                                                                               |
| Angular `CellEditingOptions`, `DirtyCellsOptions`, `GridFocusOptions`                                                                                                                                             | `CellEditingInjectOptions`, `DirtyCellsInjectOptions`, `GridFocusInjectOptions` (an `injectX` takes `XInjectOptions`)                                                                                                                                        |
| Angular `injectRowSelection`, `RowSelectionOptions`                                                                                                                                                               | `injectSelection`, `SelectionInjectOptions`                                                                                                                                                                                                                  |
| Angular `injectTableEditHistory`                                                                                                                                                                                  | `injectEditHistory`                                                                                                                                                                                                                                          |
| Angular `RowDetailOptions` from `@adapttable/angular/adapter` (the `injectRowDetail` options)                                                                                                                     | `RowDetailInjectOptions`; `RowDetailOptions` is core's `rowDetail` options                                                                                                                                                                                   |
| Angular `EditableCellEditorCtrl` from `@adapttable/angular/adapter` (a kit editor's props, with `label`)                                                                                                          | `LabeledEditableCellEditorCtrl`; `EditableCellEditorCtrl` is core's                                                                                                                                                                                          |
| React `TableFeatureMountContext`                                                                                                                                                                                  | `FeatureMountContext`, the name Vue and Angular use                                                                                                                                                                                                          |
| `AggregateFn` (type) from `@adapttable/core` and its entries                                                                                                                                                      | `AggregateName`                                                                                                                                                                                                                                              |
| `Density` (type) from `@adapttable/react`, `/adapter`, `/features` and `@adapttable/vue`                                                                                                                          | `TableDensity`                                                                                                                                                                                                                                               |
| `EditableCellActivateControlProps` (type) from `@adapttable/react/adapter`                                                                                                                                        | `EditableCellActivateProps`                                                                                                                                                                                                                                  |
| `EditingLifecycleExtras` (type) from `@adapttable/vue/features`, `@adapttable/angular/features` and the Vue kits' `/editing` and `/batch-editing` entries                                                         | `EditingOptions`                                                                                                                                                                                                                                             |
| `FIND_URL_WRITE_DEBOUNCE_MS`, `URL_SLICE_WRITE_DEBOUNCE_MS`, `DENSITY_URL_WRITE_DEBOUNCE_MS`, `LAYOUT_URL_WRITE_DEBOUNCE_MS`, `FORMULA_URL_WRITE_DEBOUNCE_MS`, `PIVOT_URL_WRITE_DEBOUNCE_MS`                      | `URL_WRITE_DEBOUNCE_MS` on `@adapttable/core` and each binding's main entry                                                                                                                                                                                  |
| React `flattenReactColumnTree` from `@adapttable/react/adapter`                                                                                                                                                   | `flattenColumns`, also on `@adapttable/react`, the name Vue and Angular use                                                                                                                                                                                  |
| Angular `filterOptionsFor(def, { injector })`                                                                                                                                                                     | `injectFilterOptions(def, { injector? })`; the injector is optional inside an injection context                                                                                                                                                              |
| Vue `primitiveText`, and `primitiveText` from `@adapttable/core/binding`                                                                                                                                          | `columnPathText`, the one name for a data-path value as cell text                                                                                                                                                                                            |
| `SelectionStatsOptions` (type) from `@adapttable/vue/features` and `@adapttable/angular/features`                                                                                                                 | the same type from `@adapttable/core`                                                                                                                                                                                                                        |

Each renamed type was a second name for the same type. The column helper no longer shares its name with Vue's and Angular's own
`computed`. The codemod imports the new name under the old local name, so call
sites keep working until you rename them.

## Stability tiers

v5 states what each entry promises; see [Stability tiers](./versioning.md#stability-tiers).
Application code that imports only from the application tier upgrades across
v5 minors without changes.
