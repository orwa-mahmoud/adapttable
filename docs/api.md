# AdaptTable API reference — DataTable, columns, hooks

The complete public surface. Every symbol ships full TypeScript types and
JSDoc, so editor autocomplete mirrors everything below.

## `<DataTable>` props

Every adapter (`@adapttable/mantine`, `mui`, `chakra`, `antd`, `radix`, `base-ui`, `shadcn`, `unstyled`)
exports `DataTable<TRow>`. The props below are the shared core surface
(`BaseDataTableProps`); kit-specific extras follow in
[Adapter extras](#adapter-extras).

### Data

| Prop             | Type                                                   | Default  | Description                                                                                                                                                                                                                  |
| ---------------- | ------------------------------------------------------ | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`         | `TableSource<TRow>`                                    | —        | Data + state contract from `useFrontendData` / `useQuerySource`; adapters make it optional when you pass `data` instead.                                                                                                     |
| `rowKey`         | `(row: TRow) => string`                                | —        | Stable React key extractor for a row (required).                                                                                                                                                                             |
| `features`       | `readonly TableFeature<TRow>[]`                        | —        | Compose opt-in features from `@adapttable/<kit>/<feature>` subpaths. The import is the switch, and the only way to arm a feature. See [feature composition](./features.md).                                                  |
| `defaults`       | `Partial<TableQueryParams> & { extra?: ExtraFilters }` | —        | Initial state applied while the URL is silent about a key (e.g. `{ limit: 10, sortLevels: [{ key: "name", dir: "asc" }] }`); the user's changes and explicit URL params win. With a `source`, pass it to the source instead. |
| `paginationMode` | `PaginationMode`                                       | `"auto"` | `"paged"`, `"infinite"`, or `"auto"` (mobile resolves to infinite, desktop to paged). `virtualize()` applies in infinite mode.                                                                                               |

Feature factory options are not `DataTable` props. For example, compose
`columnMenu()`, `filters(defs)`, `editing(save)` or `virtualize()` in
`features`; each feature page documents its options.

### Interactive row grouping

Each kit exports `groupingPanel` from
`@adapttable/<kit>/grouping-panel`:

```tsx
import { groupingPanel } from "@adapttable/mantine/grouping-panel";

groupingPanel();
groupingPanel(["team", "status"], extras);
```

`groupingPanel(groupBy?, extras?)` owns the ordinary grouping row model,
group-header renderers, and the kit-native panel. The optional first argument
is a column key or ordered list; the second is `GroupingExtras<TRow>`. Use
plain `grouping(groupBy)` only for code-fixed grouping with no interactive panel.
When `columnMenu()` is also composed, its menu model adds Group by/Ungroup and
per-column aggregation choices.

### Columns & layout

| Prop                   | Type                                | Default | Description                                                                                                                    |
| ---------------------- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `columns`              | `ColumnInput<TRow>[]`               | —       | Leaf `ColumnDef`s and optional `ColumnGroupDef` parents — see [ColumnDef](#columndef) and [column groups](./column-groups.md). |
| `columnLayout`         | `ColumnLayoutState`                 | —       | Controlled column layout (hidden/order/pinned/widths).                                                                         |
| `onColumnLayoutChange` | `(next: ColumnLayoutState) => void` | —       | Change handler for the controlled column layout.                                                                               |
| `defaultColumnLayout`  | `Partial<ColumnLayoutState>`        | —       | Initial column layout for the uncontrolled mode.                                                                               |
| `maxHeight`            | `number`                            | —       | Fixed-height scroll box (px) enabling sideways scrolling + column pinning; omit for page scroll.                               |
| `sortByOptions`        | `SortByOption[]`                    | —       | Options for the **Sort by** select of `cards()`.                                                                               |

A passed layout is applied by a layout feature. `columnLayout()` from
`@adapttable/<kit>/column-layout` applies its hidden columns, order, pins, widths
and names and draws no control; `columnMenu()`, `resizableColumns()`,
`fitColumns()`, `collapsibleColumnGroups()`, `contextMenu()` and `savedViews()`
apply it too. A table with none of them applies none of the layout, and
says so in development.

Rename persistence is the Columns menu's option: `columnMenu({ onRename })` from
`@adapttable/<kit>/column-menu` receives `(key, name)` for a `renameable`
column's accepted display name.

### Filters & search

| Prop                | Type         | Default | Description                                                                                       |
| ------------------- | ------------ | ------- | ------------------------------------------------------------------------------------------------- |
| `onClearFilters`    | `() => void` | —       | Clear-filters handler used by the panel + chip strip (built-in `clearExtras` fallback otherwise). |
| `searchable`        | `boolean`    | `true`  | Whether `search()` draws its box; `false` hides it.                                               |
| `pager`             | `boolean`    | `true`  | Render the built-in pager; `false` leaves it out while the table keeps paging.                    |
| `searchPlaceholder` | `string`     | —       | Placeholder for the search input.                                                                 |
| `searchDebounceMs`  | `number`     | `300`   | Debounce in ms for committing the search input to the source.                                     |

#### `filters(defs?, options?)`

Options of the `filters` feature from `@adapttable/<kit>/filters`.

| Option         | Type                                | Default     | Description                                                                                                                                                                                                           |
| -------------- | ----------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mode`         | `"popover" \| "drawer" \| "header"` | `"popover"` | Container for a composed `filters()` feature. Popover: anchored card, no backdrop. Drawer: panel + backdrop. Header: per-column icons; hides the Filters button unless the AND/OR tree is on (`toolbarShowsFilters`). |
| `filterLabels` | `Record<string, ChipLabelResolver>` | —           | Per-filter-key chip label resolvers. Declarative `filters()` definitions derive them automatically; needed only for hand-drawn JSX filters (or to override a derived label).                                          |
| `extraChips`   | `ActiveFilterChip[]`                | —           | Extra chips driven by non-URL state, merged with the derived chips.                                                                                                                                                   |
| `fields`       | `boolean`                           | `true`      | Mount the per-field Filters form; `false` keeps only the AND/OR tree in that chrome. With `headerFilters()` the form leaves the panel while the table draws header cells; `true` keeps it.                            |

#### `headerFilters(options?)`

Options of the `headerFilters` feature from `@adapttable/<kit>/header-filters`.
Their type in Vue is `HeaderFiltersOptions`, exported by the same entry and by
`@adapttable/vue/features`.

| Option          | Type      | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------- | --------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `closeOnSelect` | `boolean` | `false` | Close a header-filter overlay after a finished single-control write (a select/boolean value, or a valueless operator such as "Is empty"). Off by default — picking an operator on a field that still has a value input does not dismiss. Outside click and Escape always close. `useHeaderFilterOverlay` / `bindHeaderFilterDismiss` / `headerFilterFieldIsComplete` / `usePointerDismiss` / `HeaderFilterSessionProps` / `HeaderFilterOpenProvider` / `HeaderFilterOpenContext` / `HeaderFilterOpenHost`. |

### Selection & actions

Selection turns on with the `selection(options?)` feature from
`@adapttable/<kit>/selection` (`selectedIds`, `onSelectionChange`, `getId`,
`defaultSelectedIds`). Its option type is `SelectionFeatureOptions` in every
binding; `selectedIds` may be a ref or a getter in Vue, and a signal in
Angular. See [selection](./selection.md).

| Prop               | Type                       | Default          | Description                                                                                                                                                                                                               |
| ------------------ | -------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rowActionsLayout` | `RowActionsLayout`         | `"buttons"`      | How the trailing actions column renders. Omit or `"buttons"` for a horizontal strip. `"menu"` collapses visible actions into a 3-dot menu using each kit's own Menu. Ignored when `renderRowActions` is set.              |
| `renderRowActions` | `RowActionsRenderer<TRow>` | —                | Replace the trailing actions cell (desktop and mobile cards). Receives the resolved action list (host + built-in duplicate / delete / pin). The column still only appears when there are row actions or row-mode editing. |
| `confirm`          | `ConfirmHandler`           | `window.confirm` | Confirmation handler for actions that declare a `confirm` block. Where no dialog exists (SSR, some webviews), the default DENIES the action and dev-warns — pass your own handler for dialogless environments.            |

### Appearance & chrome

| Prop                  | Type                                                            | Default         | Description                                                                                                                                                                                                                         |
| --------------------- | --------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tableLabel`          | `string`                                                        | —               | Accessible label for the table.                                                                                                                                                                                                     |
| `labels`              | `TableLabels`                                                   | English         | Pre-translated label overrides; missing keys fall back to English defaults.                                                                                                                                                         |
| `dir`                 | `"ltr" \| "rtl"`                                                | `"ltr"`         | Text direction.                                                                                                                                                                                                                     |
| `locale`              | `string`                                                        | —               | Active locale tag (e.g. `"ar"`, `"ar-EG"`) driving per-column `i18n` data-path resolution.                                                                                                                                          |
| `density`             | `"comfortable" \| "compact"`                                    | `"comfortable"` | Row density; each adapter maps it to its kit's table size. With `densityChooser()` composed, omit this and the feature keeps the choice in the URL; pass it to control density and pair with `onDensityChange` to observe requests. |
| `defaultDensity`      | `"comfortable" \| "compact"`                                    | `"comfortable"` | The density an uncontrolled table starts at. A density in the URL comes first. See [density](./toolbar-and-view-controls.md#density).                                                                                               |
| `onDensityChange`     | `(next: "comfortable" \| "compact") => void`                    | —               | Called when the user picks a density.                                                                                                                                                                                               |
| `renderCard`          | `(row, card) => ReactNode`                                      | —               | Replace a mobile card's body; the shell keeps selection, actions and expansion. See [mobile](./mobile.md).                                                                                                                          |
| `mobileBreakpoint`    | `number`                                                        | `768`           | Width (px) at or below which the card layout takes over and `paginationMode="auto"` scrolls. See [mobile](./mobile.md).                                                                                                             |
| `forceMobile`         | `boolean`                                                       | viewport        | Force the mobile layout instead of resolving from the viewport.                                                                                                                                                                     |
| `toolbar`             | `ReactNode`                                                     | —               | Inline toolbar slot for custom controls (view toggles, etc.).                                                                                                                                                                       |
| `toolbarSlots`        | `ToolbarSlots`                                                  | —               | Toolbar end regions: `start` (ahead of everything) and `end` (after everything). `toolbar` stays the middle region.                                                                                                                 |
| `skeletonRows`        | `number`                                                        | page size       | Number of skeleton rows while loading.                                                                                                                                                                                              |
| `stickyHeader`        | `boolean`                                                       | `false`         | Keep the desktop table header sticky while scrolling.                                                                                                                                                                               |
| `stickyToolbar`       | `boolean`                                                       | `stickyHeader`  | Keep search and page-size pinned with the header on page-scroll tables. Pass `false` to let the toolbar scroll away.                                                                                                                |
| `stickyTop`           | `number`                                                        | `0`             | Inset in px for the sticky header (and the sticky toolbar) so they clear an app bar.                                                                                                                                                |
| `scrollToTopOnChange` | `boolean`                                                       | `true`          | Scroll back to the table when search/filter/page changes.                                                                                                                                                                           |
| `scrollTopGap`        | `number`                                                        | `8`             | Extra gap below sticky chrome when scrolling back.                                                                                                                                                                                  |
| `isCellFlashing`      | `(rowId: string, columnKey: string) => boolean`                 | —               | Mark cells a patch just changed (`data-flash` on the cell and on the matching card value). Pair with `useChangedCellFlash` from `@adapttable/react/stream`. Omit and nothing is marked. See [realtime](./realtime.md).              |
| `summaryRow`          | `(rows: readonly TRow[]) => Partial<Record<string, ReactNode>>` | —               | Map the current page's rows to per-column footer summary cells.                                                                                                                                                                     |
| `tableFooter`         | `ReactNode`                                                     | —               | Free slot under the table, above the pager. Not the column-aligned summary row.                                                                                                                                                     |

### Feature options

#### `editing(onCellEdit, options?)`

Options of the `editing` feature from `@adapttable/<kit>/editing`.

| Option               | Type                                                     | Default         | Description                                                                                                                                         |
| -------------------- | -------------------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onEditStart`        | `EditEventHandler<TRow>`                                 | —               | Observe an editor opening (cell, row or batch). Cannot change the outcome.                                                                          |
| `onEditCancel`       | `EditEventHandler<TRow>`                                 | —               | Observe a cancel, or an editor closed because its row left the table. Not fired when a successful commit merely closes the editor.                  |
| `onEditCommit`       | `EditEventHandler<TRow>`                                 | —               | Observe a value reaching the host, after parse and validation.                                                                                      |
| `onValidationFail`   | `EditEventHandler<TRow>`                                 | —               | Observe a validator refusing a value; the editor stays open.                                                                                        |
| `onEditError`        | `EditEventHandler<TRow>`                                 | —               | Observe a save promise rejecting.                                                                                                                   |
| `onEditConflict`     | `EditConflictHandler<TRow>`                              | —               | A row changed under an open editor. Return `"keep"` or `"take"`; omit and `editConflictPolicy` decides.                                             |
| `editConflictPolicy` | `"keep" \| "take" \| "ask"`                              | `"ask"`         | What to do when the host does not choose. `"ask"` surfaces Keep mine / Take theirs.                                                                 |
| `editActivation`     | `"doubleClick" \| "click"`                               | `"doubleClick"` | The pointer gesture that opens a cell's editor (an `EditActivation`). `"click"` opens it on the first click; Enter and F2 open it either way.       |
| `rowVersion`         | `(row: TRow) => string \| number`                        | —               | Host version of a row. Any change under an open editor is a conflict, not only the edited column.                                                   |
| `validateRow`        | `RowValidator<TRow>`                                     | —               | Gate a commit on a row-level rule. Receives the row the edit would produce; return a message, a column key → message map, or nothing. May be async. |
| `applyEdit`          | `(row: TRow, columnKey: string, value: unknown) => TRow` | shallow spread  | How an edit is applied to a row for `validateRow` to judge; pass it when a column reads a nested path.                                              |
| `onEditRollback`     | `(previous: TRow, columnKey: string) => void`            | —               | Put a row back after a rejected save. Without it the cell is marked failed and the value stays.                                                     |
| `formatEditError`    | `(error: unknown) => string`                             | —               | Turn a rejected save into the sentence its cell shows.                                                                                              |
| `onDirtyChange`      | `(dirty: DirtyEdits) => void`                            | —               | Told the unsaved-edit count and the functions that settle edits, on mount and on change.                                                            |
| `dirtyIndicators`    | `boolean`                                                | `false`         | Mark unsaved cells and rows.                                                                                                                        |
| `editHistory`        | `boolean \| EditHistoryOptions`                          | `false`         | Keep edits for undo and redo.                                                                                                                       |
| `rowEditIcons`       | `RowEditIcons`                                           | the kit's icons | Icons for a row's edit, save and cancel controls.                                                                                                   |

#### `cellNavigation(options?)`

Options of the `cellNavigation` feature from `@adapttable/<kit>/cell-navigation`.

| Option          | Type                                 | Default | Description                                                                                                                                             |
| --------------- | ------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onPaste`       | `(edits: CellEdit<TRow>[]) => void`  | —       | Ctrl/Cmd+V with the clipboard parsed into cell edits. Requires `cellNavigation()`. Omit it and each edit goes through the composed `editing()` handler. |
| `onFill`        | `(edits: CellEdit<TRow>[]) => void`  | —       | Fill handle drag or Ctrl/Cmd+D. Requires `cellNavigation()`. Same contract as `onPaste`.                                                                |
| `onCut`         | `(range: CellRange) => void`         | —       | Ctrl/Cmd+X, after the clipboard accepted the copy. Requires `cellNavigation()`. The table clears nothing itself.                                        |
| `onRangeChange` | `(range: CellRange \| null) => void` | —       | Told the selected rectangle on mount and on change; `null` for a single cell.                                                                           |

#### `grouping(groupBy, extras?)`

Options of the `grouping` feature from `@adapttable/<kit>/grouping` (`GroupingExtras<TRow>`); `groupingPanel(groupBy?, extras?)` takes the same.

| Option                      | Type                                                            | Default      | Description                                                                                                                                        |
| --------------------------- | --------------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onGroupByChange`           | `(groupBy: readonly string[]) => void`                          | —            | Notified after a grouping change, with the keys as a list. The chrome always applies the change itself; take full control via `source.setGroupBy`. |
| `groupAggregates`           | `(rows: readonly TRow[]) => Partial<Record<string, ReactNode>>` | —            | Per-group aggregate cells — **same signature as `summaryRow`**. Called with each group's leaf rows.                                                |
| `defaultCollapsedGroupIds`  | `readonly string[]`                                             | —            | Group keys that start closed, while the table holds the state.                                                                                     |
| `collapsedGroupIds`         | `readonly string[]`                                             | —            | Controlled collapsed group keys (ephemeral — not URL-synced).                                                                                      |
| `onCollapsedGroupIdsChange` | `(ids: string[]) => void`                                       | —            | Told the closed groups on every change; pair it with `collapsedGroupIds` to hold them.                                                             |
| `groupSort`                 | `GroupSort<TRow>`                                               | source order | Order groups within their parent: `"label"`, `"label-desc"`, `"count"`, `"count-desc"`, or a comparator.                                           |
| `groupFilter`               | `(group: GroupNode<TRow>) => boolean`                           | —            | Keep only the groups this answers true for, at every level. Row filters run first.                                                                 |
| `groupFooters`              | `boolean`                                                       | —            | Close every group with a footer row carrying its aggregates. Needs `groupAggregates`.                                                              |
| `groupPageSize`             | `number`                                                        | —            | Show at most this many top-level groups at a time, with a row offering the rest.                                                                   |
| `groupRowPageSize`          | `number`                                                        | —            | Show at most this many rows inside each group, with a "load more in this group" row.                                                               |
| `onGroupLoadMore`           | `(groupKey: string) => void`                                    | —            | Called when a reader asks for more rows inside a group. The table reveals what it already holds either way.                                        |

#### `tree(options)`

Options of the `tree` feature from `@adapttable/<kit>/tree`. Their type in React
and Vue is `TreeFeatureOptions`, on the binding's `/features` entry.

| Option                | Type                                          | Default      | Description                                                                                                                           |
| --------------------- | --------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `getChildren`         | `(row: TRow) => readonly TRow[] \| undefined` | —            | A row's children, in nested data.                                                                                                     |
| `getParentId`         | `(row: TRow) => string \| null \| undefined`  | —            | The id of a row's parent, in a flat list.                                                                                             |
| `hasChildren`         | `(row: TRow) => boolean`                      | —            | Whether a row has children not fetched yet (server trees).                                                                            |
| `defaultExpandedIds`  | `readonly string[]`                           | —            | Nodes that start open, while the table holds the state.                                                                               |
| `expandedIds`         | `readonly string[]`                           | —            | Controlled tree expansion: the ids currently open.                                                                                    |
| `onExpandedIdsChange` | `(ids: string[]) => void`                     | —            | Fired after the table opens or closes a node.                                                                                         |
| `treeColumn`          | `string`                                      | first column | Key of the column that carries the chevron.                                                                                           |
| `selectDescendants`   | `boolean`                                     | `false`      | Ticking a row ticks its whole branch; a parent shows as partly selected. See [selecting branches](./tree-data.md#selecting-branches). |
| `onLoadChildren`      | `(row: TRow) => void \| Promise<void>`        | —            | Load a branch when it first opens.                                                                                                    |

### Virtualization

Options of `virtualize({ … })` from `@adapttable/<kit>/virtualize`.

| Option                | Type      | Default | Description                                                    |
| --------------------- | --------- | ------- | -------------------------------------------------------------- |
| `virtualizeColumns`   | `boolean` | `false` | Window the columns too.                                        |
| `estimateRowSize`     | `number`  | `56`    | Desktop row-size estimate in px.                               |
| `estimateCardSize`    | `number`  | `132`   | Mobile card-size estimate in px.                               |
| `virtualOverscan`     | `number`  | `8`     | Extra rows/cards rendered before and after the virtual window. |
| `virtualScrollMargin` | `number`  | —       | Override for the measured window-mode list offset.             |

### URL & persistence

`urlState({ key, adapter })` from `@adapttable/<kit>/url-state` keeps the view in the
address bar; see [URL state](./url-state.md). The `data` tier lives on
the adapter components, not the core prop surface — see
[Adapter extras](#adapter-extras) and [URL-synced state](./url-state.md). A
server table passes a `useServerData` source; its callback, like
`onViewChange`, is a `TableQueryHandler`: the consolidated query plus the
`AbortSignal` for the request it starts.

### Callbacks

| Prop           | Type                              | Default | Description                                                                                        |
| -------------- | --------------------------------- | ------- | -------------------------------------------------------------------------------------------------- |
| `onRowClick`   | `(row: TRow) => void`             | —       | Row activation on click/Enter; interactive children (actions, checkboxes, links) never trigger it. |
| `onRowsChange` | `(rows: readonly TRow[]) => void` | —       | Called whenever the materialized source rows change.                                               |
| `prefetch`     | `(row: TRow) => void`             | —       | Hover-prefetch callback fired on desktop row mouse-enter.                                          |

## Feature composition

`features={[rowReorder(fn, options)]}` from `@adapttable/<kit>/row-reorder`
(or `@adapttable/react/features` when the factory draws no kit UI). The
import is the switch, and it is the only way in — see
[feature composition](./features.md) and, for a v2 table,
[upgrading from v2](./migrate-from-v2.md).

Types: `TableFeature` · `TableFeatureHost` · `FeaturePatch` ·
`FeatureApplyInput`. The merge is `applyTableFeatures`. Live registration is
`setup(host)` on the same `TableFeature`: `registerFilterType`,
`extendFilterType`, `registerEditor`, `registerAggregator`, `registerWriter`,
`registerColumnMenuAction`, `registerPanel`, `registerCommand`,
`registerContextMenuItems`; resources go in `mount(context)`
(`FeatureMountContext`, `StaticFeatureMountContext`), kept by id and
`dependencies`. `PublishTableRuntime` publishes a chrome's reader and
commits it in a layout effect. The merge `applyTableFeatures` is imported
from `@adapttable/react/features`. Adapters run the hook `useTableFeatures`
from `@adapttable/react/adapter`. The host belongs to that table: `featureHostOf` /
`rememberFeatureHost` thread it into chrome, `FeatureHostProvider` /
`useFeatureHost` hand it to hooks in the tree, and `bindFeatureHostFn`
scopes a mapper (summary, group aggregates) to the table that invoked it.
`RowOf<P>` derives the row type from a wrapper's `rowKey` prop so adapter
feature hosts retain the consumer's row contract.

A feature whose behaviour is a hook carries a `provider` instead —
`FeatureProviderContribution`, whose component receives
`FeatureProviderProps` and wraps the table. `FeatureProviders` nests them in
feature-id order. It publishes through `FeatureStateScope` under a
`FeatureStateKey` from `featureStateKey`, and anything below reads it with
`useFeatureState`. A provider sits above the chrome, so it reads the live rows
and labels through `useTableRuntime` (`TableRuntime`, `TableRuntimeView`) rather than being handed
them (`featureIds()`, optional `query` for page/search/sort, and `subscribe(listener)`, which
reports each commit of the table to a feature that is not drawn with it); chrome offers them with `usePublishTableRuntime(reader)` (`TableRuntimeReader`: `rows()`, `labels()` and `view()`, called from handlers, so the view is built only when read). The feature that brings the provider brings the runtime as well: `TABLE_RUNTIME_RENDER` in its `renders`. `groupingPanel()`, `rowReorder()`, `useTableLink()` and `tableAgent()` do; a table whose features read none builds none, and `useTableRuntime` says so in development. A feature also fills
named positions: `renders` is a list of `FeatureRender` entries, each pairing a
`FeatureSlotKey` from `featureSlotKey` with what to draw — built with
`slotRender`, which keeps the props typed — chrome asks through `FeatureSlot`.
A position whose props carry types each table supplies (its rows, a
binding's state) is a `RowSlotKey` from `rowSlotKey`: its fill is one
function generic over those types, and each table asks with its own props.
Every other key is a `PlainSlotKey`. The positions themselves are named
constants: `STATUS_BAR` (the footer
strip, filled by `statusBar` or `selectionStats` from
`@adapttable/<kit>/status-bar` — a single slot, so the pair share one element
and it draws once), `FIND_BAR` (`findInTable` from
`@adapttable/<kit>/find-in-table`), `BATCH_EDIT_BAR` (`batchEditing` from
`@adapttable/<kit>/batch-editing`), `COMMAND_PALETTE` (`commandPalette` from
`@adapttable/<kit>/command-palette`), `CONTEXT_MENU` (`contextMenu` from
`@adapttable/<kit>/context-menu`), `SIDE_PANEL` (`sidePanel` from
`@adapttable/<kit>/side-panel`), `COLUMN_MENU` (`columnMenu` from
`@adapttable/<kit>/column-menu`), `BULK_BAR` (`bulkActions` from
`@adapttable/<kit>/bulk-actions`), and `ACTIVE_FILTER_CHIPS` plus
`FILTERS_FORM` (`filters` from `@adapttable/<kit>/filters` — one feature
fills both the chip strip and the panel body). And
`useFeatureSlotFilled` says whether anyone answered. All from
`@adapttable/react/adapter`; see [feature composition](./features.md).

Column-name controls stay kit-owned through `ColumnMenuSlotProps.onRenameColumn`
and the optional `COLUMN_HEADER_RENAME` render slot
(`ColumnHeaderRenameSlotProps`).
`useColumnRenameEditor` (`UseColumnRenameEditorOptions` in,
`ColumnRenameEditorState` out) centralizes trim/validation, Escape cancellation,
focus restoration and the commit announcement without drawing an input in core.
`SharedTableRenderProps.onRenameColumn` carries the same commit channel to
semantic-table header controls; Ant Design intentionally uses the menu path.

A kit whose own table places pinned columns (Ant Design's fixed columns) builds
its layout features over `NATIVE_PINS_LAYOUT_RENDER`, a `ColumnLayoutRender`
that loads no pin geometry: `columnLayoutOver`, `columnMenuOver`,
`resizableColumnsOver`, `fitColumnsOver`, `collapsibleColumnGroupsOver`,
`contextMenuOver` and `savedViewsOver` take it first, then the feature's own
options, and `createAdapterContextMenuOver(layout, ContextMenu)` binds a kit's
menu the same way.

Adapter authors bind those slots without copying feature lifecycle through
`createAdapterEditingFeatures`, `createAdapterFiltersFeature`,
`createAdapterGroupingFeature`, `createAdapterRowDetailFeatures`,
`createAdapterRowReorderFeature`, `createAdapterContextMenuFeature`,
`createAdapterCommandPaletteFeature`,
`createAdapterExportCsvFeature` (an `AdapterExportCsvFeature`),
`createAdapterTreeFeature` (`AdapterTreeComponents` in, `AdapterTreeFeature`
out) and `createAdapterAgentApprovalFeature`. Each accepts kit-owned
`AdapterFeatureComponent`s and returns ordinary feature factories, whose
row-aware ones are `RowTypedFactory`s: `RowTypedEditingFeatures` and
`RowTypedRowDetailFeatures` name the two that return several. Editing
also comes one feature at a time — `createAdapterEditing(EditableCell)`,
`createAdapterRowEditing(EditableCell, RowEditActions)`,
`createAdapterBatchEditing(EditableCell, BatchEditBar)`,
`createAdapterEditHistory(UndoRedoButtons?)` and
`createAdapterUndoRedoButtons(UndoRedoButtons?)` — so a kit that builds each
export with its own call lets a table keep only the editing features it names. Their
contracts are `AdapterEditingComponents` — whose `EditableCell` is handed
`EditableCellRenderProps`, the slot's props with the display already worked
out from the row, the column's `Cell` or its accessor, so no kit repeats that
rule — `AdapterEditingFeatures`,
`AdapterFiltersComponents`, `AdapterFiltersFeature`,
`AdapterGroupingComponents`, `AdapterGroupingFeature`,
`AdapterRowDetailComponents`, `AdapterRowDetailFeatures`,
`AdapterRowReorderComponents`, `AdapterRowReorderFeature`,
`AdapterContextMenuFeature` and `AdapterCommandPaletteFeature`, with
`AdapterCommandPaletteTriggerProps` for the palette's optional toolbar trigger
(`createAdapterCommandPaletteFeature(CommandPalette, Trigger)`, drawn for
`commandPalette({ button: true })`); normalized
`AdapterContextMenuProps` / `AdapterCommandPaletteProps` types keep the seam
typed. `createAdapterStandardFeatures` takes
`AdapterStandardFeatureFactories` and returns a `StandardFeaturesFactory`
using `StandardFeatureOptions`; individual feature imports remain independent.
`createAdapterEditingFamily` (`AdapterEditingFamilyFactories`,
`EditingFamilyFactory`), `createAdapterFilteringFamily`
(`AdapterFilteringFamilyFactories`, `FilteringFamilyFactory`) and
`createAdapterColumnLayoutFamily` (`AdapterColumnLayoutFamilyFactories`) build
a kit's families from its own members. `flattenFeatures` and
`FeatureListEntry` read a `features` list whose entries may be families.
`ContextMenuLiveGate` and `OptionalSidePanel` are the two invariant root-layout
helpers. None imports a kit or belongs on the app-facing core entry.

Chrome asks for the rest of a kit's parts the same way, one slot per part.
Around a cell: `EDITABLE_CELL` (`EditableCellSlotProps`, the editor and the
dirty mark), `FILL_HANDLE` (`FillHandleCellSlotProps`), `EXPAND_TOGGLE`
(`ExpandToggleSlotProps`), `TREE_CELL` and `TREE_TOGGLE`, `COLUMN_SELECT`,
`COLUMN_GROUP_TOGGLE` and `FILTER_HEADER`. Around a row: `ROW_EDIT_ACTIONS`,
`ROW_REORDER_HANDLE`, `ROW_REORDER_BUTTONS` and `ROW_REORDER_ANNOUNCER`,
`GROUP_HEADER_ROW` (`GroupHeaderRowSlotProps`) and its mobile card
`GROUP_HEADER_CARD` (`GroupHeaderCardSlotProps`). Around the table:
`TOOLBAR_EXTRAS` (`ToolbarEntrySlotProps`: the labels and class map), where
the composed features add their controls — undo/redo, export, print, density,
fullscreen — each reading the state its feature publishes with
`useFeatureState`: `EDIT_HISTORY_STATE`, `EXPORT_STATE`, `FULLSCREEN_STATE`
and the table's finished props, `TABLE_PROPS_STATE`. The filters feature
publishes its chips and badge count as `FILTER_CHIPS_STATE`
(`FilterChipsState`), which the toolbar badge, the chips bar and the command
palette read; the editing feature publishes its bundle as `EDITING_STATE`,
row detail its renderer and expansion as `ROW_DETAIL_STATE`
(`RowDetailState`), row actions the trailing column as `ROW_ACTIONS_STATE`
(`RowActionsState`), row pinning its pins as `ROW_PINNING_STATE`, grouping
its grouped rows as `GROUPING_STATE` (`GroupingState`), the grouping panel
its strip state as `GROUPING_PANEL_VIEW_STATE`, and the tree its
hierarchy as `TREE_STATE` (`TreeState`), and the live column layout its
sizing actions as `COLUMN_SIZING_STATE` (`ColumnSizingState`); `SAVED_VIEWS` (`SavedViewsSlotProps`),
`GRID_FOCUS_ANNOUNCER`, the filter surfaces `FILTER_POPOVER` / `FILTER_DRAWER`
(`FilterOverlaySlotProps`) with `FiltersFormSlotProps`, `FILTERS_CONTROL` (the toolbar's Filters button) and
`ActiveFilterChipsSlotProps`, and `CHROME_BODY` (`ChromeBodySlotProps`), which
`virtualize` fills with the windowed body a plain table never downloads —
`ChromeBodyGate` is what asks for it, falling back to the plain body. A kit
that assembles its own table body — antd renders through its own `<Table>` —
asks `KEYED_WINDOW` (`KeyedWindowSlotProps`) for a window over a keyed list
instead, so the virtualizer stays behind the same import there too. The window
it gets back is a `KeyedWindow`, whose `scrollToIndex` brings one entry into
view. `KEYED_WINDOW_RENDER` is that window as a ready fill, for a kit whose own
`virtualize` keeps its body (antd's fills `CHROME_BODY` with the plain body and
pages from its native virtual table). `@adapttable/react/adapter` and
`@adapttable/react/window` export `KEYED_WINDOW_RENDER` and
`useKeyedVirtualization` as the same values. A plain table that does not
import them does not download the window. `FEATURE_NOTICES_RENDER`, from
`@adapttable/react/adapter`, raises the notices of features that cannot run; a
kit whose own `virtualize`, `rowPinning`, `grouping`, `exportCsv` or editing
feature starts from core's factory adds it to that feature's `renders`. Find reaches a match outside the window through `RowScrollContext`: the
`virtualize` body provides it, and a kit that renders its own body provides it
above its find stage with a scroll for its own window.
A kit dresses a core feature with its own parts through `extendFeature`.
The heavy pieces of body assembly a feature can replace — cell spanning, extra
rows, the resize handle — are typed as `AssemblyFns`, and `virtualize` takes
`VirtualizeOptions`.

A feature whose behaviour is a hook rather than a component fills a **stage**
instead: the hook mounts inside the table and hands its state on, so a table
that never imported the feature never carries it. Chrome stages
(`ChromeStageKey`, `ChromeExtraSlotProps`) grow the chrome before the body is
laid out and run through `ChromeExtrasGate`, each after the stages whose values
it reads — `EDIT_HISTORY_STAGE`, `COLUMN_LAYOUT_LIVE`, `FILTER_CHIPS_LIVE`,
`GROUPING_LIVE`, `TREE_LIVE`, `SELECTION_LIVE`, `ROW_ACTIONS_LIVE`,
`PINNING_LIVE`, `EXPANSION_LIVE`, `EDITING_LIVE`, `VIEWS_LIVE` and `TABLE_LINK_STAGE` (a
table link republishing the live table after every render); a chrome stage may hand
on new props, which is how edit history wraps the commit channels. Live
stages (`liveStageKey`) run through `ShellLiveGate` once the body is built:
find, find's marks, the keyboard grid, export, fullscreen and the selection
figures, each building its hook's input from the finished shell
(`FindLiveSlotProps`, `CellNavLiveSlotProps`, `ExportLiveSlotProps`,
`FullscreenLiveSlotProps`, `SelectionStatsLiveSlotProps`). The command palette
and the context menu are slots a kit fills with its own components:
`COMMAND_PALETTE_LIVE` and `CONTEXT_MENU_LIVE` (`ContextMenuLiveSlotProps`). A
row-typed slot names its fill's type, which a fill names when it fills the
slot: `ChromeExtraDraw` and `ChromeBodyDraw`.

Factories: `feature` (ad-hoc) · `rowReorder` · `rowPinning` · `cellSpan` (`CellSpanOptions`) ·
`extraRows` · `rowAppearance` · `rowDetail` · `nestedTable` · `editing` ·
`rowEditing` · `batchEditing` · `editHistory` · `dirtyIndicators` ·
`grouping` · `tree` · `virtualize` · `columnMenu` · `resizableColumns` ·
`columnGroups` · `collapsibleColumnGroups` · `exportCsv` · `cellNavigation` ·
`findInTable` · `fullscreen` · `commandPalette` · `contextMenu` · `sidePanel` · `selection` · `bulkActions` ·
`filters` · `filterTypes` · `headerFilters` · `savedViews` · `selectionStats` ·
`densityChooser` · `print` · `statusBar` · `undoRedoButtons` · `multiSort` ·
`fitColumns` · `columnSelectionCheckbox` · `rowActions` · `pinnedSummaryRows` ·
`groupingPanel`.

Kit `/pivot` re-exports `PivotPanel` plus the `@adapttable/react/pivot` engine.
Unstyled and shadcn also export `DataTableClassNames` there, the type of the
panel's `classNames`.

## ColumnDef

| Prop                 | Type                                                                                 | Default       | Description                                                                                                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `key`                | `string`                                                                             | —             | Unique id (required); also the sort key a backend receives and — absent `accessor`/`Cell` — the row's dot-path for the cell value.                                                                                                                                       |
| `header`             | `ReactNode`                                                                          | humanized key | Header content; omit it and the header derives from `key` (`"hiredAt"` → "Hired At").                                                                                                                                                                                    |
| `renderHeader`       | `(ctx: ColumnHeaderContext<TRow>) => ReactNode`                                      | —             | Replace the header caption. The cell still owns sort, resize and the menu; `ctx.controller` exposes them.                                                                                                                                                                |
| `renderFooter`       | `(ctx: ColumnFooterContext<TRow>) => ReactNode`                                      | —             | Replace one summary-row cell. `value` is the `summaryRow` result for this key.                                                                                                                                                                                           |
| `headerTooltip`      | `string`                                                                             | —             | Native tooltip on the header caption.                                                                                                                                                                                                                                    |
| `renameable`         | `boolean`                                                                            | `false`       | Offer the kit-native Rename column action when the table composes `columnMenu({ onRename })`.                                                                                                                                                                            |
| `headerActions`      | `ReactNode`                                                                          | —             | Host controls after the caption, before the resize handle.                                                                                                                                                                                                               |
| `group`              | `string \| readonly string[]`                                                        | —             | Presentational header group shortcut. A string is one level; a path stacks rows. Contiguous same-path columns merge; a reorder splits the group. Prefer a `ColumnGroupDef` with `children` when the group has collapse options. See [column groups](./column-groups.md). |
| `groupShow`          | `ColumnGroupShow` (`"open" \| "closed" \| "always"`)                                 | `"open"`      | When this leaf sits under a collapsible group: expanded only, collapsed only, or both.                                                                                                                                                                                   |
| `i18n`               | `Record<string, string>`                                                             | —             | Per-locale data paths for the column's value (`{ key: "nameEn", i18n: { ar: "nameAr" } }`); cell, client-side sort and filter follow the resolved path.                                                                                                                  |
| `filter`             | `ColumnFilter<TRow>`                                                                 | —             | Declarative filter for this column: a bare type (`"dateRange"`) or a definition without `key`/`label`.                                                                                                                                                                   |
| `Cell`               | `ComponentType<CellProps<TRow>>`                                                     | —             | Component rendered per row (receives `{ row, rowIndex }`); define at module level so its identity is stable.                                                                                                                                                             |
| `accessor`           | `(row: TRow) => ReactNode`                                                           | —             | Lightweight alternative to `Cell`; returns cell content.                                                                                                                                                                                                                 |
| `sortValue`          | `(row: TRow) => SortableValue`                                                       | —             | Primitive extractor used by the client-side sort comparator; unused for server-sorted data.                                                                                                                                                                              |
| `exportValue`        | `(row: TRow) => unknown`                                                             | —             | Value written to a CSV export when the file should carry something other than the formatted cell (a number rather than `"$1,240.00"`).                                                                                                                                   |
| `formatValue`        | `(row: TRow) => string`                                                              | derived       | The cell as plain text, for contexts that cannot render JSX — screen-reader announcements, `aria-label`, tooltips, the clipboard.                                                                                                                                        |
| `parseValue`         | `(draft: string, row: TRow) => unknown`                                              | —             | Turns an edited draft into the value committed by `editing()`. See [cell editing](./cell-editing.md).                                                                                                                                                                    |
| `sortable`           | `boolean`                                                                            | `false`       | Enable sorting for this column.                                                                                                                                                                                                                                          |
| `colSpan`            | `number \| ((row: TRow) => number)`                                                  | `1`           | Columns this cell covers. Covered neighbours are omitted. See [row and column spanning](./row-spanning.md).                                                                                                                                                              |
| `rowSpan`            | `number \| ((row: TRow) => number)`                                                  | `1`           | Rows this cell covers. Stays inside one tbody.                                                                                                                                                                                                                           |
| `width`              | `number \| string`                                                                   | —             | Column width passed through to the rendered header/cell.                                                                                                                                                                                                                 |
| `minWidth`           | `number`                                                                             | —             | Floor for this column's width, in pixels.                                                                                                                                                                                                                                |
| `maxWidth`           | `number`                                                                             | —             | Ceiling for this column's width, in pixels.                                                                                                                                                                                                                              |
| `flex`               | `number`                                                                             | —             | This column's share of leftover width when the table fits its container (`fitColumns()`).                                                                                                                                                                                |
| `responsivePriority` | `number`                                                                             | —             | How readily this column is given up when the table is too narrow. Priority 1 is kept longest; omitting it means never dropped. See [mobile](./mobile.md).                                                                                                                |
| `align`              | `"start" \| "center" \| "end"`                                                       | `"start"`     | Text alignment within the cell.                                                                                                                                                                                                                                          |
| `mobileLabel`        | `string`                                                                             | `header`      | Label used on mobile card layouts; falls back to a string `header`.                                                                                                                                                                                                      |
| `hideOnMobile`       | `boolean`                                                                            | `false`       | Hide this column entirely on mobile layouts.                                                                                                                                                                                                                             |
| `hideOnDesktop`      | `boolean`                                                                            | `false`       | Hide this column entirely on desktop layouts.                                                                                                                                                                                                                            |
| `lockPosition`       | `boolean`                                                                            | `false`       | Gray out the column menu's reorder grip.                                                                                                                                                                                                                                 |
| `lockVisibility`     | `boolean`                                                                            | `false`       | Gray out the column menu's show/hide control.                                                                                                                                                                                                                            |
| `lockWidth`          | `boolean`                                                                            | `false`       | Gray out resize and per-column auto-size.                                                                                                                                                                                                                                |
| `lockPin`            | `boolean`                                                                            | `false`       | Gray out the column menu's pin control.                                                                                                                                                                                                                                  |
| `editable`           | `boolean \| ((row: TRow) => boolean)`                                                | —             | Opt-in cell editing for this column (requires the `editing()` feature; omit either and nothing changes).                                                                                                                                                                 |
| `editor`             | `CellEditor`                                                                         | `"text"`      | Widget for the active cell when `editable` is set: `"text"`, `"number"`, `"boolean"`, `"date"`, `"datetime"`, `"time"`, `{ type: "select" }`, `{ type: "multi-select" }` or `{ type: "custom" }`.                                                                        |
| `editValue`          | `(row: TRow) => string`                                                              | —             | Draft seed when display formatting differs from the value you want to edit.                                                                                                                                                                                              |
| `validate`           | `(value: unknown, row: TRow) => string \| undefined \| Promise<string \| undefined>` | —             | Gate a commit on this column's own rule.                                                                                                                                                                                                                                 |
| `groupable`          | `boolean`                                                                            | `true`        | Whether a reader may group by this column; `false` keeps it out of the grouping panel.                                                                                                                                                                                   |
| `groupValue`         | `(row: TRow) => unknown`                                                             | sort value    | What this column buckets a row by when the table groups on it, and the caption the group carries.                                                                                                                                                                        |
| `aggregatable`       | `Aggregatable`                                                                       | `false`       | Whether and how a reader may aggregate this column: `true` offers operations suited to its value type; an object lists `operations` and a `default`.                                                                                                                     |
| `formatAggregate`    | `(value: DisplayValue \| undefined, context: AggregateFormatContext) => ReactNode`   | —             | How an aggregate of this column reads. Presentation only.                                                                                                                                                                                                                |
| `ai`                 | `ColumnAiOptions`                                                                    | —             | What an agent is told about this column. Ignored on a table with no agent. See [the pieces in core and react](#the-pieces-in-core-and-react).                                                                                                                            |
| `meta`               | `Record<string, unknown>`                                                            | —             | Arbitrary metadata adapters (or your own code) may read back.                                                                                                                                                                                                            |

Core's column, filter, editing, reorder and runtime contracts type their row
functions as `RowCallback<[row: TRow, …], Result>`: an ordinary function whose
parameters are compared the way TypeScript compares methods, so a column typed
over your row type is accepted where a slot reads rows as `unknown`. The row
type itself comes from the rows a table is given (`data`, `rows`), never from a
callback's annotation.

## ColumnGroupDef

A parent header with `children`. Collapse options live here, not on the table.

| Prop              | Type                                       | Default    | Description                                                                                             |
| ----------------- | ------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------- |
| `header`          | `string`                                   | —          | Caption on the spanning header cell, and the group's id.                                                |
| `children`        | `ColumnInput<TRow>[]`                      | —          | Nested groups or leaf columns.                                                                          |
| `collapsedKey`    | `string`                                   | —          | Leaf `key` to keep when this group is collapsed. Omit with `collapsedRender` omitted for an arrow stub. |
| `collapsedRender` | `(row: TRow) => DisplayValue \| undefined` | —          | Cell shown for every row while collapsed. Takes precedence over `collapsedKey`.                         |
| `marryChildren`   | `boolean`                                  | `true`     | Keep these children adjacent through reorder. The flat `group` shortcut still splits on drag.           |
| `align`           | `"start" \| "center" \| "end"`             | `"center"` | Alignment of the spanning header.                                                                       |
| `headerTooltip`   | `string`                                   | —          | Optional native tooltip. The collapse chevron does not show one.                                        |

`ColumnInput<TRow>` is `ColumnDef<TRow> \| ColumnGroupDef<TRow>`. See
[column groups](./column-groups.md).

## FilterDef

| Prop          | Type                       | Default         | Description                                                                                                                                                            |
| ------------- | -------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `key`         | `string`                   | —               | State key in the filter bag and the `f_<key>` URL param (required); doubles as the row's dot-path for the client-side predicate.                                       |
| `column`      | `string`                   | `key`           | Column whose header filter shows this widget, when the bag key and the column key differ.                                                                              |
| `type`        | `string`                   | —               | Built-in `FilterType` or a custom type registered by `filterTypes()`.                                                                                                  |
| `label`       | `string`                   | humanized `key` | Widget + chip label.                                                                                                                                                   |
| `options`     | `FilterOptionsSource`      | —               | Choices for `select`/`multiSelect`/`checklist` labels: a static `FilterOption[]`, `"auto"`, or an async loader.                                                        |
| `getValue`    | `(row: TRow) => unknown`   | `key` as path   | Row-value extractor for the client-side predicate.                                                                                                                     |
| `placeholder` | `string`                   | —               | Placeholder for text-like inputs.                                                                                                                                      |
| `ai`          | `false \| FilterAiOptions` | visible         | What the assistant may see: `false` hides this filter; `{ options: false }` omits the value list; `{ options: n }` sends values only for static lists of `n` or fewer. |
| `external`    | `boolean`                  | `false`         | Draw this filter yourself. It leaves the built-in filter UI; its state, URL key, chip and assistant entry stay. `drawnFilterDefs` is what that UI still draws.         |

A host draws that filter through a table link. `createTableLink` returns a
`TableLink`; the binding claims the one table with `TableLinkHandle`.
`filterControlOf` reads one declared filter as a `FilterControl`, and a date
or number range as a `FilterRangeControl`; `sortControlOf` reads the sort as a
`SortControl` and `searchControlOf` the search as a `SearchControl`. React and
Vue call `useTableLink`, `useFilter`, `useSort` and `useSearch`
(`UseSearchOptions`). Angular calls `injectTableLink`, `injectFilter`,
`injectSort` and `injectSearch` (`InjectSearchOptions`). Compose the link's
`feature` into the table.

View modes come from the `views` feature (`VIEWS_FEATURE`): the built-in
`BUILT_IN_VIEW_MODES` (`BuiltInViewMode`, with `DEFAULT_VIEW_MODE`) and the
host's own `ViewModeDef` layouts in `ViewsOptions`. `resolveViewModes`
checks the declared modes into `ResolvedViewMode` entries,
`defaultViewMode` names the mode shown when the URL names none, and
`activeViewMode` picks the mode to draw for a key. A `views` table publishes
a `ViewsContribution` on its runtime view; `viewsControlOf` reads it as a
`ViewsControl`. A custom layout's keyboard moves come from
`moveItemFocus` over an `ItemNavigationLayout`, with `measureItemsPerLine`
reading the layout, and `lineCount`, `lineOfIndex` and `lineItems` split the
rows into lines for windowing (`DEFAULT_LINE_SIZE` is a line's first
estimate). The bindings keep the mode and the active
row as a `ViewsFeatureState` under `VIEWS_STATE` (`showsCards` tells the
shell to draw the cards), publish them on the chrome through the
`VIEWS_LIVE` stage, and draw a host mode through the `VIEW_BODY` slot
(`ViewBodySlotProps`, `ViewBodyDraw`). `itemsPerLineByWidth` reads items per
line from a line's width when the layout is drawn line by line.
`CoreCustomLayoutView` is what a host layout draws from in every binding,
`CoreCustomLayoutItemProps` what each item carries and
`CoreCustomLayoutVirtual` its window of `CustomLayoutLine` entries.
`measuredItemsPerLine` counts the items on a drawn line (found by
`VIEW_ITEM_SELECTOR`), and `pageItemsOf` is how many of them Page Up and Page
Down move by.

React and Vue compose `views` (`ViewsOptions`, `ViewModeDef`) from their
`./features` entry; a host mode's `CustomLayoutRender` (a React render
callback, a Vue render function) receives a `CustomLayoutView` with
`CustomLayoutContainerProps`, `CustomLayoutItemProps` and, when windowed, a
`CustomLayoutVirtual` of `CustomLayoutLine` entries. `useViews` reads the
linked table's modes as a `ViewsControl`.

Angular composes `views` from `@adapttable/angular/features` with a template
as the `CustomLayoutRender`, its implicit context the `CustomLayoutView`. The `AdaptViewItems`, `AdaptViewItem` and `AdaptViewLine`
directives apply the container, item and line attributes, and
`AdaptViewCell` draws a column's cell (`CustomLayoutCell`) through the
body's own cell renderer; `injectViews` reads the modes as signals. The
shell runs the feature's `ViewsImplementation` (`ViewsStateInput`,
`ViewsRuntime`, `ViewsAttachInput`) and publishes the host body as a
`ViewBodyOutlet` under `ADAPTTABLE_VIEW_BODY`, which the side-panel layout
draws in place of the table's body.

Range types persist two inclusive state keys: `dateRange` →
`${key}From`/`${key}To`, `numberRange` → `${key}Min`/`${key}Max`. Every
operator-first widget also writes `f_<key>Op` (`TEXT_OPS` / `NUMBER_OPS` /
`DATE_OPS`) so the comparison survives the URL and Saved Views. Headless:
`readRangeWidget`, `writeRangeWidget`, `writeRangeFilter`,
`useTextFilterWidget`, `useRangeFilterWidget`, `useBooleanFilterWidget`.
A `boolean` filter is any / true / false (`f_<key>=true|false`); omitting
the param is any. A `dateRange` `relative` operator stores a token
(`today`, `last:7`, …) in `${key}From` — never a resolved calendar day —
and `resolveRelativeRange` is the only place that token becomes a window.
An AND/OR tree lives in `ft=1.{…}` (`parseFilterTree` /
`serializeFilterTree`); the frontend ANDs it with the flat bag, and a
server that sets `supports.filterTree` receives `query.filterTree`.
Each adapter mounts `FilterTreeBuilder` (`FilterTreeBuilderProps`) as
the panel UI over that tree — kit controls, same part names. The
shared layout (no form controls) is `FilterTreeChrome` /
`FilterTreeChromeProps` / `FilterTreeClassNames` / `FilterTreeSlots` /
`FilterTreeSelectProps` / `FilterTreeInputProps` /
`FilterTreeButtonProps` / `FilterTreeDisclosureProps` / `FilterTreeOption` on
`@adapttable/react/adapter`.
`filterDefs` lets the chrome label tree chips. A `checklist` filter is
the Excel-style distinct-values widget (`ChecklistFilter` /
`ChecklistFilterProps` / `useChecklistFilter` / `collectChecklistValues`);
adapters draw it. The shared layout is `ChecklistChrome` /
`ChecklistChromeProps` / `ChecklistClassNames` / `ChecklistSlots` /
`ChecklistSearchProps` / `ChecklistButtonProps` /
`ChecklistCheckboxProps`. It prefers `source.facets` (own-filter
excluded via `computeFilterFacets` / `rowsExcludingFilter` /
`FacetMap` / `FacetCounts`) and falls back to `allFilteredRows`. A
server that sets `supports.facets` receives `query.facets` and returns
the same map on the page (`PaginatedResponse.facets`,
`PageSelector.facets`). Without either surface the widget stays hidden.
`headerFilters()` selects the header filter mode (`resolveFilterMode` /
`FilterChromeMode` / `toolbarShowsFilters`): each adapter mounts a
per-column filter icon (the `FILTER_HEADER` slot) on the same extra bag and
hides the toolbar Filters button unless `source.setFilterTree` is set, so
the AND/OR tree still has a chrome. On cards, which have no header cells, the
button stays and its panel draws the fields. The shared layout is `FilterHeaderChrome`
/ `FilterHeaderControlChrome` / `FilterHeaderChromeProps` /
`FilterHeaderControlChromeProps` / `FilterHeaderClassNames` /
`FilterHeaderSlots` / `FilterHeaderSearchProps` / `FilterHeaderSelectProps`
/ `FilterHeaderRangeProps` / `FilterHeaderMultiProps` / `FilterHeaderOption`
on `@adapttable/react/adapter`. Helpers `filterDefForColumn` /
`headerFilterStickTop` stay on core. Nested kit dropdowns (Select, DatePicker)
are not "outside" — the overlay stays open until a true outside click, Escape,
or (with `headerFilters({ closeOnSelect: true })`) a finished single-control write
(`useHeaderFilterOverlay` / `bindHeaderFilterDismiss` /
`headerFilterFieldIsComplete` / `usePointerDismiss` /
`HeaderFilterSessionProps` / `HeaderFilterOpenProvider` /
`HeaderFilterOpenContext` / `HeaderFilterOpenHost`). Desktop only. Never stacked with the
popover or drawer.
`filterTypes()` merges `FilterTypeSpec`s onto `defaultFilterRegistry`
(`builtInFilterSpecs` / `resolveFilterRegistry` / `createFilterRegistry` /
`emptyFilterRegistry`). A spec supplies widget (`FilterWidgetKind`),
operators, predicate, chips, tree projection, and optional `render`
(`FilterWidgetRenderProps`). `FilterTypeRegistry.register` / `extend` and the
`filterTypes` prop are not part of the API — register with
`TableFeatureHost.registerFilterType` / `extendFilterType` in
`feature.setup(host)`, or `features={[filterTypes(specs)]}`. Lookups:
`filterTypeSpec` / `filterWidgetKind` / `filterTypeOps` /
`filterTypeDefaultOp` / `renderRegisteredFilter`.

`filtersWith(widgets)` from every kit's filters entry is the `filters`
feature drawn with only the given widgets: `textFilterWidget`,
`booleanFilterWidget`, `selectFilterWidget`, `multiSelectFilterWidget`,
`checklistFilterWidget` and `rangeFilterWidget`. A `FilterWidget` pairs the
widget `kinds` with the component that draws them, which receives
`FilterWidgetProps`. `FilterWidgetField`
(`FilterWidgetFieldProps`) draws one field from `@adapttable/react/adapter`.
Core's `filterWidgetFor(def, registry, widgets)` picks the drawing for a
definition from a `FilterWidgetOf<TRender>` list and throws, naming the
widget, when the kind has none. See [filtering](./filtering.md#draw-only-the-widgets-you-use).

A widget may also carry `specs`, the rules of the kinds it draws —
`textFilterSpecs()`, `selectFilterSpecs()`, `multiSelectFilterSpecs()`,
`checklistFilterSpecs()`, `booleanFilterSpecs()` or `rangeFilterSpecs()`.
`filterEngineForWidgets(widgets)` builds a filter engine holding only those
types (`createFilterEngine(registry)` builds one from any registry). React
unstyled `filtersWith` passes it to `createAdapterFiltersFeatureOn(components,
engine)`, so a table that draws only text filters carries only the text
rules. Vue and Angular `filters` and `filtersWith` keep the complete
registry, and the other React kits' `filtersWith` calls
`createAdapterFiltersFeature`, which keeps every built-in type. Host
`filterTypes` still layer on top.

`filtersDeclared(widgets, specs)` is the opt-in beside `filtersWith`.
`filterEngineForDeclared(widgets, specs)` builds the engine from `specs`
alone; specs carried on a widget are not added, and
`filterRulesForDeclared(widgets, specs)` is that engine without
`createTableFilters`. Vue's `filtersOn(engine)`
and Angular's `coreFiltersOn(engine)` attach that engine.
`textFilterSpecs()` and `rangeFilterSpecs()` are the spec lists, exported
from `@adapttable/react/adapter`, `@adapttable/vue/adapter` and
`@adapttable/angular/adapter`. A spec with no `render` whose widget kind
none of the composed widgets draw throws at creation. A filter whose type
is missing from `specs` warns once, matches every row, draws no field and
shows no chip. A spec with its own `render` does not need a matching widget.

## Adapter extras

Props beyond the core surface, with per-kit availability.

| Prop           | Type                                        | Default | Available on                 | Description                                                                                                                                                                                               |
| -------------- | ------------------------------------------- | ------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data`         | `readonly TRow[]`                           | —       | all                          | Every row; the table filters, sorts and pages them. A server table passes `source={useServerData(…)}` instead.                                                                                            |
| `onViewChange` | `TableQueryHandler`                         | —       | all                          | Told of each committed change to page, page size, search, sort and filters of a table over `data`, never of the mount.                                                                                    |
| `loading`      | `boolean`                                   | —       | all                          | The rows of `data` are still arriving.                                                                                                                                                                    |
| `error`        | `Error \| null`                             | `null`  | all                          | Forwarded error to display in the table's error state (retry via the source's `refetch`).                                                                                                                 |
| `slots`        | `{ skeleton?, empty?, noResults?, error? }` | —       | all                          | Replace sub-components. `empty` covers both empty states; `noResults` overrides just the filtered one; `error` takes a node or a `(state) => node` receiving the error and its retry (see customization). |
| `classNames`   | `DataTableClassNames`                       | —       | all                          | Per-part class overrides — five parts on Mantine/MUI/Chakra/antd/Radix/Base UI (`root`/`toolbar`/`table`/`card`/`footer`), every part on unstyled and shadcn.                                             |
| `className`    | `string`                                    | —       | mui, antd                    | Class name applied to the root wrapper.                                                                                                                                                                   |
| `animate`      | `boolean`                                   | `false` | all                          | Animate rows/cards on mount (dependency-free; honors reduced motion).                                                                                                                                     |
| `size`         | kit-specific union                          | —       | chakra, antd, radix, base-ui | Explicit kit table size, overriding the density mapping. MUI uses `density`; the listed kits retain native values density cannot express.                                                                 |
| `accentColor`  | kit accent union (chakra: `string`)         | —       | chakra, radix, base-ui       | Accent color for primary controls (buttons, badges, active page).                                                                                                                                         |
| `bordered`     | `boolean`                                   | `false` | antd                         | Render the table with cell borders.                                                                                                                                                                       |

Mantine also publishes the spacing its density mapping uses, as
`DENSITY_SPACING` (`DensitySpacing`) from `@adapttable/mantine/density`, so a
host can match its own chrome to the table's rows.

Each adapter also re-exports the core source builders and types, so one
import path covers everything.

## Headless hooks

All from `@adapttable/react` unless marked `@adapttable/react/adapter`.

### Data sources

- `useFrontendData<TRow>(options): TableSource<TRow>` — in-memory source:
  filters, sorts, and slices a raw array from URL state. Pass
  `filterTreeFn` (usually `evaluateFilterTree`) to apply an AND/OR tree.
  `getRowId` (default `defaultFrontendRowId`) matches `applyRowPatches`
  so a `rowPatchLog` can continue the live incremental view.
- `useQuerySource<TRow, TParams, TPage>(options): TableSource<TRow>` — wraps
  your `useInfiniteQuery`-style hook into the same contract.
- `useServerData<TRow>(options): TableSource<TRow>` — hand-rolled-fetch
  server tier: emits one consolidated `TableQuery` per change, aborting
  superseded requests via `AbortSignal`. Pass it to the table as `source`.
- `serverFilterKeys(input: ServerFilterKeysInput<TRow>): ServerFilterKeys` —
  the `arrayExtraKeys`, `numberExtraKeys` and `facetKeys` a server source
  needs, derived from the `columns`, `filters`, `filterTypes` and `locale`
  the table is given; spread it into `useServerData` (Vue's `useServerData`,
  Angular's `injectServerData`) so filters restored from the URL reach the
  first request typed. On core and every binding's main entry.
- `useTableData<TRow>(options): { source, runtime }` — tier resolution
  (`source`, else `data`) plus the declarative filter runtime; what every
  adapter calls internally.

### URL state & persistence

- **The codecs themselves**, for reading and writing the query string without
  a table — see [URL state](./url-state.md#reading-and-writing-the-params-yourself).
  `parseTableUrlState(search, namespace)` reads one table's params from a query string;
  `updateTableUrlState(search, namespace, mutate)` returns the next one;
  `applyTableUrlState` / `captureTableUrlState` move that state on and off a
  live table. Per param: `PARAM_PAGE`, `PARAM_LIMIT`, `PARAM_SEARCH`,
  `PARAM_FIND`, `PARAM_SORT`, `PARAM_GROUP_BY`,
  `PARAM_GROUP_AGGREGATES`, `PARAM_COL_HIDDEN`, `PARAM_DENSITY`,
  `PARAM_FORMULA`, `PARAM_PIVOT`, with `readPage`, `readLimit`,
  `readSortLevels` / `writeSortLevels`, `readColumnLayout` /
  `writeColumnLayout`, `readExtra` / `writeExtra`, `readFilterTreeParam` /
  `writeFilterTreeParam`, and `readRowPins` / `writeRowPins`. A
  multi-value param reads back with `splitListParam(raw)`, and
  `safeDecode(part)` decodes one encoded part, keeping text that is not
  valid percent-encoding as it arrived.
- `useTableUrlState(options?): UseTableUrlStateResult` — page / limit /
  search / sort / grouping / group-aggregation overrides / extra-filter bag in
  the query string, with setters
  (`setPage`, `setLimit`, `setSearch`, `setSortLevels`, `toggleSortLevel`, `setExtra`,
  `setExtras`, `setFilterTree`, `setGroupBy`,
  `setGroupAggregateOverrides`, `initializeGroupBy`, `clearExtras`, `clearAll`). Group keys use
  `groupBy`; overrides use `groupAgg`.
- `useUrlSlice(options, spec, config)` — one slice of URL state for a host's
  own control: `UrlSliceOptions` (`urlAdapter`, `urlSync`, `urlKey`) say where
  it lives, `spec` how it reads and writes its keys. Returns
  `[value, set, latest]`, `latest` reading a change not yet written.
- `useLocalTableViewState(options?): UseTableUrlStateResult` — the same state
  and setters held in memory, with no URL code; `UseLocalTableViewStateOptions`
  takes `defaults`, `numberExtraKeys`, `arrayExtraKeys` and `store`. In Vue the
  same composable returns the readonly `state` ref.
- `useLocalFrontendData(options)` — `useFrontendData` over
  `useLocalTableViewState`: `UseLocalFrontendDataOptions` omits `urlAdapter`,
  `urlSync` and `urlKey`, and the bundle carries no URL code.
- `useColumnLayoutUrlState(options?): { layout, onLayoutChange }` —
  URL-persisted column layout (hidden / order / pinned / widths / names).
- `useColumnLayoutStorageState(options): { layout, onLayoutChange }` — the
  localStorage counterpart (user preference rather than shareable link).
- `useSavedViews(options: UseSavedViewsOptions): UseSavedViewsResult` —
  `views`, `defaultView`, `save`, `apply`, `remove`, `rename`, `move`,
  `setDefault`, `reload`, `error`
  — named snapshots of this table's URL params, persisted to storage.
- `createHistoryAdapter()` / `createMemoryAdapter(initial?)` /
  `getHistoryAdapter()` → `UrlStateAdapter`.

### Rendering & orchestration

- `useDataTable<TRow>(options): UseDataTableResult<TRow>` — derived state +
  prop-getters: `getTableProps`, `getHeaderRowProps`, `getHeaderCellProps`,
  `getSortButtonProps`, `getRowProps`, `getCellProps`,
  `getSearchInputProps`.
- `useTableChrome<TRow>(props): TableChrome<TRow>` (`@adapttable/react/adapter`) — shared adapter
  orchestration: layout, confirm, chips, body region (`emptyVariant`,
  `isRefreshing`), `clearFilters`, footer.
- `useVirtualChromeBodyData(chrome, props): ChromeBodyData<TRow>`
  (`@adapttable/react/adapter`) — body
  data-flow wiring: window virtualization + the infinite-scroll sentinel.
  `usePlainChromeBodyData` is the same shape without the virtualizer, for a
  table that never composed `virtualize`; `VirtualItemMeta` is one windowed
  entry and `virtualColumnSpan` is the span a windowed row's spacer cells
  cover.
- `useDataTableShell(props, renderAutoForm): DataTableShellResult<TRow>`
  (`@adapttable/react/adapter`) —
  the whole adapter shell in one call: resolved tier, chrome, and the
  `DataTableShellTableProps` / `DataTableShellToolbarProps` bundles a kit
  spreads, plus `DataTableShellChromeProps`. `DataTableShellView` mounts the gates
  below it and hands back the finished view; `finishDataTableShell` folds a
  body into a shell for an adapter that assembles its own.
- `useColumnLayout(options): ReactUseColumnLayoutResult<TRow>` — headless
  visibility / order / pinning / width / name / collapsed-group state
  (`visibleColumns`, `toggleVisible`, `move`, `setPinned`, `setWidth`,
  `setName`, `resetName`, `pinOffset`, `reset`, `toggleColumnGroup`). It is
  core's `UseColumnLayoutResult` with `visibleColumns` typed as React
  `ColumnDef`s.
- `useSearchInput(...)` — debounced search-input state behind
  `getSearchInputProps`.
- `useSelection(options): SelectionState` — page-scoped selection with
  select-all and cross-page "all matching".
- `useRowExpansion(): RowExpansionState` — multi-open row expansion keyed by
  row id.
- `useActiveFilterChips(options)` / `useExtraChips(options)`
  (`@adapttable/react/adapter`) — removable
  chips from URL filter state / from non-URL state.
- `useFilterOptions(def): { options, loading, error }` — resolves static, `"auto"`,
  and async filter-option sources for custom forms. `error` is why a loader
  brought no choices, and is absent while none failed.
- `useBulkActionRunner(options): BulkActionRunner` — runs bulk actions
  through the confirm handler.
- `useColumnDragState()` (`@adapttable/react/adapter`) — drag-reorder state
  for custom column menus.
- `useHorizontalOverflow()` (`@adapttable/react/adapter`) — scroll-overflow
  detection for pinned-column
  affordances.
- `useFilterTriggerToggle()` / `useChromeScrollReset()`
  (`@adapttable/react/adapter`) — filter-trigger
  open state / scroll reset on query change.

### The neutral engine

Framework-free — see [concepts](./concepts.md#the-framework-neutral-engine).

- `createTableEngine(options: CreateTableEngineOptions): TableEngine` — build
  an engine over in-memory rows. Filter, sort, page and group run here, with no
  React in the import graph.
- `createBasicTableEngine(options: CreateTableEngineOptions): TableEngine`
  (`@adapttable/core` and `@adapttable/core/engine`) — the same session with
  the basic evaluator: filter, sort, search and page. Grouping and aggregate
  code stay out of that graph. `createTableEngine` is served from
  `@adapttable/core/engine`, and `createIncrementalView` from
  `@adapttable/core/grouping`.
- `TableEngine` — the handle: `snapshot()`, `rows(scope)`, `dispatch(op)`,
  `configure(patch)`, `invalidate(axes, next)`, `subscribe(axes, listener)`,
  `cellValue`, `rowByKey`, `rowKey`, `getColumn`, `dispose()`.
- `TableEngineReader` — the read half: `snapshot()`, `rows(scope)`,
  `rowByKey`, `cellValue`, `getColumn`. The engine is one, and so is the
  candidate below.
- `stageCandidate(patch, next?)` / `candidate` / `commitCandidate()` /
  `discardCandidate()` — a private candidate a binding builds while it renders.
  `snapshot()`, `rows()`, the revision tokens and every subscriber stay on the
  committed state until `commitCandidate()` publishes it, so a render that
  suspends or is abandoned changes nothing anyone else can read. Tokens move
  only where the columns, the rows or the view values actually differ: adopting
  a fresh `data` array or a new `rowKey` closure is not news. Any other write —
  a `dispatch`, an `invalidate` — takes the candidate with it. React hosts get
  this through `useTableEngine` and `useFrontendData` and never call it.
- `TableSnapshot` — query state plus `page` (the page actually shown),
  `requestedPage`, `lastPage`, `total` and `revisions`.
- `TableOperation` — a person's action: `setSortLevels`, `setSearch`, `setPage`,
  `setLimit`, `setFilters`, `setGroupBy`, `setSelection`.
- `TableRowScope` — `"page"`, `"visible"` or `"full"`.
- `TableRevisions` / `TableRevisionAxis` — the four counters (`data`, `view`,
  `schema`, `policy`) and the axis names you subscribe to.
- `cellValue(row, column, locale?)` — resolve one cell's value, following a
  column's `i18n` path.
- `createNeutralTable(engine, tableId, binding?): NeutralTable` — wrap an
  engine as the shape `@adapttable/ai` reads: rows, revisions, and an
  `operations` map of what is wired right now. `NeutralTableBinding` is how a
  host supplies the visible rows and that map.
- `devWarn(message)` — development-only warning, printed once per message
  outside a `NODE_ENV=production` run. The package's own warnings live only in
  its development build: `@adapttable/core` publishes a production build as
  the default export condition, with every one of them and their text
  compiled out, and the warning build under the `development` condition that
  Vite, webpack and other bundlers select in development (Node needs
  `--conditions=development`).

### Composed ownership

These names are the composed session, the typed feature contributions, and
the registration helpers. [Architecture](../ARCHITECTURE.md#composed-session)
explains which import a program changes. This list is the reference.

- `createFrontendSourceWith(engineFactory)` — a frontend source on an explicit
  evaluator. `FrontendEngineFactory` builds that engine.
  `createFrontendSource` is the convenience form that supplies the full one.
- `TableCallbackRefresh` — callback identities `refreshCallbacks` adopts:
  row id, search text, filters, columns and sort value.
- `createGridNavigation(options): GridFocusController` — arrow keys, Home,
  End, PageUp, PageDown, Enter and F2, without selection, clipboard, fill or
  history. The controller's `clickHeader` reads a `GridHeaderClick`: the modifier
  keys of a click on a column header and what was clicked. A DOM event fits.
- `INACTIVE_TIER_ROWS` — the one empty array an inactive built-in tier
  receives. `activeTierValue` picks the live value or the idle one.
  `tierRows` returns the host array while that tier is serving, and
  `INACTIVE_TIER_ROWS` otherwise.
- `GroupingContribution` — grouping's `entries`, and `groupBy` when the
  binding published the keys on that bundle. `projectGroupingContribution`
  returns the host contribution when it is defined, otherwise the feature
  contribution, as the same object. `mergeGroupingContributions` keeps the
  last defined contribution. `resolveFeatureGrouping` does that for the host
  plus each feature, skipping undefined entries.
  `REMAINING_FEATURE_OWNERSHIP` is the empty map of domains that have not
  moved onto a typed contribution. `RemainingFeatureDomain` is its key type,
  which is `never`.
- `EditingContribution` — `onCellEdit` and, when batch editing is composed,
  `stageCell`. The table does not write the row. `QueryContribution` is the
  page, search and sort the source owns. `FilteringContribution` is the
  filter catalog (`defs` and `registry`); applied values stay on the query.
  `TreeContribution` aliases the host's tree entries. `DetailContribution`
  is a row-detail renderer plus `RowExpansionState`.
  `RowPinningContribution` is the row-pin controller. `PinningContribution`
  is column pins and, when row pinning is composed, the row-pin lists.
  `ColumnLayoutContribution` is hide and order when a layout feature
  publishes setters. `SelectionContribution` is the host's `selectedIds` set
  on the runtime view. It does not copy that set.
- `selectionResetKey(source)` — the result-set identity a selection resets
  on: search, filter values, the advanced filter tree and grouping. The tree
  is read through its snapshot, so an operand that is not a plain value counts
  by identity and is never read. A selection clears when the key changes and
  survives page, sort and page size.
- `projectGrouping(input): GroupingProjection` — one grouping snapshot.
  `GroupingProjectionInput` is what it reads besides the binding's collapse
  and paging snapshots. `GroupingProjection` is the warning, the aggregates
  and the model. `groupingSourceOf` copies the source fields that snapshot
  reads. `projectedGroupingSource` is the source the table renders: the
  grouped view when the projection has a model, otherwise the source itself.
  `groupingShowMoreAction` advances a `GroupingShowMoreTarget`.
  `groupingCollapseCommands` closes over the open groups and the binding's
  collapse owner. `groupingProjectionBundle` is the grouped view a binding
  publishes (`GroupedTableView`), or `undefined` when the projection has no model.
  For a binding whose values are reactive, `rememberedGroupTotals(mapper,
remember)` reads a group's rows once and again only when they or a value the
  mapper read change, and `groupFunctionsAnew` hands the host's group functions
  over as new ones, so they are asked again.
- `SHELL_OPERATION_OWNERS` names the module that owns each shell operation.
  `ShellOperation` is one of those keys. `ShellOperationInput` holds the
  optional contributions: `FindContribution`, `DensityContribution`,
  `FullscreenContribution`, `ContextMenuContribution`,
  `CommandPaletteContribution` and `PrintContribution`. An absent field is
  an operation that is not armed. `publishShellOverlay` remembers that input
  on the chrome object. `projectShellOperations` keeps each armed
  contribution as the owner's object. `withShellOperations` lays those onto
  a runtime view and clears the ones that are no longer armed.
- `planFeatureRegistration` — which retained features stay and which
  declarations still mount. `preferLastById` keeps the last declaration of
  each id. `resolveFeatureIds` does the same for a table's whole feature list
  and warns in development when two declarations share an id, so options,
  labels, registrations and slot fills all read the one that wins. `FeatureRegistrationPlan` is the release list and the mount list.
  `RegisteredFeature` is one id plus its declaration. `projectFeatureHosts`
  reads the per-feature hosts as one host. `invokeCleanups` runs every
  cleanup and returns the failures; one failure does not skip the rest.
  These functions are on `@adapttable/core/binding`.
- `onRowRekeys(store, handler)` — register how one piece of a table's
  state follows a rekey (`RowRekeyHandler`); it returns what unregisters it.
  `rekeyTableRows(store, log)` runs every handler in one store change, and
  `commitRowRekeys(store, previous, data)` does it when committed data's patch
  log continues from the previous data. `rekeyedIds(log, getId)` maps the ids
  a function derives — the row id, or a separate selection id — and
  `rekeyIdSet`, `rekeyIdList`, `rekeyIdMap`, `rekeyIdRecord`, `rekeyRowIdSet`
  and `rekeyRowPins` move ids in the common shapes. `rowRekeyMoves(log)` reads
  a log as `RowRekeyMoves` — each old id with its new id, and the row now
  under each new id — and `onRowRekeyMoves(store, target)` registers a
  `RowRekeyable` with it; every editing store (batch, row and cell editing,
  saves, validation, dirty marks, conflicts) is one, through its `rekey`
  method. On `@adapttable/core/binding`; `RowRekeyMoves` is also on the main
  and `/editing` entries.
- `createFeatureMounts(acquire)` — a table's mounted feature resources
  (`FeatureMounts`): `reconcile` keeps each by id across ordinary option
  changes, replaces it when its `dependencies` change, releases it once when
  the feature leaves, and rolls back what a failed pass acquired; `current`
  is the declaration a resource reads; `dispose` releases every resource once.
  `MountableFeature` is what it reads from a declaration and
  `AcquireFeatureMount` the binding's acquire. `composeMounts` joins a core
  feature's mount with the binding's own. On `@adapttable/core/binding`.
- `featureLifecycleConformanceTests(driver, harness)` — the registration
  cases a binding runs against its own lifecycle. `FeatureLifecycleDriver`
  opens an independent table and a nested one. `LifecycleHarness` is the
  runner's `expect`. `LifecycleDeclaration` is one feature the driver mounts.
  `LifecycleObservation` is what the driver can see after a reconcile.
- `savedViewConformanceTests(driver, harness)` — a binding's saved views on a
  filter and folded groups too long for the URL. `SavedViewDriver` opens a
  `SavedViewTable` for a `SavedViewScenario`; `SavedViewState` is what it shows.

### Table options and runtime contracts

- `TableOptions` — the non-rendering half of `DataTableProps`: data, columns,
  query, selection, editing, URL and feature options, with no render types.
  `TableToolbarSlots` names the toolbar slots a binding fills.
- `TableQueryInput` / `buildTableQuery` / `TableQueryListener` /
  `QueryEmitter` / `createQueryEmitter` — the one consolidated query a table
  hands `onViewChange` and a server source hands `onQueryChange`, and the
  emitter that fires it once per change.

### The view-state store

- `createTableViewStore(source, config?)` — the store over a
  `ViewStateSource`'s URL adapter for everything the table writes to the URL,
  configured by `TableViewStateConfig`: `getSnapshot()`, `subscribe()` and the
  mutators. `TableViewStore` is the store, `TableViewState` its snapshot, and
  `ViewStateSubscription` how a binding listens.
- `createLocalTableViewStore(config?, options?)` — the same `TableViewStore`
  held in memory, optionally scoped into the table's store (`options.store`),
  with no URL adapter and no URL code.
- `createUrlSliceStore(source, spec, config)` — one debounced URL slice
  (`URL_WRITE_DEBOUNCE_MS`) described by a `UrlSliceSpec`, as a
  `UrlSliceStore`. The slices the table ships: `columnLayoutSlice`,
  `densitySlice` (`TableDensity`), `groupCollapseSlice`, `rowPinningSlice`,
  `viewModeSlice` and `activeRowSlice` (the `views` feature's mode and active
  row), `pivotSlice` and `formulaSlice`.
- `resolveUrlAdapter(adapter, enabled, local)` — the adapter a table uses: the
  host's, the browser history, or the caller's own memory store when URL sync
  is off or there is no browser. `resetHistoryAdapter()` drops the shared
  history adapter, for tests.

### The data-tier controller

- `DataTier` / `resolveDataTier(options)` — which tier serves the rows:
  frontend, server, query or infinite. `warnDataTierMisuse` reports a
  contradictory combination in development.
- `queryAggregationSource`, `effectiveQueryAggregates`, `queryGroupBy` — what a
  server query asks the backend to aggregate and group.
- `FirstLoadLatch` / `createFirstLoadLatch` — holds the loading state until the
  first answer. `clampedPage(page, limit, total)` — the last real page when
  `page` is past it, `undefined` otherwise.
- `CursorTrail` / `EMPTY_CURSOR_TRAIL` / `recordCursor` / `cursorHasMore` /
  `canRequestCursorPage` — cursor paging's trail of seen cursors.
- `AppendStash` / `appendBaseKey` / `appendedRows` / `staleAppendStash` —
  infinite paging's accumulated rows and when they reset.
- `LoadedFilterOption` / `FilterOptionsLoader` / `createFilterOptionsLoader` —
  async filter options, loaded once per key and aborted when superseded.
- `createFrontendSource()` — the frontend tier as a `FrontendSource`: call
  `update(config, view)` with the host's rows and callbacks
  (`FrontendSourceConfig`) and the view-state store's snapshot
  (`FrontendSourceViewState`) to read a `FrontendSourceFrame` — the page's
  rows, the filtered and searched rows, `total`, the clamped `page` and
  `hasNextPage` — from the engine's candidate, then `commit()` once the frame
  is on screen. It caches each row's search text, restages only when a value
  moved, and keeps one page slice per engine revision. An optional
  `filterKey` explicitly invalidates predicate meaning while retaining the data
  revision; changing a callback reference alone does not restage the rows.
  Both `useFrontendData` and Angular’s `injectFrontendData` forward that key. `resolvePaginationMode(mode, isMobile)` turns `"auto"` into
  `"infinite"` on mobile and `"paged"` elsewhere; `defaultSearchText` and
  `defaultFrontendRowId` are the defaults a source uses.
- `createServerSource()` — the server tier as a `ServerSource`: call
  `update(config, view)` with the host's last answer and request settings
  (`ServerSourceConfig`) and the view-state store's snapshot and `setPage`
  (`ServerSourceViewState`) to read a `ServerSourceFrame` — the query and its
  key, the rows to show (appended pages included), `isLoading`,
  `isFetchingNextPage`, `hasNextPage` and the aggregate operations on screen.
  `commit()` once the frame is on screen sends a changed query (aborting the
  one it supersedes), latches the first load, clamps a page past the end and
  records the cursor the host returned; `setPage`, `fetchNextPage` and
  `refetch` are the source's own actions, `subscribe` / `revision` report when
  its state moved, and `dispose()` aborts the request in flight.
- `createLazyServerSource()` — the server tier a binding holds for every
  table, as a `LazyServerSource`, with its engine loaded on demand from
  `@adapttable/core/binding`: `load()` starts fetching the engine the first
  time a table is on the server tier, and every later table creates it at
  once. Until it lands, `update` returns a `ServerTierFrame` — the engine's
  first frame without the query: the host's rows, `isLoading`,
  `hasNextPage` — and `commit()` sends the first query itself, so the
  request travels beside the engine. A query that asks for aggregates needs
  the engine and follows it. `refetch` resends that first query; `setPage`
  and `fetchNextPage` wait for the engine, which takes over the request
  already sent without sending it again.
  `phase()` (`ServerEnginePhase`) says whether the engine is `"pending"`,
  `"ready"` or `"failed"`; a failed load is thrown from `update` and from
  `throwIfFailed()`. The entry also names the types its signature uses:
  `ServerSource`, `ServerSourceConfig`, `ServerSourceFrame`,
  `ServerSourceViewState`, `TableQueryListener`, `TableQuery`,
  `QueryExtensions` and `QuerySupport`. `useServerData`, Vue's
  `useServerData` and Angular's `injectServerData` run on it.
- `createQuerySource()` — the query-library tier as a `QuerySource`: call
  `params(config, view)` with the host's `QuerySourceConfig` and the
  view-state store's snapshot for the params to hand the library (the same
  inputs give the same object), then `update(answer)` with the library's
  result (`QuerySourceAnswer`) to read a `QuerySourceFrame` — the rows (the
  last page when paged, every page so far when infinite), `total`, `facets`,
  the append flags and the aggregate operations on screen. `commit()` once the
  frame is on screen records the cursor, restarts a stale trail from page 1,
  and clamps a page past the end; `fetchNextPage` and `refetch` drive the
  library. `useQuerySource` runs on it.
- `cursorTrailKey(query)` — what a cursor token's position depends on: limit,
  search, sort, grouping, aggregate overrides, filters and the filter tree. A
  change to any of it restarts the trail in both server tiers.
- `createTableData()` — the table data controller as a `TableData`: `plan`
  a `TableDataConfig` (the data props plus the filter engine, when composed)
  into a `TableDataPlan` — the tier, the merged filter runtime, the combined
  predicate, the tree predicate, a semantic `filterKey` and the facet keys a
  server query asks for. Forward the key to the frontend source so replacing
  declarative filter definitions or registry extensions refreshes matching
  rows without changing the data array or query;
  `finish({ resolved, frontend })` adds facet counts computed from the
  searched rows when nothing answered them; `commit()` tells a frontend
  table's `onViewChange` about each change (never the mount), `loadOptions()` loads each filter's own option list once, and
  `dispose()` aborts a notification in flight. `useTableData` runs on it.
- `createViewNotifier()` — a frontend table's change notices alone, as a
  `ViewNotifier`: `note(source)` takes the view a frame shows, `commit(listener)`
  tells `onViewChange` when it changed (never the mount), and `dispose()` aborts
  a notice in flight. `createTableData()` runs on it.
  A row filter that sets `prepare` reads its values once per pass over the
  rows instead of once per row (`RowFilter`, whose `prepare` hands back a
  `RowTest`). `joinFilters` makes one filter
  of several, `boundFilter` gives a filter its own values, and `treeFilter`
  is a filter engine's tree predicate over one runtime. These come from
  `@adapttable/core/binding`.
  The optional engine supplies `FilterRuntime.filterKey` from authored
  definitions, registry extensions, locale and loaded options, excluding rows
  and generated callbacks. A custom `FilterEngine` may omit it; to refresh
  predicate meaning within the same engine, it supplies a new key. The data
  controller also tracks engine replacement and host-predicate presence.
  A `FilterEngine` brings the filter half of the controller with it, as
  `createTableFilters` (`TableFilters`), so a table without filters loads none
  of it. `createFilterRules(registry)` and `FILTER_RULES` (`FilterRules`) are an
  engine without that member, for a binding that runs the filters itself. An
  engine written by hand sets the member to `createTableFilters` from
  `@adapttable/core/binding`.
- `ResponseAggregateOps` / `ResponseAggregateOpsInput` /
  `createResponseAggregateOps` — which aggregate
  operations the rows on screen were computed with: `remember` each request's
  operations, `settle` from the response's provenance, read `current()`.

### Defining a feature

These come from `@adapttable/core/binding`.

- `defineFeature(contract)` — one contract per feature (`FeatureContract`): its
  `id`, the table `options` it sets, the store `slices` and named `actions` it
  adds, the `labels` it needs and the `urlKeys` it owns. The result
  (`DefinedFeature`) composes into `features` like any patch feature.
- `featureState(features)` — the slices and actions of a table's features,
  typed as `FeatureSlices<TFeatures>` and `FeatureActions<TFeatures>`: exactly
  the installed features' entries and no other feature's.
  `isDefinedFeature` tells a defined feature from a plain patch feature;
  `FeatureSliceMap`, `FeatureActionMap`, `ActionPayload`, `FeatureSlicesOf`,
  `FeatureActionsOf`, `IntersectionOf` and `NoFeatureState` name the parts.

### Table store

These come from `@adapttable/core/binding`.

- `createTableStore(): TableStore` — one table's state. Each piece is a slice
  under a typed key (`defineSlice(name, initial, equals?)`, `SliceKey`,
  `SliceCell`); changes go in as named actions (`defineAction(type, reduce)`,
  `ActionDefinition`, `TableAction`) through `dispatch`, or as one change
  through `batch`, and reach readers together when the action ends.
  `slice(key)` and `selectFrom(store, selector, equals?)` return a
  `StoreReader` that is told only when what it reads changed; `SliceRead` and
  `StoreWriter` are what selectors and reducers see. A seed passed to
  `createTableStore` writes the starting state before anything can listen.
- Selection as a slice: `SELECTED_IDS`, the actions `toggleRowSelected`,
  `toggleRowsSelected`, `replaceSelection` and `clearSelection`, and
  `rowSelectedReader(store, id)`, which is told only when that row's state
  changes.
- `controllableSlice(store, key, options?)` — a `ControllableStore` whose own
  value is a slice of the table's store, so view state and row state share
  one store.

### Controllable stores

- `createControllableStore(initial, options?)` — a value that is the host's
  when controlled and the store's own otherwise, reporting every change.
  `ControllableStore` is the store, `ControllableStoreOptions` its observer
  mode and change detection, and `ControllableControl` the controlled half.
- Selection: `toggleId`, `toggleIds`, `idSetReader`, `headerSelectionOf`.
  Expansion: `groupsCollapsedToDepth`. Row pinning: `sameRowPins`,
  `rowPinSideOf`.
- Column layout: `withColumnHidden`, `withColumnPinned`, `withColumnWidth`,
  `withColumnMoved`, `withColumnOrder`, `initialColumnLayout`,
  `readStoredColumnLayout`, `sanitizeStoredLayout`.

### Editing

- `createCellEditSession(options: CellEditSessionOptions): CellEditSession` —
  the active cell and its draft, Enter/Escape/Tab, and the start and cancel
  observers. `CellEditSnapshot`, `isCellEditActive`, `observeEdit`.
- `createCellSaveStore(options: CellSaveStoreOptions): CellSaveStore` — saving
  and failed cells, superseded saves and rollback. `CellSaveSnapshot`,
  `cellSaveKey`, `cellSaveStatus`, `cellSaveFailure`, `cellSaveSignature`,
  `defaultSaveErrorMessage`.
- `createEditValidationStore(options: EditValidationStoreOptions):
EditValidationStore` — cell then row validation, with superseded checks
  dropped. `EditValidationSnapshot`, `validationKey`, `validationErrorFor`,
  `rowHasValidationError`, `validationSignature`.
- `createEditHistoryStack(): EditHistoryStack` — undo and redo over edit
  gestures; `DEFAULT_EDIT_HISTORY_DEPTH` is the depth a host that sets none
  keeps. `EditHistorySnapshot`,
  `editHistoryEntry`, `cellsOfBatch`.
- `createEditHistory(options: EditHistoryControllerOptions):
EditHistoryController` — the history a table runs: records a gesture with
  each cell's value before it changed and replays undo and redo through the
  host's `CellEditHandler`. `editHistoryView` (`EditHistoryState`),
  `resolveEditHistory` reads the `editHistory` prop (`EditHistoryInput`: `true`
  or `{ depth }`), and `recordingCellEdit`
  wraps the channel so each inline commit is one gesture.
- `createDeferredEditConflictStore(): EditConflictStore` — the live-update
  reconciler for the open cell, an open row form and a batch
  (`ReconcileLiveEdit`, `ReconcileLiveRowEdit`, `ReconcileLiveBatchEdit`): a
  field the reader never typed in takes what arrived, the rest follow
  `onEditConflict` or the policy, and "ask" holds the question. Its module
  loads when the first edit opens; `loadEditConflictStore()` loads it ahead of
  time. `EditConflictSnapshot`, `ContestedEditCell`, `contestedCellKey`,
  `isCellInConflict`, `isRowContested`, `contestedRowSignature`,
  `editConflictView` (`EditConflictState`), `liveRowChanged`,
  `resolveConflictChoice`.
- `createRowEditStore(options: RowEditStoreOptions): RowEditStore` — a row
  edited as one form: seeds, drafts, one patch on save, and the seeds a live
  update moves. `RowEditSnapshot`, `RowEditDrafts`, `rowEditSignature`,
  `rowEditingView` (`RowEditingState`), `parseColumnDraft`.
- `createBatchEditStore(options: BatchEditStoreOptions): BatchEditStore` —
  many rows held and saved in one list. `BatchEditSnapshot`,
  `BatchPendingDrafts`, `BatchEditEntry`, `batchEditingView`
  (`BatchEditingState`).
- Row and batch stores expose an optional `commit: EditCommitSnapshot`: its
  phase is `validating`, `saving`, `invalid` or `failed`, with an optional error
  and addressed `EditCommitValidationFailure` entries (`rowId`, optional
  `columnKey`, `message`). `EditCommitValidationOptions<TRow>` names the shared
  editable columns, optional `validateRow`, and pure `applyEdit` projection.
  Rejected saves retain drafts; see [asynchronous row and batch saves](./cell-editing.md#headless-row-and-batch-save-settlement).
- `createDirtyCellStore(options: DirtyCellStoreOptions): DirtyCellStore` —
  cells changed and not yet confirmed. `DirtyCellSnapshot`, `dirtyCellKey`,
  `dirtyCellView` (`DirtyCellState`), and `dirtyMarkerView`, which keeps the
  count but draws no marks when the host did not ask for them.
  `trackDirtyCell(dirty, saves, save)` marks a cell as it is sent and clears
  the mark once the host has kept the value; a refused save keeps it.
- `cellEditingView` (`CellEditingState`), `editValidationView`
  (`EditValidationState`) and `cellSaveView` (`CellSaveState`) — the state a
  binding hands its cells, read off the session, validation and save
  snapshots.
- `editableCellController(options)` — one cell's commit pipeline over an
  `EditingBundle` (with `EditConflictLabels`): the validation gate, the hold
  while an async check decides, the send to the host, the save it watches,
  dirty marks and the step to the next cell. `EditableCellController`,
  `EditableCellMode`, `beginCellEdit`, `stopCellEditKeyboard`,
  `focusEditorOnMount`.
- The rules every binding draws the same: `resolveEditingArming`
  (`EditingArmingProps`, `EditingArming`) — which units the props arm;
  `editableCellPresentation` (`EditableCellPresentation`) — batch, then an
  open row form, then the cell; `isEditActivateKey`, `editorKeyRestoresFocus`,
  `stopEditKeys`, `handleRowEditorKey` and `rowEditSaveBlocked` — the keys;
  `isFirstEditableColumn` — the field a row form focuses;
  `editableCellErrorId`, `rowEditErrorId`, `batchEditErrorId`,
  `editorValidationProps` and `editorBusyProps` (`EditorAriaState`) — ids and
  ARIA; `editorSelectOptions`, `resolveEditableCellDisplay`;
  `rowEditorControl(rowEditing, columnKey, editor, saveBlocked)` and
  `batchEditorControl(batch, row, rowId, columnKey, editor)` — one field's
  `EditorDraftControl` (its draft, keys, editor, choices and the validation
  it reports) in a row form or a batch; `EditableCellEditorCtrl` adds the
  message's `errorId`, the `focusRef` and the live-row `conflict` a kit's
  editor reads;
  `cellConflictAsk`, `controllerConflictAsk`, `customEditorConflict`
  (`CellConflictAsk`) and `rowEditConflict` (`RowEditConflict`) — the
  conflict questions; `resolveRowEditTrigger` (`RowEditTrigger`),
  `rowEditControls` (`RowEditControls`, `RowEditControlsOptions`) and
  `rowEditActionsLayout` (`RowEditActionsLayout`) — the row's controls;
  `batchEditBarModel` (`BatchEditBarModel`) — the batch bar.
- `approvalReview(pending, labels)` — the model every approval surface
  reads: tallies, the first `APPROVAL_PREVIEW_LIMIT` changes and the summary
  labels. `ApprovalReview`, `ApprovalReviewItem`.

### Grid focus

- `createGridFocusController(options: GridFocusControllerOptions):
GridFocusController` — the active cell, the selected range, a fill drag, the
  key dispatch (movement, Enter/F2, undo/redo, find, copy, cut, fill down,
  paste) and the announcement, against an attached container element.
  `GridFocusSnapshot`, `GridKeyEvent`, `PointerReleaseTarget`.
- `gridContainerAttributes` (`GridContainerAttributes`), `gridCellAttributes`
  (`GridCellAttributesInput`, `GridCellAttributes`), `gridRowAttributes`,
  `gridColumnHeaderAttributes` — the roles, absolute ARIA indices and selection
  and find marks every binding puts on the grid. `gridRowFocusSignature`
  digests what those marks draw on one row, so a row repaints only when the
  focus, range or find matches change on it.
- `isGridColumnSelected`, `gridFillHandleCell` — whether a column is selected
  over every loaded row, and which cell carries the fill handle.

### Row reordering

- `createRowReorderController(options: RowReorderControllerOptions):
RowReorderController` — the keyboard grab, drag and drop, the mobile swap and
  the move policy. `RowReorderSnapshot`, `RowReorderSlot`, `RowDragEvent`,
  `RowKeyEvent`.
- `controller.forSession(): RowReorderActions<TRow>` captures callbacks for the
  current reorder interaction. Retained callbacks become inert when the
  configured `session` changes, reordering is disabled, or the controller
  disconnects. Confirmation callbacks also belong to the pending move they
  captured. Set `getRowIndex(row)` when the rendered order differs from the
  host's flat dataset order, such as when rows are pinned; nested moves retain
  their sibling scope.
- `resolveRowMove(view, drop, options, labels)` — a drop inside grouped or tree
  rows as a reorder, a move or a rejection. `rowMoveMenu` — the keyboard and
  touch destinations. `RowMoveView`, `RowMoveDrop`.
- `rowReorderAnnouncements(read)` / `defaultRowReorderAnnouncements` /
  `RowReorderAnnouncements` — the announcements, each label read when spoken.
- `rowReorderRowAttributes`, `isRowMovePending` — a row's drag marks, and
  whether it owns the pending confirmation.

### Interaction models

- `createFindController(options: FindControllerOptions): FindController` — the
  find bar's open state, query and walk, and the debounced `find` URL param.
  `FindSnapshot`, `readFindQuery`, `clampMatchIndex`.
- `FindController.flush()` writes the pending query to the URL adapter and
  namespace that accepted it. Call it before capturing a Saved View so the
  capture includes the latest typed query. `configure()` does not perform URL
  writes; bindings synchronize in their committed lifecycle with
  `syncFromUrl()`. Disconnecting flushes an outstanding query to its original
  destination.
- `createFindMatcher<TRow>()` — a find that remembers its last answer: called
  with the same rows, columns and first row index and a query that contains
  the previous one, it reads only the previous hits; anything else scans every
  cell as `findMatches` does. Takes `FindMatchesOptions`; each table keeps one.
- `createFindFocus()` — how a grid follows the find bar. Call the function it
  returns after each render that changes the find state, with the
  `FindFocusState` and the `FindFocusGrid` to move: a step focuses and selects
  its match once, a typed query selects its match, and a bar that closes under
  the reader's focus hands it to the last match.
- `createHeaderFilterOverlay(options: HeaderFilterOverlayOptions):
HeaderFilterOverlayController` — one header filter's open state and reset
  key. `HeaderFilterOverlaySnapshot`, `isHeaderFilterOpen`,
  `HEADER_FILTER_SESSION_ATTR`, `headerFilterInsideSelector`,
  `watchOverlayDismiss` (an Escape a nested dropdown, an input method or an
  earlier handler took is left to them; `OverlayDismissOptions` adds nodes no
  selector names, a nested dropdown's selector and what follows an Escape),
  `HeaderFilterWrites`.
- `createSavedViewsController(options: SavedViewsControllerOptions):
SavedViewsController` — the saved views list, its storage and every
  operation on it. `SavedViewsSnapshot`.
- `createExportController(options: ExportControllerOptions): ExportController`
  — an export run's progress, cancel and retry. `ExportSnapshot`,
  `ExportRunHandler`, `resolveExportAnnouncement`,
  `resolveExportDisabledReason`, `resolveExportProgressState`.
- `resolveTableStatus(options)` — the status line a table announces after
  loading, filtering or paging. `TableStatusSignature`.
- `createContextMenuOpenController(options: ContextMenuOpenControllerOptions):
ContextMenuOpenController` — the menu's open state and position, from a
  right-click, a long press or the context-menu key. `ContextMenuOpenSnapshot`,
  `ContextMenuState`, `ContextMenuTriggerHandlers`,
  `ContextMenuRegionHandlers`, `ContextMenuPointerEvent`,
  `ContextMenuPressEvent`, `ContextMenuMoveEvent`, `ContextMenuKeyEvent`,
  `isContextMenuArmed`, `isContextMenuKey`, `composeContextMenuExtra`.
- `createCommandPaletteController(options: CommandPaletteControllerOptions):
CommandPaletteController` — the palette's open state, controlled or its own.
  `CommandPaletteSnapshot`, `isCommandPaletteArmed`, `commandPaletteCommands`
  (`CommandPaletteCommandsOptions`), `OPEN_PALETTE_COMMAND`.
- `createCommandList(): CommandListController` — the palette's query and
  highlighted row. `CommandListSnapshot`, `commandListView`
  (`CommandListView`), `commandListKeyAction` (`CommandListKeyAction`),
  `nextCommandIndex`, `runCommand`, `tabTrapTarget`.
- `tabStopItem(last, count, perLine, lines)` — the one item of a custom layout
  Tab stops at: the item focused last, or the first one drawn when a scroll has
  taken that one out of the window.

- `createMenuNavigation(): MenuNavigationController` — flat-menu keyboard
  navigation with disabled-item skipping and incremental typeahead.
  `MenuNavigationItem` and `MenuNavigationKey` describe its inputs;
  `MenuNavigationAction` requests focus or an Escape/Tab close. The controller
  leaves Enter/Space activation and native Tab traversal to the real control.

### Column and filter controllers

The rules behind the column menu and the filter panel, for a binding to wire
its own controls to.

- `createColumnLayoutController(defaultColumnLayout?): ColumnLayoutController`
  — the column layout store (`COLUMN_LAYOUT_STORE_OPTIONS`) plus the rename
  baselines a reset restores while the host echoes an accepted name. Call
  `configure(options: ColumnLayoutControllerOptions)` each render.
  `columnLayoutVisibleColumns(columns, state, options?)` derives the columns
  that render; `columnPinInsets(visibleColumns, state)` each pinned column's
  sticky inset.
- `writeStoredColumnLayout(storage, storageKey, next, fallback)` — save a
  layout, removing the entry when it equals the default; a failed write is
  swallowed.
- `COLUMN_DND_MIME`, `columnDragAllowed(target: ColumnDragTarget | null)`,
  `columnReorderKeyStep(key, rtl)` and
  `columnDragRowAttrs(drag: ColumnDragSource | null, overIndex, key, index):
ColumnDragRowAttrs` — the column-menu reorder: which drags start, which arrow
  moves a column in either writing direction, and the drop edge.
- `createColumnDragController(): ColumnDragController` — the column menu's
  drag in progress (`ColumnDragSnapshot`: the dragged column and the hovered
  index), fed the drag events a binding receives. `startColumnDrag`,
  `acceptColumnDrag`, `dropColumn` and `columnReorderKeyDown` are its steps
  on their own: they read any DOM-shaped event (`ColumnDragEvent` with its
  `ColumnDataTransfer`, `ColumnReorderKeyEvent`), a browser's or a
  framework's wrapper. `ColumnKeyAnnouncer` — the column's name, the labels and
  the live region, so an arrow key says where a column went or how wide it is.
  The main entry names it too, for `ColumnResizeHandleOptions`.
- `createColumnRenameEditor(options: ColumnRenameEditorOptions):
ColumnRenameEditor` — the inline rename form. `ColumnRenameEditorSnapshot`;
  `submit()` returns a `ColumnRenameSubmit`.
- `rangeFilterWidget(def, source, op)` with `initialRangeFilterOp(def, extra)`,
  `textFilterWidget(def, source, localOp, setLocalOp)` with
  `initialTextFilterOp(def, extra)`, and `booleanFilterWidget(def, source)` —
  the auto-built form's fields: `RangeFieldWidget` (`RangeOpArity`,
  `RangeOpLabelKeys`), `TextFieldWidget`, `BooleanFieldWidget`
  (`BooleanChoice`, `parseBooleanChoice`). `scalarFilterText`,
  `filterOpLabel`.
- `filterOpOptions(ops, labelKeys, labels)` — a field's operators as captioned
  choices — and `relativeTokenEditor(token, labels): RelativeTokenEditor` — a
  relative date's window, its count and the token each edit stores.
- `filterTreeSnapshot(tree)` records a filter tree as a `FilterTreeSnapshot`
  (its `FilterTreeSnapshotNode`s, each operand a `FilterOperandSnapshot` of
  `FilterOperandPrimitive` values or kept by identity), and
  `sameFilterTree(tree, snapshot)` says whether a tree a host passes still
  filters the same way, even after the host mutated it in place.
- `filterTreeConditionModel(condition, defs, registry, labels):
FilterTreeConditionModel` — one AND/OR builder row: its field and operator
  choices (`FilterTreeOption`) and its value editor
  (`filterTreeValueEditor`, `FilterTreeValueEditor`).
  `filterTreeEditorActions(tree, commit, first, registry):
FilterTreeEditorActions`, `filterTreeCombinatorOptions`,
  `filterTreeOpLabel`, `newFilterTreeCondition`, and
  `filterTreeChipLabel(condition, defs, labels, registry?)`, which reads
  operators through the same registry widget the builder does.
- `activeFilterChips(options: ActiveFilterChipsOptions)`,
  `chipValuesOf(extra, labels)`, `mergeFilterChips` and
  `resolveActiveFilterCount` — the chip strip and the filters count;
  `filterTreeConditionChips({ tree, defs, labels, registry, onRemove })` adds
  one chip per AND/OR-tree condition that filters, keyed by its path, and
  hands that path to `onRemove`.
- `checklistItems(def, source: ChecklistSource): ChecklistItems`,
  `searchChecklistItems(items, query)` and
  `checklistActions(def, source, visible): ChecklistActions` — the checklist
  filter. `checklistWindow(count, scrollTop, width): ChecklistWindow` and
  `checklistColumnsAcross(width)` window a long list,
  `checklistSlice(count, virtualize, scrollTop, width)` returns the window or
  the whole list, and `nextChecklistViewport(current, node)` reads a scroll
  without a new object when nothing moved;
  `CHECKLIST_VIRTUALIZE_AT`, `CHECKLIST_ITEM_HEIGHT`, `CHECKLIST_ITEM_WIDTH`,
  `CHECKLIST_OPTION_GAP`, `CHECKLIST_LIST_HEIGHT`.
- `headerFilterCellKind(def, registry): HeaderFilterCellKind` — the compact
  control a header filter cell draws, with `headerFilterSelectModel`
  (`HeaderFilterSelectModel`), `headerFilterMultiModel`
  (`HeaderFilterMultiModel`), `headerFilterBooleanOptions`,
  `headerFilterRangeModel` (`HeaderFilterRangeModel`) and
  `HeaderFilterOption`. `hasActiveHeaderFilter` says when a column's funnel
  lights, and `headerFilterLabel(def, labels)` is the funnel's accessible
  name, "Filters: Name".

### Row feature runtimes

Grouping, trees, row actions and cell navigation, for a binding to drive.

- `createGroupingPanelController(options: GroupingPanelControllerOptions):
GroupingPanelController` — the grouping panel's drag and keyboard state
  machine, its aggregate gates and announcements. `GroupingPanelSnapshot`,
  `GroupingDragEventLike`, `GroupingKeyEventLike`. The panel's layout reads
  `groupingDropPlan` (`GroupingDropPlan`), `GroupingDropHandlers`,
  `INERT_GROUPING_DROP_HANDLERS`, `deferGroupingDropToInner`,
  `groupingAvailableColumns`, `groupingColumnName`, `groupingOperationLabel`,
  `groupingAggregationOptions`, `focusAfterAggregationRemoval` and
  `aggregationRemovalFocusSelectors`.
- `groupingAggregationSource`, `groupingIgnoredWarning`,
  `groupingAggregates(options: GroupingAggregatesOptions):
GroupingAggregates`, `groupedRowModel(options: GroupedRowModelOptions):
GroupedRowModel`, `groupShowMoreRequest` (`GroupShowMoreRequest`),
  `groupedViewSource` and `groupingPanelAggregations` — the grouping runtime
  over a `GroupingRuntimeSource`. `advanceGroupPaging` and
  `createGroupPagingController(): GroupPagingController` page a group's
  rows; `groupCollapseActions(): GroupCollapseActions` expands and collapses.
- `createLazyChildrenController(options: LazyChildrenOptions):
LazyChildrenController` — a tree's children loaded on expand, with the node
  closed again when the load fails. `LazyChildrenSnapshot`.
  `treeExpansionActions` (`TreeExpansionActions`), `toggleTreeNode`,
  `closeFailedTreeNode` and
  `treeExportExpandedIds`.
- `rowPinActions`, `withRowPinActions`, `commitRowPin`,
  `rowPinningRequested`, `rowPinningBlockedWarning`, `rowPinningControl`,
  `rowPinningUrlSync` and `ROW_PIN_STORE_OPTIONS` — row pinning;
  `EMPTY_ROW_PIN_STATE`. `rowMutationActions` and `withRowMutationActions`
  add duplicate and delete (`MergedRowActions`).
  `dispatchRowMove`, `rowMoveView` and `rowReorderRuntimeOptions` dispatch a
  row reorder.
- `cellNavigationChannels(options: CellNavigationChannelsOptions)` — cell
  navigation's covered cells, and paste and fill recorded as one undo
  gesture. `reportedCellRange` and `cellRangeKey` report the selected range. The host's
  `validateRow`, `applyEdit` and `onValidationFail`, and each
  column's `validate` judge a paste or fill before it is written.
- `copyContextMenuSelection`, `copyContextMenuTargetCell` and
  `withContextMenuCellCopy` — the context menu's copy rules, with and
  without cell navigation (`ContextMenuCopyFocus`).
- `TableRuntime` and `TableRuntimeView` are named on the main entry too, since
  these runtimes take them.

### Panel, bar and effect models

- `handleFindBarKey` (`FindBarKeyEvent`, `FindBarKeyTarget`),
  `findMatchCountText`, `defaultFindMatchCount`, `isFindShortcut`,
  `createFindShortcutScope(options: FindShortcutScopeOptions):
FindShortcutScope`, `listenForFindShortcut(document, scope)`, `scrollCurrentMatchIntoView`,
  `FIND_CURRENT_MATCH_SELECTOR` and `findMatchRow` — the find bar's keys,
  count text, Ctrl/Cmd+F scope and scrolling to the current match.
- `parseChord` (`ParsedChord`), `chordMatches` (`ChordKeyEvent`),
  `chordHasCommandModifier`, `isTextEntryTarget` and
  `createShortcutHandler` (`ShortcutKeyEvent`) — keyboard shortcuts,
  `mod+k` included.
- `createBulkActionRunner(options: BulkActionRunnerOptions):
BulkActionRunnerController` (`BulkActionRunnerSnapshot`) and
  `bulkBarModel(selection: BulkBarSelection): BulkBarModel` — the bulk
  action runner and the "all matching" banner.
- `savedViewRowControls(input: SavedViewRowControlsInput)`
  (`SavedViewRowControlModel`, `SavedViewGlyph`, `SAVED_VIEW_GLYPH_PATHS`)
  and `createSavedViewRenameController(): SavedViewRenameController`
  (`SavedViewRenameSnapshot`) — a saved view's row controls.
- `savedViewsErrorText(error, labels): string | undefined` — the line a
  saved-views menu shows while the views carry an `error`.
- `forwardUrlAdapter(adapter, given)` — says that a binding's own URL adapter
  forwards to the host's, so a saved view finds the table on either;
  `givenUrlAdapter(adapter)` is the one it forwards to, or itself.
- `showsNothing(column, row): boolean` — whether a column's accessor leaves the
  cell of a row empty. `cellsDrawnOutside(columns)` says that the host draws
  these columns' cells in a slot or a template, so their accessors empty none.
- `exportProgressView` (`ExportProgressView`), `exportProgressHeading` and
  `focusExportTrigger` — the export progress panel.
- `statusBarItems(input: StatusBarItemsInput)` and `selectionStatParts` —
  the status bar and selection stats.
- `sidePanelModel` (`SidePanelModel`, `SidePanelModelPanel`,
  `SidePanelTabModel`), `sidePanelTabIndex`, `sidePanelTabId`,
  `handleSidePanelTabKey`, `handleSidePanelBodyKey` (`SidePanelKeyEvent`) and
  `DEFAULT_SIDE_PANEL_ID_PREFIX` — the side panel's tablist.
- `stickyToolbarStyle` (`StickyToolbarStyle`), `stickyHeaderOffset` and
  `measuredToolbarHeight` — the sticky toolbar rule. `shouldEscapeClose`
  and `isElementShowing` — the Escape-close rule. `isComposingKey` — whether a
  key belongs to an input method composing a word. `isFromPopup` — whether an
  event belongs to a popup opened from the element that hears it.
  `restoreFocusSoon` and `focusWasDropped` — restore-focus timing. `watchClickedOpener`
  (`ClickedOpener`) — the button a click pressed, so an overlay that opens
  with focus on the document can return focus there. `resolveDensity`,
  `requestDensityChange` and `DEFAULT_DENSITY` — density.
- `controlName(action, name)` — a control named with the thing it acts on,
  "Delete view: Overdue"; `editFieldName` — the same for a field of a row
  form. `focusAfterRemoval` (`FocusAfterRemovalInput`) — moves focus to the
  next control of its kind when the pressed one is gone.
  `keepPagerFocus(held)` — moves focus to the current page's button when the
  page button pressed is now disabled, as "next" is on the last page.
  `focusedElement(page?)` — the element that has the focus, inside shadow roots
  too; `focusedControl` — the same, when it can be given the focus back.
  `holdOpeningFocus(field)` — keeps the focus in a dialog's field while the dialog
  opens, until the reader's first key or press.
  `holdFocusThroughMove(held, root)` — keeps the focus and the selected text of a
  control while its row is taken out and put back in; call what it returns once
  the rows are drawn.
- `placeBeside(panel, trigger, dir, options?)` (`PlaceBesideOptions`) — puts a
  fixed panel under its trigger, or above it where the window has more room, at
  its full width and inside the window.
- `tableStateKey(id)` — a key for a state the table's own features publish, which
  ends at the table; `isTableState(id)` tells its id from that of a
  `featureStateKey`, which a nested table still reads.
- `ownElements(scope, selector)` — what a selector finds in one table, without
  the matches of a table nested in one of its rows; `tableRootOf(element)` — the
  root of the table an element hosts or stands in. `eventOrigin(event)` — where an
  event started, inside a shadow root too.
- `listenForShortcuts(node, shortcuts, onCommand, root?)` — a table's shortcuts on
  the page. With `root`, one table answers: the innermost around the focus.
- `createAllMatchingScope(): AllMatchingScope` — selection's "all matching"
  scope. `createHighlightStore(options: HighlightStoreOptions):
HighlightStore` (`HighlightSnapshot`, `highlightDuration`,
  `highlightCellKey`, `HIGHLIGHT_FADE_MS`, `HIGHLIGHT_STEADY_MS`) and
  `createChangedCellFlashStore(options: ChangedCellFlashOptions):
ChangedCellFlashStore` (`changedRowFields`, `patchTouchedKeys`,
  `CHANGED_CELL_FLASH_MS`) — row highlights and the changed-cell flash.
- `sparklineBars` (`SparklineBar`), `sparklinePoints` (`SparklinePoint`),
  `sparklineLinePath`, `sparklineAreaPath`, `sparklineSortValue`,
  `SPARKLINE_DEFAULT_WIDTH` and `SPARKLINE_DEFAULT_HEIGHT` — sparkline
  geometry. `NESTED_TABLE_DEFAULT_LABEL` and `nestedTableLabel` — nested
  table defaults.
- On `@adapttable/core/pivot`:
  `pivotTableLayout` (`PivotTableLayout`, `PivotLeafColumnLayout`),
  `pivotLeafColumnKey`, `pivotLeafGroup`, `pivotRowCaption`,
  `pivotLeafColumns` (`PivotLeafColumn`),
  `pivotRowIndentStyle` and `PIVOT_ROW_INDENT` lay out a pivot table;
  `pivotPanelZones` (`PivotZoneModel`, `PivotZoneEntry`), `pivotZoneLabel`,
  `pivotMeasureAggName` and `PIVOT_AGGREGATIONS` model its panel.
  `followPivotField(step, usable)`, on `@adapttable/core/binding`, keeps the
  focus on a field the panel moves.

### `@adapttable/core/binding` — the Chrome model

`@adapttable/core/binding` is internal to AdaptTable packages: the framework
bindings, the AI packages, the server and the CLI build on it, and its names
may change in any minor release. A table imports from its framework binding
or from `@adapttable/core`. The main entry of `@adapttable/core` serves only
the names a table reaches for, and the editing, pivot, formula, grouping,
stream and selection names come from their own entries
(`@adapttable/core/editing`, `/pivot`, `/formula`, `/grouping`, `/stream`,
`/selection`); the machinery a binding uses, and helpers no
table, guide or example reaches for, are on this entry.

`@adapttable/core/window` holds what only a windowed body runs: the row, line
and column arithmetic, row measuring and print observation. It is internal too,
and ships as one file with its dependencies inside, so a binding that loads its
window on demand keeps that code out of a plain table's first load. It also
names the types its functions take and return. `VirtualizeFeature` is what
`coreVirtualize` returns.

A binding also finds here what its hooks share with every other binding: the
state shapes they return (`SelectionState`, `GridFocusState`,
`ChecklistWindowState`, `TreeExpansionState`, `RowPinningState`, the URL-state
results and the rest), the feature-state keys `DENSITY_STATE`
(`DensityFeatureState`) and `ROW_REORDER`, `resolveColumnDefaults`
(`ResolvableColumn`) and `resolveColumnHeaders` for a column's declarative
defaults, `columnPathText` for a data-path value as cell text, and
`toggledItem(items, item)` — the list with an item added or taken out — and
`sameItems` — whether two lists hold the same items by identity, so a table
engine does not rebuild for an inline array — with `retainItems`, which keeps the previous list while its
items are unchanged — and `isRecord`, whether a value is a plain record.
Source refresh shares `sourceViewKey` /
`SourceViewKeyInput` and `cachedSnapshot` / `CachedSnapshot`; a composed grouping feature carries its evaluator through
`withFrontendRowModel` / `frontendRowModelOf`; `virtualItemMeta` copies the
virtualizer fields a row keeps; and `approvalValueText` /
`approvalArgumentPairs` / `ApprovalArgumentPair` turn an approval review's
values and arguments into readable text, with `approvalProposalText` writing
one proposed change as its review line. `rowMoveMenuProps` (reading a `RowMoveMenuSource`) builds a row's
move menu and the confirmation its pending move waits for. `KitEnvironment` / `withKitEnvironment` merge what a
kit read from its UI library — direction, locale, labels, density — under the
table's own props; every binding re-exports them.

- `chromeColumnPlan` (`ChromeColumnPlan`) — the columns a desktop table draws,
  with selection, expansion and action lanes.
- `ChromeBodySlot`, `ChromeRowSlot`, `ChromeGroupSlot`, `ChromeGroupEntry`,
  `ChromeExtraSlot`, `ChromeVirtualPadSlot` — the body as slots a binding
  renders in order.
- `tableAttributes`, `headerRowAttributes`, `headerCellAttributes`,
  `sortButtonAttributes`, `rowAttributes`, `cellAttributes`,
  `searchInputAttributes` — the prop getters, with `data-adapttable-part` names.
  `ChromeSortState`, `ChromeCellSizing`, `columnAriaSort`, `columnTextAlign`,
  `sortLevelOf`, `sortIndexOf`, `singleSort` (the sort when it is by one
  column) and `nextSortLevels` (the sort after a header click).
- `commitSearchOnBlur` — commits a debounced search box's pending term once
  the box loses focus, so the next control acts on the typed term; returns a
  function that disarms it.
- `desktopChromeMetrics`, `desktopHasPinned`, `desktopScrollBoxStyle`
  (`DesktopScrollBoxStyle`), `desktopBodyPinStyle` (`DesktopBodyPinStyle`),
  `desktopHeadCellGeometry` (`DesktopHeadCellGeometry`), `desktopEdgeHeadPin`,
  `desktopPinSignature`, `DESKTOP_RESIZE_HANDLE_STYLE` — desktop layout and
  pinning geometry.
- `readRailWidths` (`MeasuredRailWidths`), `observeRailWidths` — the rendered
  widths of the expand, reorder, selection and actions rails, read from the
  header (and kept current as they resize, appear or go), so
  `desktopChromeMetrics({ measured })` places pinned columns and rails
  (`RailInsets`) exactly past them.
- `observeScrollBoxWidth` reports the inner width of the scroll box around a
  table's header, and again as it changes; `fittedPinOffset(columns,
pinOffset, widths, boxWidth)` cuts a pin lookup to that box, standing down
  the end pins and then the start pins that would cover each other or leave
  no room for a scrolling column. `SCROLLED_CELL_STYLE` isolates an unpinned
  cell's content beneath the pinned ones.
- `pivotTableParts` (`PivotTableParts`, `PivotLeafColumn`) — a pivot as the
  leaf columns, rows, row key and footer row a table's props take; a binding
  adds the row-header column it draws.
- `numberCellText` is a number as a cell paints it, a negative one opening
  with a left-to-right mark so it reads minus first in a right-to-left
  table; `cellPaintText` applies it to any painted value and falls back to
  `columnPathText`.
- `columnValue(column, row)` is the value a custom cell receives: what the
  accessor returns, or the row's own value for a column that names only its
  `key`. `storedValue(column, row)` is that second value alone, `undefined`
  for a column with an accessor of its own.
- `paginationControlOf` builds the `PaginationControl` a host-drawn pager
  reads: the page, the page count, the page size and its options, and the
  actions that move them. `pagesInAll` — every page the rows fill, for "Page 2 of
  28" beside a cursor source's shorter list of buttons.
- `observeTablePrint` expands a windowed body and its scroll container for browser print, then restores the window and reading position.
- `desktopRowMeasureRef`, `desktopDetailMeasureRef`, `measureRowDetailAsPair`,
  `measureWindowScrollMargin`, `documentOffsetTop`, `virtualListElement`,
  `sourceWindowStart` — measuring rows and the scroll window for
  virtualization.
- `entryKeys`, `extraRowCoveredSlots` — row keys and the slots an extra row
  covers.
- `LiveFeatureHost` / `createFeatureHost` / `disposeFeatureHost` /
  `EMPTY_FEATURE_HOST` / `FeatureSetup` — the host that runs composed
  features. `SlotFill`, `slotFillsOf`, `drawnSlotFills`, `OrderedContribution`,
  `orderedContributions` — how features fill slots, in order: by the
  feature's `rank`, then feature id.
- The slot contract: every position a kit fills, with the id and `single`
  flag each binding shares — `STATUS_BAR`, `FIND_BAR`, `BULK_BAR`
  (`BulkBarSlotProps`), `EDITABLE_CELL`, `GRID_FOCUS_ANNOUNCER`
  (`GridFocusAnnouncerSlotProps`), `TOOLBAR_EXTRAS`
  (`ToolbarEntrySlotProps`: the labels and class map), the `*_LIVE` keys and the
  rest — and the props each kit control receives. Props that carry rendered
  content take the binding's node as `TNode`, and key, drag and style types
  are parameters too. A binding re-types a neutral key with its own props;
  the id stays core's. The feature-state keys that go with them
  include `FILTER_ENGINE` and `GROUPING_PANEL_STATE`.
- Glyphs as data: `IconDescriptor` is an `<svg>`'s attributes and its
  `IconShape` list, which each binding draws with its own renderer.
  `FILTERS_ICON`, `SEARCH_ICON`, `expandChevronIcon` (turned for open and
  RTL), `GRIP_ICON`, `eyeIcon`, `PIN_ICON`; the assistant's
  `ASSISTANT_AVATAR_ICON`, `PERSON_AVATAR_ICON`, `ASSISTANT_SETTINGS_ICON`,
  `ASSISTANT_CLOSE_ICON`, `ASSISTANT_SEND_ICON`, `ASSISTANT_STOP_ICON`,
  `ASSISTANT_EXAMPLES_ICON`, `ASSISTANT_UNDO_ICON`, `ASSISTANT_ACTIONS_ICON`,
  `assistantMicIcon`, `assistantKindIcon` and `assistantReceiptIcon`, over
  the per-kind `ASSISTANT_KIND_PATHS` and `ASSISTANT_KIND_HUES`.
- Motion and paint rules: `OVERLAY_MOTION`, `MOUNT_STAGGER` (the entrance
  stagger's selector, step, duration, easing and keyframes), and the cell rules — `cellHighlightKind` (current
  match over match over selection) and `cellHighlightStyle`, which merges it
  into a kit's cell style, with `CURRENT_MATCH_CELL_STYLE`,
  `MATCHED_CELL_STYLE` and `SELECTED_CELL_OUTLINE`, and `mergedCellStyle`
  (`MergedCellStyle`).

#### Chrome orchestration

Every binding assembles a table the same way; these are the decisions it
shares, so a new binding calls them rather than re-deriving them.

- **Shared by the bindings.** `createFillsKeeper` / `SlotFillMap` (one slot map
  while its drawings are the same), `warnUnappliedColumnLayout` (the development
  notice for a layout no feature applies), `missingFeature`
  (`MissingFeatureUse`: the notice for options whose feature is not composed,
  called inside `devWarn`), `rowReorderDropCellStyle` (a dragged
  row's drop edge on its cells), `ASSISTANT_LAUNCHER_MARK_STYLE` and
  `ASSISTANT_LAUNCHER_WAITING_STYLE`. `isDangerColor(color)` says whether an
  action's `color` names a destructive one (`"danger"`, `"red"` or `"error"`);
  each binding's `/adapter` entry has it too.
- **Feature patch layer.** `applyTableFeatures` merges each feature's `apply`
  patch into the table's props: later features win, `assembly` is merged one
  level deep, host props win, and a second call is a no-op.
  `mergeFeaturePatches`, `overlayFeatureOptions` (a table's defined options
  over its features' patches, with the features' strings as `featureLabels`),
  `getAppliedFeatures` and `rememberAppliedFeatures` are its parts. `FeaturePatch`, `PatchFeature`, `CoreFeature`,
  `CoreFeatureRegistrar`, `CoreRowFeatureRegistrar` and `VirtualizeInput` are
  the types. Each built-in factory's id and option normalization is its own export, named `core` plus the factory: `coreFeature`, `coreCellSpan`, `coreExtraRows`, `corePinnedSummaryRows`, `coreRowAppearance`, `coreColumnMenu`, `coreResizableColumns`, `coreColumnGroups`, `coreCollapsibleColumnGroups`, `coreCommandPalette`, `coreContextMenu`, `coreSidePanel`, `coreBulkActions`, `coreFilterTypes`, `coreHeaderFilters`, `coreSavedViews`, `corePrint`, `coreStatusBar`, `coreUndoRedoButtons`, `coreCards`, `coreSearch`, `coreUrlState` (`UrlStateOptions`), `coreMultiSort`, `coreFitColumns`, `coreColumnSelectionCheckbox`, `coreCellNavigation`, `coreDensityChooser`, `coreEditHistory`, `coreEditing`, `coreRowEditing`, `coreBatchEditing`, `coreDirtyIndicators`, `coreExportCsv`, `coreFilters`, `coreFindInTable`, `coreFullscreen`, `coreGrouping`, `coreGroupingPanel`, `coreRowActions`, `coreRowDetail`, `coreNestedTable`, `coreRowPinning`, `coreSelection` (`SelectionFeatureOptions`), `coreSelectionStats`, `coreTree`, `coreVirtualize`. They are separate functions so a table bundles only the features it uses; a binding spreads one and adds what it draws.
- **Standard preset.** `standardFeatureList` (`CoreStandardFeatureFactories`,
  `CoreStandardFeatureOptions`) builds the preset's members in order from the
  binding's own factories: the column-layout family, the other fixed members,
  then each configured member, filters as the filtering family.
- **Feature families.** `editingFamilyList` (`CoreEditingFamilyFactories`),
  `filteringFamilyList` (`CoreFilteringFamilyFactories`) and
  `columnLayoutFamilyList` (`CoreColumnLayoutFamilyFactories`) list a
  family's members from the binding's factories. A `features` list takes a
  family as one entry (`FeatureListEntry`); `flattenFeatures` puts each
  family's members in its place and returns a list without families as
  itself.
- **Shell pipeline.** A feature brings its stage under a `liveStageKey`
  (`LiveStageKey`, `LiveStageDependencies`) that names the values it reads,
  the one it writes and its walk (`LiveStagePhase`: `"chrome"` before the body
  is laid out, `"live"` after); `liveStagesOf(features, phase)` collects one
  walk's stages and `orderLiveStages` (`LiveStage`) runs each after the stages
  it reads from. `TableRuntimePublisher` stages each render
  (`stage(chrome, actions, channels)`: the host's `RuntimeActions`, and the
  `RuntimeChannels` the features published apart from the chrome) and builds the runtime
  view on its first read (`view`), keeping it until the next render; rendered
  rows (`visibleRows`) are read without the view. It projects through
  `tableRuntimeView`, `renderedRowsOf`, `readableRowLabel`,
  `liveColumnLayout` and `livePinning` (`RuntimeChromeInput`,
  `RuntimeColumn`). `cellNavigationInput`, `gridRowCount`, `exportPageOnly`,
  build the live stages' inputs; `viewControlsToolbarProps`,
  `undoRedoToolbarProps` (`UndoRedoToolbarProps`) and `printToolbarProps`
  build a toolbar control's props from its feature's state.
  `overlayChromeExtras(shell, base, channels)` lays the finished chrome and
  the features' published channels onto the shell, keeping `base` as its
  chrome. `finishShellLive`, `overlayChromeExtras` and
  `finishShellBody` (`PipelineShell`, `OverlayChrome`, `ShellBodyInput`)
  finish the shell.
- **Table chrome state.** `chromeBodyRegion` (`ChromeBodyRegion`),
  `chromeEmptyVariant`, `chromeEmptyUnderHeader` (whether the header stays
  over a "no results" view, for the filters in it), `chromeIsRefreshing`,
  `chromeShowFooter`,
  `clearChromeFilters`, `clearSearchAndFilters` (the no-results view's clear,
  which takes the search too), `selectionObserverIds`, `rowReorderEnablement`,
  `groupingPanelState`, `chromeFeatureNotices` (`ChromeFeatureNoticesInput`),
  `featureNoticesAttribute`, `applyFeatureNoticesAttribute`,
  `FilterTriggerToggleState`, `scrollResetKeys` and
  `sortedColumnName` — what the frame shows before a kit draws it.
  `announcedSortLevels(columns, levels)` — the sort levels read out: those on a
  column the table has.
  `tableTopScrollDelta(top, offset, gap)` says how far a change scrolls the
  page back so the table sits `gap` below the sticky chrome, or nothing when
  its top is in view.
  `cardSetSize(source, windowStart)` counts the dataset. Use
  `cardPositionAttributes(setSize, rowIndex, partial)` to give a card its
  one-based position and dataset size when the list shows a slice.
- **Desktop assembly.** `desktopRowWiring` (`DesktopRowWiringContext`,
  `DesktopRowWiringArgs`, `DesktopRowWiringModel`, `WiringReorder`,
  `DesktopRowPinPart`) and `desktopRowDomProps` wire one row;
  `desktopRowWiringEqual` over `DESKTOP_ROW_WIRING_KEYS` is its memo policy.
  `desktopBodySlots` (`DesktopBodySlotsInput`) orders the body: summaries top,
  pinned top, the top spacer, the rows with their extras, the bottom spacer,
  pinned bottom, summaries bottom. `desktopFlatBodySlots` is the
  same for a table without grouping, and loads no grouped rows' code. `desktopStickyPlan` (`DesktopStickyPlan`),
  `desktopPinEdges`, `desktopHeadCellStyle`, `desktopEdgeHeadStyle`,
  `desktopEdgeBodyStyle` and `desktopTableStyle` are the sticky, pin and
  min-width rules. `desktopHeaderLeaf` (`DesktopHeaderLeafContext`,
  `LeafColumn`, `LeafSortProps`), `columnHeaderControllerFor`,
  `sortLevelOf` and `absoluteColumnIndex` assemble a header cell.
- **Body windows.** `chromeRenderModel` (`ChromeRenderModel`,
  `ChromeRenderModelInput`) and `SummaryCellsCache` build what the body
  renders. `isBodyEligible`, `virtualizeIgnoredOnPage`,
  `estimateBodyItemSize`, `bodySentinelCount`, `bodyCanLoadMore`,
  `fetchNextBodyPage`, `watchBoxEnd`, `pinnedScrollRows`, `hasLoadedChildren`,
  `bodyWindowKind` (`BodyWindowKind`, `BodyChrome`; `WindowableBody` is the
  part of it that decides the window),
  `resolveBodyVirtualization`, `withSourceIndices` and `rowScrollTarget` plan
  which window is armed. `windowByDefault` (`WindowDefaultInput`,
  `WindowBinding`, `WindowLayout`, `WindowThresholds`,
  `WINDOW_ROW_THRESHOLDS`) is the measured count a table uses when the host
  has not chosen, and `explicitWindowChoice` (`WindowFeatureChoice`) reads
  that choice. `firstWindow` (`FIRST_WINDOW_VIEWPORT_PX`) is the first
  screenful a table draws while its window loads, and `drawnItemSize` reads
  how tall the rows or cards already on the page are. `WindowVirtualizer`, `asSizeEstimator`,
  `pendingListSize`, `materializeWindowRows`, `rowWindow`, `keyedWindow` and
  `EndReachedLatch` are the window math over any virtualizer.
- **The card grid.** A card list fits as many equal cards on a line as its own
  width allows. `cardListStyle(tree)` is the list element's style:
  `CARD_GRID_STYLE` (`CARD_GRID_COLUMNS`, cards of at least
  `CARD_MIN_WIDTH_REM`), or `CARD_COLUMN_STYLE` for a tree, one card to a line.
  A card takes `CARD_CELL_STYLE`; what is not a card (a group heading, a spacer,
  an open card, the summary) takes `FULL_LINE_STYLE`; a card that must begin a
  line takes `LINE_START_STYLE`. Kits get these from their binding's `/adapter`
  entry. `readCardGrid` reads how many cards the browser put on a line and the
  space between lines (`CardGrid`, `ONE_CARD_PER_LINE`, `sameCardGrid`), and
  `observeCardGrid` tells when that changes.
- **Card lines.** A windowed card list counts lines. `planCardLines` turns the
  list's entries (`CardLineItem`) into lines (`CardLine`); `cardLineOf`,
  `cardLineItems` and `lastCardLineItem` go between an entry and its line;
  `cardLineEstimate` and `cardLineOverscan` are the window's sizes in lines; and
  `cardLineWindow` and `cardRowWindow` turn the lines in view back into entries
  and rows. `cardLineMark` (`CardLineMark`, `CARD_LINE_ATTRIBUTE`) and
  `cardLineMeasure` measure a line by its first card.
  `preparedBodyEntries(rows, tree?)` reuses flat `BodyRowEntry` items or maps
  the visible entries of a tree into the body order.
  `readColumnViewport` and `columnWindowPlan` (`WindowedColumn`, `ColumnViewport`,
  `ColumnWindowPlan`) window the columns, and a `ColumnSpacerSide` names the
  side of the window a spacer cell holds open; `RowPairMeasureController`
  measures a row with its open detail panel, and
  `trimItemSizes(sizes, count, keyAt)` drops the sizes a virtualizer keeps for
  rows that left. `shownItemSize(size, element, virtualizer)` is the size to
  record for a measured item: in a list that is not shown, as in a closed tab, an
  item keeps the size it had or its estimate. `MeasuringVirtualizer` is what it
  reads of the virtualizer.
  `columnScrollTarget({ columns, columnKey, viewport, widths, pinnedKeys,
leadingWidth, trailingWidth })` returns a logical scroll offset that reveals
  an unpinned column in the space left by pinned columns and reserved controls,
  or `undefined` when no movement is needed. `columnWindowPlan` accepts
  `pinnedSides` and the same leading/trailing control widths to keep its
  mounted column window aligned with that usable viewport.
- `rowPositions(rows, getRowId)` — where each row id first appears in a row
  array, shared by everything that reads the same array with the same id
  reader. `RowPositions.find(id)` answers `undefined` for a row that is not
  there; of two rows that share an id, the first one wins.

### The builder tier

`@adapttable/react/adapter` publishes what the eight React kits are made of, for
anyone wiring a ninth ([build an adapter](./building-an-adapter.md)). App code rarely reaches for these; each is here because
an adapter or a plugin genuinely needs it.

| Name                                                                                                                                     | What it is                                                                                                                                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useTableEngine(options)`                                                                                                                | Subscribe a React tree to one `TableEngine`. Two calls are two isolated tables.                                                                                                    |
| `revisionToken(revisions)`                                                                                                               | Collapse the four revision counters into one comparable string.                                                                                                                    |
| `engineSearchText(row)` / `cellSortValue` / `resolveColumnPath`                                                                          | The engine's default searchable text, its sort-value resolution, and a column's `i18n` path.                                                                                       |
| `FeatureRegistration` / `NeutralFeatureHost` / `currentFeatureHost()` / `runWithFeatureHost`                                             | How a feature registers with the host, and the ambient host a registration runs against.                                                                                           |
| `collectFeatureNotices(input)` / `CollectFeatureNoticesInput` / `FeatureNoticeLabels`                                                    | The notices a table raises when a feature is asked for something it cannot do; each message comes from the resolved labels.                                                        |
| `groupedEntriesForStrategy(options)` / `GroupedEntriesForStrategyOptions` / `groupingComputationKind` / `GroupingComputationKind`        | Which grouping computation a view needs, and the entries it produces.                                                                                                              |
| `groupingDragKey` / `moveGroupingKey` / `moveGroupingKeyBy` / `removeGroupingKey` / `hasGroupingColumnDrag` / `GROUPING_COLUMN_DND_MIME` | Reordering the grouping panel's keys by pointer or keyboard.                                                                                                                       |
| `EMPTY_COLUMN_LAYOUT` / `applyColumnOrder` / `applyColumnNames` / `declaredColumnLayout` / `declaredColumnName`                          | The column-layout value and the pure functions that move it.                                                                                                                       |
| `MIN_COLUMN_WIDTH` / `MAX_COLUMN_WIDTH` / `FALLBACK_PIN_WIDTH`                                                                           | Resize clamps, and the width a pin assumes when a column declares none.                                                                                                            |
| `responsiveColumns(...)` / `ResponsiveColumns` / `ResponsiveFit`                                                                         | Which columns survive at a given width, and what had to be dropped.                                                                                                                |
| `flattenColumns` / `resolveNeutralColumnHeaders` / `columnLetter`                                                                        | Flatten a grouped column tree, resolve neutral headers, and the spreadsheet letter for an index.                                                                                   |
| `resolveAssembly(...)`                                                                                                                   | The desktop table assembly a kit renders from.                                                                                                                                     |
| `readEditableCellValue` / `stepEditableCell`                                                                                             | Read the value under an editable cell, and step the editor to the next one.                                                                                                        |
| `contextMenuItems(...)` / `ContextMenuModelOptions`                                                                                      | The context-menu model, before a kit draws it.                                                                                                                                     |
| `RowPinLookup` / `RowReorderDigest`                                                                                                      | Pin membership by row id, and the memo digest a reorder compares.                                                                                                                  |
| `FilterEngine` / `FILTER_ENGINE_IMPL` / `FILTER_PREFIX` / `withFilterType` / `isEmptyFilterValue` / `applyFilterExtends`                 | The filter engine behind the declarative filters, its param prefix, and the helpers that extend it.                                                                                |
| `applyQuerySupport` / `applyGroupLeafSelection` / `appendByKey`                                                                          | Narrow a query to what an endpoint supports, apply a leaf selection, append keyed entries.                                                                                         |
| `DEFAULT_ROW_SIZE_PX` / `MOBILE_BREAKPOINT_PX` / `VIRTUAL_OVERSCAN` / `MAX_LIMIT`                                                        | The row-height estimate, the mobile breakpoint, the virtualizer overscan, and the page-size ceiling.                                                                               |
| `CssProperties` / `ElementRef` / `isRtlElement` / `isBrowser` / `safeLocalStorage` / `safeSheetName` / `resetDevWarnings`                | Style and environment helpers: a style object, a ref that may be a callback, direction, environment probes, a spreadsheet-safe sheet name, and the dev-warning reset a test calls. |
| `reportFailure`                                                                                                                          | Logs a failure the table recovers from by itself, such as a locale whose labels did not load, with the error that caused it, in every build.                                       |
| `AgentHttpError` / `openAiToolNameMap` / `FakeSocket`                                                                                    | The HTTP bridge's structured failure, the reversible OpenAI tool-name map, and the in-memory socket the realtime tests drive.                                                      |

### Utilities

- `useTableVirtualization(options): TableVirtualization` — headless row/card
  windowing: page scroll by default, element scroll inside a `maxHeight` box.
- `useInfiniteScroll(options)` — IntersectionObserver sentinel ref that
  auto-loads the next page in infinite mode.
- `useScrollToTableTop(options)` — sticky-chrome-aware scroll restoration.
- `useDebounce(value, ms)`, `useMediaQuery(query)`, `useIsMobile()`,
  `usePrefersReducedMotion()`, `useColorScheme(preference)`.

- `useExportHandler(handler, labels)` — binds the Export button: makes a
  host-handled export single-flight and reports `exportBusy`, with its caption
  and announcements from the resolved labels. From `@adapttable/react/adapter`.

Building blocks for columns, rows and queries:

- `computedColumn({ key, deps, value, format })` — a derived column, cached per row,
  consistent across display, sorting, filtering and export. See
  [columns](./columns.md).
- `aggregate(spec, options)` — builds the `summaryRow` / `groupAggregates`
  mapper. See [row grouping](./row-grouping.md).
- `applyRowPatches(rows, patches, getRowId, options)` with `insertRow` /
  `updateRow` / `upsertRow` / `removeRow` / `rekeyRow` (`RekeyPatch`) — apply
  changes without a refetch, preserving row identity. An update keeps the id;
  `rekeyRow` changes it, and an id another row holds throws
  `RowIdConflictError`. `RowPatchOptions.rekeyUpdates` reads id-changing
  updates as rekeys. `applyRowPatchesWithLog` returns the `RowPatchLog` /
  `RowPatchEvent`s (a rekeyed row's update carries `from`); `rowRekeys(log)`
  is the old-to-new id map; `rowPatchLog` reads the log `applyRowPatches`
  attaches (spreading the array drops it). See [realtime](./realtime.md#row-identity).
- `tableQueryKey(query, options)` / `tableQueryBaseKey(query, options)` —
  stable cache keys for TanStack Query or SWR. See
  [data tiers](./data-tiers.md).

**Headless cell editing.** `useCellEditing` is the state machine (one active
cell, a draft string, the Enter/Escape/Tab flow) and returns
`CellEditingState`; `EditableCellGate` / `EditableCellGateProps` is the
activation wrapper every adapter renders, with `EditableCellControls` /
`EditableCellActivateControlProps` / `EditableCellConflictButtonProps` on
the main entry for the kit activate control and conflict / undo buttons. The
adapter entry names those three contracts `EditableCellSlots`,
`EditableCellActivateProps` and `EditableCellButtonProps`. A commit arrives as
`CellEditCommit` and the active address as `CellEditTarget`. The keyboard
vocabulary is `CellEditKeyAction` / `CellEditKeyOutcome` /
`CellEditNavigation`. A custom editor receives `EditableCellController` /
`EditableCellEditorCtrl` and an `EditableCellMode`; `EditableCellEditing` is
the bundle adapters get from the chrome. `MultiSelectEditorChrome` /
`MultiSelectEditorChromeProps` is the multi-select editor for kits whose select
holds one value — a named group of the kit's own checkboxes, filled through
`MultiSelectEditorSlots` / `MultiSelectEditorCheckboxProps`. `CellEditor` / `CellEditorOption`
describe the column's `editor` descriptor, resolved by `resolveCellEditor` and
`normalizeEditorOptions`, with drafts parsed by `parseCellEditValue`. Beyond
text, number and select it names `boolean`, `date`, `datetime`, `time` and
`multi-select`: `editorInputType` maps one to its input's `type`,
`isBooleanEditor` / `isSelectEditor` / `isMultiSelectEditor` tell them apart,
`booleanDraft` / `isDraftChecked` and `formatMultiDraft` / `readMultiDraft`
(joined by `MULTI_SEPARATOR`) are the draft shapes those two hold, and
`commitBooleanDraft` / `multiDraftFromSelect` from `@adapttable/react/adapter`
are the draft helpers the kits use for those two. Each adapter draws the
checkbox and multi-select with its own controls. A ninth kind,
`{ type: "custom", render }`, is a host's own component:
`CustomCellEditorRender` is the callback and `CustomCellEditorCtrl` what it
receives (`draft`, `setDraft`, `commit`, `cancel`, `onKeyDown`, `onBlur`,
`focusRef`, plus the validation trio), with `isCustomEditor` telling it apart.
A cell whose value moved under the draft also carries
`CustomCellEditorConflict` — the incoming value and the two ways out of it —
so an editor can put the choice inside its own surface; the table draws its
notice either way, in cell, row and batch editing alike.
`EditableColumnLike` is the minimal column shape editing reads, and
`isCellEditable` / `hasEditableColumns` are the two predicates the chrome uses.
`warnEditableWithoutWriter` says in development that a table's `editable` columns
have no handler for a new value: an edit, paste or fill handler is one.

**A save the reader can see.** `onCellEdit` may return a promise;
`useCellSaveState(options)` (`UseCellSaveStateOptions` in, `CellSaveState` out)
tracks it, exposing a `CellSaveStatus` per cell and a `FailedCellSave<TRow>` —
the previous row, the attempted value and the message — for one that rejected.
`onEditRollback` puts the row back and `formatEditError` words the failure;
`labels.undoEdit` names the control the failed cell offers.
`useEditValidation(options)` (`UseEditValidationOptions` in, `EditValidationState`
out) is the headless validation behind it: `validateRow` checks the row an edit
would produce, and `applyEdit` builds that row.

**Editing a row as one unit.** `rowEditing` + `onRowEdit` change the commit unit
from a cell to a row: `useRowEditing(options)` (`UseRowEditingOptions` in,
`RowEditingState` out, holding `RowEditDrafts`) opens every editable field
together and hands the host one patch of what changed. `RowEditCell` (`RowEditCellProps`) and `rowEditControls`
(`RowEditControlsOptions` in, `RowEditControls` out) stay on
`@adapttable/react/adapter`. Each adapter mounts `RowEditActions`
(`RowEditActionsProps`) over `RowEditActionsChrome` /
`RowEditActionsChromeProps` / `RowEditActionsSlots` / `RowEditButtonProps`;
`labels.editRow` and `labels.saveRow` name them, as accessible names over each
kit's own pencil, check and cross; `rowEditIcons` (`RowEditIcons`) replaces a
glyph with your own node, or `false` to show the label as text. A row action
marked `editsRow`
becomes that trigger instead: `resolveRowEditTrigger(actions, rowEditing, row, rowId)`
(`RowEditTrigger` out) wires it to the row's form and reports whether the
built-in control still draws itself. An incoming row under an open form asks the
same question a cell does, of every field that moved: `useEditConflict` finds
them through `reconcileRow` (`ReconcileLiveRowEdit` in) and `isRowConflict` —
and across a batch through `reconcileBatch` (`ReconcileLiveBatchEdit` in),
`CellConflictAsk` is what one field's notice needs and `EditConflictChange`
names each field that moved,
and `rowEditConflict` (`RowEditConflict` out) tells the row's controls an
answer is outstanding.

**Changing many rows at once.** `batchEditing` + `onBatchEdit` hold every change
until one save: `useBatchEditing(options)` (`UseBatchEditingOptions` in,
`BatchEditingState` out) counts pending ROWS, marks changed cells, and produces
the `BatchRowEdit<TRow>[]` — `{ row, rowId, patch }` — the host receives in a
single call. `BatchEditCell` (`BatchEditCellProps`) renders a field per editable
cell. Each adapter mounts `BatchEditBar` (`BatchEditBarProps`) over
`BatchEditBarChrome` / `BatchEditBarChromeProps` / `BatchEditBarSlots` /
`BatchEditButtonProps`; `labels.pendingRows`, `labels.saveAll` and
`labels.cancelAll` name them.

**Lifecycle events.** `onEditStart`, `onEditCancel`, `onEditCommit`,
`onValidationFail` and `onEditError` observe a commit; they never own it. The
shared payload is `EditEvent<TRow>` (`row`, `rowId`, `columnKey`, `value`,
`previousValue`, `unit` of `EditUnit` `"cell" \| "row" \| "batch"`, optional
`error`). `EditEventHandler<TRow>` is the callback shape and `EditLifecycle<TRow>`
the five together. `useCellEditing` accepts `UseCellEditingOptions` for start
and cancel; a throw from any handler is swallowed so analytics cannot rewind a
commit. The same events fire on a mobile card — the commit unit does not change
with the layout.

**Live-update conflicts.** A refetch or a websocket that changes the row under
an open editor is a conflict, not a discard. `onEditConflict` (`EditConflictHandler<TRow>`)
receives an `EditConflict<TRow>` (`row`, `previous`, `rowId`, `columnKey`,
`draft`, `incomingValue`, `previousValue`) and may return `"keep"` or `"take"`
(`EditConflictChoice`); returning nothing defers to `editConflictPolicy`
(`EditConflictPolicy`, default `"ask"`). `"ask"` surfaces Keep mine / Take
theirs on the same channel validation already owns (`aria-describedby`,
`data-conflict`). `rowVersion` makes any version change a conflict, not only the
edited column. `useEditConflict` (`EditConflictState` in, `ReconcileLiveEdit` the
inspect input) is the headless state; `liveRowChanged` is the comparison.
`labels.editConflict`, `labels.keepMine`, `labels.takeTheirs` and
`labels.theirsValue` name the notice — `theirsValue` is the incoming cell
so Take theirs is a choice, not a blind swap.
The same notice appears on a mobile card.

**Adding, duplicating and deleting rows.** `rowActions(actions?, handlers?)`
takes the host's row actions and `RowMutationHandlers`. `onAddRow` puts an Add
control in the toolbar; `onDuplicateRow` and `onDeleteRow` put icon-only
Duplicate row and Delete row on every row, after the host's own actions, under
the keys `DUPLICATE_ROW_ACTION_KEY` and `DELETE_ROW_ACTION_KEY`. The labels are
the tooltip and accessible name. A delete confirms first unless
`confirmDeleteRow: false`. `useRowMutations(options)` (`UseRowMutationsOptions`
in, `RowMutationsState` out, taking the `RowMutationHandlers`) is the state
behind them; `labels.addRow`, `labels.duplicateRow`, `labels.deleteRow` and
`labels.deleteRowConfirm` name them, and `labels.rowActionsMenu` names the
3-dot trigger when `rowActionsLayout="menu"`. The table stores nothing — a new
row arrives through the source like any other. See [row actions](./row-actions.md).

**Dirty marks.** `dirtyIndicators` turns them on;
`useDirtyCells(options)` (`UseDirtyCellsOptions` in, `DirtyCellState` out) holds
which cells hold an unconfirmed change, with `isDirty` / `isRowDirty`, a `count`,
and `confirm` / `confirmRow` / `confirmAll` for a host that settles its own state.
`rowIsDirty(editing, rowId)` from `@adapttable/react/adapter` is what a row reads.
`cellFlashAttr` / `rowFlashSignature` are the same door for `data-flash`.

**Validation gates the commit.** A column's `validate` (`CellValidator`) judges
one value; the table's `validateRow` (`RowValidator`) judges the row an edit
would produce, with `applyEdit` saying how the edit lands on it.
`EditValidationState` carries what the table knows — which cells hold a
message, which are still checking — and reaches a kit through the editing
controller; `ValidationTarget` names the cell a check is about and
`ValidationCheckResult` is what one returned.
`resolveCommitValue(options)` is the row, column and parsed value a validator
sees before the host does. `editorValidationProps(ctrl)` from
`@adapttable/react/adapter` is the `aria-invalid` / `aria-describedby` /
`aria-busy` a kit's editor spreads, and `editorBusyProps(ctrl)` is just the busy
flag for a kit whose own input owns the other two. `stopEditKeys(event)` keeps
Enter, Escape and Tab inside the open editor: all three mean something to the
grid as well, and the editor is where the user is typing.
See [cell editing](./cell-editing.md).

**The grouped row model.** `buildGroupedFlatModel` turns rows into the flat
`GroupedFlatEntry` list adapters render (a group header or a leaf row);
`GroupAggregatesFn` is the per-group mapper, `groupValueKey` buckets a value,
`formatGroupLabel(value, blankLabel)` renders its header text,
`groupSelectionState` gives a group checkbox its tri-state over the group's
leaf ids, `branchSelection` (`BranchSelection`) does the same for a parent of a
tree and says which rows its checkbox ticks, `groupRowLayout` places a group header's cells so each subtotal sits
under the column it totals (`GroupRowLayout` in, `GroupRowCell`s out) while
`groupAggregateEntries` lists just the numbers for a mobile card,
`windowGroupedEntries` slices the model to virtual window indices,
and `useGroupCollapse` / `GroupCollapseState` hold which groups are collapsed.
See [row grouping](./row-grouping.md).

**The export pipeline, stage by stage.** `resolveExportCsv` normalizes the
`exportCsv()` feature configuration, `exportableColumns` drops the synthetic actions column,
`resolveExportColumns` applies a column scope (`ExportColumnScope`),
`buildTableCsv` renders the text (`RowsToCsvOptions` controls delimiter, BOM
and formula escaping), and `makeExportCsvHandler` wires the lot to the toolbar
button. `ExportRowScope` names the row scopes — including `"range"`, the
highlighted cell rectangle — `ExportContext` carries the selection, full column
set and range those scopes need, `ExportInfo` is what the lifecycle hooks
receive. Handing an export to a backend sends an `ExportRequest`, whose
`ExportQuery` carries the view's search, flat and nested filters, primary and
multi-sort, and grouping — with
`page` and `limit` undefined for `scope: "all"`, so "everything" cannot be
answered with one page. `onExportAll` instead receives an `ExportAllQuery`:
the page-free search, flat and nested filters, primary and multi-sort,
grouping, visible/requested column keys, format, and filename. Its
`ExportAllControls` carries an `AbortSignal` plus optional progress and message
setters; `ExportAllResult` is `{ url }` or empty.

`FetchAllExport` is the opt-in that lets the table page a server source itself,
capped at `EXPORT_FETCH_ALL_MAX_ROWS` (50,000) unless `maxRows` says otherwise;
`fetchAllExportRows` performs that unchanged browser walk. `ExportHandlerState`
is what `useExportHandler` returns — the click handler, `exportBusy`, an
`ExportStatus`, `ExportProgressState`, and the text `ExportAnnouncer` reads
out. `ExportProgressChrome` (configured by `ExportProgressChromeProps`) maps
that shared state into an adapter's required `ExportProgressSlots`;
`ExportProgressSurfaceSlotProps`,
`ExportProgressAction`, and `ExportProgressDownload` type the kit-owned
surface. Terminal states expose `onDismiss` / a Dismiss action; busy work
keeps Cancel only. `LiveRegion` (with `LiveRegionProps`) is the polite region underneath
it and `GridFocusAnnouncer`'s, and `ExportAnnouncerProps` types the announcer
itself. See [browser and server-built exports](./exporting.md).

**Lean live stubs.** A ninth adapter that mounts chrome by hand still has to
hand the table a find/grid/export/history object when those features are
off. `DISABLED_FIND`, `DISABLED_EXPORT`, `disabledHistory` and
`windowedTableAria` are the inert shapes the shell already uses — so the
adapter root never imports the hooks.

**High contrast.** The table adds its high-contrast rules to one stylesheet
per page, so Windows High Contrast and `prefers-contrast: more` keep focus,
selection, dirty cells, validation and find hits visible as outlines. The
base rules load with every table; a feature carries the rules for what it
draws in its `contrast` field (a `ContrastRules` block: its CSS and a rank
that fixes its place in the sheet), and a host plugin can carry its own the
same way. A binding hands the composed features to `ensureForcedColorsStyles`
from `@adapttable/core/binding`. See [accessibility](./accessibility.md).

**Status announcements.** Sorting, filtering and paging rewrite the body with
nothing a screen reader can perceive, so the table says what changed through one
polite region. `useDataTableShell` returns the message as `statusAnnouncement`
and adapters render it with `TableStatusAnnouncer` (`TableStatusAnnouncerProps`)
beside their table, so the region is in the DOM before it has anything to say.
Custom markup composes the message itself with `useTableStatusAnnouncement`
(`TableStatusAnnouncementOptions` in — the row set, the page window and the
sorted column). The sort sentence comes from the `sortedBy` and `sortingCleared`
labels; the counts reuse `showing`, `pageOf` and `noResults`, so what a user
hears matches what the footer shows. See
[accessibility](./accessibility.md).

**File formats.** An `ExportWriter` turns an `ExportWriteContext` — an
`ExportTable` of values resolved once by `buildExportTable`, plus the filename —
into an `ExportPayload`, which `downloadExportFile` hands to the browser. A
writer may also offer `buildAsync`, which the table's export prefers: the
Excel writer's deflates the worksheet where the browser has
`CompressionStream`, and `build` stays the synchronous, stored answer.
`csvWriter` is the built-in one, and `matrixToCsv` writes CSV from values a
caller assembled itself. `exportButtonLabel` gives the button a caption naming
the format it produces — `labels.exportCsv` for CSV, `labels.exportFile(format)`
for anything else. `@adapttable/core/xlsx`
adds `xlsxWriter` for real spreadsheets — typed numbers, booleans and dates,
basic styling, group/tree outline and aggregate rows, no new dependency, and
a separate entry so a CSV export never ships it — with `buildTableXlsx`
underneath for building a workbook by hand. An `ExportTable` may carry
`rowMeta` (`ExportRowMeta`, `ExportRowRole`) and `widths` when the view is
grouped or a tree; a flat table omits them. `buildTableXlsx` accepts that
view as `ExportViewEntry` rows — group headers, leaves and aggregates —
so a host building a workbook by hand can pass the same shape the table
does. `viewFromGroupedEntries` and `viewFromTreeEntries` build that view
from the grouping or tree model, `filterExportView` drops groups a scope
emptied, `exportViewFromChrome` picks which model is showing, and
`summaryExportValues` turns a `summaryRow` into file values. See
[customization](./customization.md#spreadsheet-xlsx-export).

**Writers that load on demand.** A `DeferredExportWriter` names its format at
once and loads its builder on the first export: `load()` resolves the
`ExportWriter`, shares a load in flight and tries again after one that
failed, and `preload()` starts the load when the browser is idle. The
`writer` option takes either (`ExportWriterOption`); `isDeferredExportWriter`
tells them apart. `deferredExportWriter(extension, loader)` builds one, and
`deferredXlsxWriter` / `deferredPdfWriter` are core's Excel and PDF writers
loaded that way — the bindings' `exportXlsx` and `exportPdf` features use
them and start the preload once the table is mounted. A load that fails is a
failed export: no download, no `onAfterExport`, and the next export loads
again.

**PDF export and print layout.** `@adapttable/core/pdf` adds `pdfWriter` for
the export button and `buildTablePdf` for a host assembling rows by hand.
Print is a different verb: `openPrintLayout` (an `ExportTable`) and
`printTable` (rows and columns) load `buildPrintDocument` into a hidden
iframe. `buildPrintTableHtml` is the `<table>` alone; `printStyles` is the
stylesheet. `PrintLayoutOptions` / `PdfWriterOptions` / `PrintPageSize` /
`PrintPageBreak` configure title, direction, paper and how groups meet a
page boundary. Both option types take `font` — a
TrueType file as bytes — which the PDF writer subsets and embeds so the
download draws Arabic, CJK or any script the built-in face cannot; Arabic
is shaped into its contextual forms and reordered right to left. See
[PDF export and print layout](./export-pdf.md).

**Sparkline columns.** `@adapttable/react/sparkline` adds `Sparkline` /
`sparklineColumn` so a cell can draw a bar, line or area chart without a
chart library and without pulling the mark into the base bundle.
`SparklineProps` / `SparklineKind` / `SparklineColumnSpec` type the
surface. `finiteSparklineValues` drops non-finite points, `sparklineSummary`
is the default accessible label, and `sparklineExportValue` writes the
series as text so CSV and xlsx never get an SVG. See
[sparkline columns](./sparkline.md).

**Row patches.** `RowPatch` is the union applied by `applyRowPatches`, with
`InsertPatch`, `UpdatePatch`, `UpsertPatch` and `RemovePatch` as its members.
`applyRowPatchesWithLog` returns a `RowPatchLog` of `RowPatchEvent`s;
`rowPatchLog` reads the log attached to the result array (a spread copy
drops it). The result is the kind of array that went in: ordinary for ordinary
rows, `readonly` for rows held read-only. **Incremental re-evaluation.** `createIncrementalView` builds
an `IncrementalView` from an `IncrementalViewConfig`; `applyRowPatchesToView`
and `applyRowPatchLogToView` re-run search, filters, sort, grouping and
aggregates for touched rows only. `configureIncrementalView` merges
grouping / summary extras without walking the set when only those
changed. A program that never groups imports
`@adapttable/core/incremental-flat` instead: `createFlatIncrementalView`
builds a `FlatIncrementalView` from a `FlatIncrementalConfig` that has no
`groupBy`, `summaryRow` or `aggregateSpec`, `configureFlatIncrementalView`
changes the filter or sort, and `applyFlatRowPatches` /
`applyFlatRowPatchLog` continue it from a `FlatRowPatch` list or a
`FlatRowPatchLog`. `FlatRowPatchOptions` reads an id-changing update as a
rekey. `incrementalViewOf` / `attachIncrementalView` link a derived
array to the snapshot (`incrementalViewConfig` reads it back);
`incrementalSearchText` is the default projector.

**Live row patches.** `useRowPatchStream` from `@adapttable/react/stream`
(`UseRowPatchStreamOptions` in, `RowPatchStreamState` out) binds a
WebSocket or SSE endpoint to the rows a host owns: frames become ordinary
row patches and go back through the host's own setter.
`openRowPatchStream` (`OpenRowPatchStreamOptions`, `RowPatchStreamHandle`,
`RowPatchStreamReconnect`) is the connector without React, over a
`StreamSocket` / `StreamSocketEvent` a host can supply itself.
`parseRowPatchFrame` reads the table's patch shape as JSON and drops
anything malformed; `STREAMED_ROW_PATCHES` is how a frame's patches are
applied, reading an id-changing update as a rekey, and `rowPatchUpdater`
builds the `RowPatchUpdater` that `onPatch` receives. `RowPatchStreamStatus` is what the connection is
doing, with `isStreamLive` and `isStreamSettled` as the two questions
worth asking. `useChangedCellFlash` (`UseChangedCellFlashOptions` in,
`ChangedCellFlashState` out) tracks the cells a patch just changed so
the host can pass `isCellFlashing` — a pulse, not a locate-the-row
highlight, and never against `prefers-reduced-motion`. See
[realtime](./realtime.md).

**Row reordering.** `rowReorder(handler, options)` from
`@adapttable/<kit>/row-reorder` arms flat, grouped, and tree reorder.
`RowReorderHandler` is an ordinal write: dataset positions for a flat source,
sibling positions for grouped/tree rows. `RowReorderOptions` adds
`movePolicy` (`RowMovePolicy`: `"auto" | "confirm" | "never"`),
`onGroupMove` (`RowGroupMoveHandler`), `onTreeMove`
(`RowTreeMoveHandler`), and async `confirmMove` (`RowMoveConfirmHandler`).
Requests are `RowMoveRequest`; group destinations use `RowGroupRef` /
`RowGroupLevel`, and tree destinations use `RowTreeParentRef`.
`treeMoveCreatesCycle` guards re-parenting and `rowDropPosition` resolves the
`RowDropPosition` before/inside/after pointer zone. `RowReorderDecision` is the
headless seam's reorder/move/reject result.

`ROW_REORDER` is the `FeatureStateKey` its provider publishes under, so custom
chrome reads `RowReorderState` (`TableRowReorderState` from the main entry)
with `useFeatureState(ROW_REORDER)`. `hostConfirmPending` is the inert-controls
flag while a host-owned `confirmMove` is outstanding.
`applyRowReorder`, `datasetIndex`, `useRowReorder`,
`rowReorderSignature`, `rowReorderDropStyle`, `REORDER_COLUMN_KEY`,
`REORDER_COLUMN_WIDTH`, and `ROW_DND_MIME` are the headless primitives.
`RowReorderState.hover` carries the drop edge under a drag as it moves: a row
reads `hover.dropAt(rowId, index)` and applies it with `withRowDropTarget`, so
a drag redraws the rows it crosses rather than the table.
Nested move menus use `RowMoveMenuModel` / `RowMoveTarget`; the adapter seam is
`RowMoveMenuSlotProps`, `RowMoveMenuItemProps`, and
`RowMoveConfirmationProps`. Each adapter mounts
`RowReorderHandle` / `RowReorderHandleProps` and
`RowReorderButtons` / `RowReorderButtonsProps` over
`RowReorderHandleChrome` / `RowReorderHandleChromeProps` /
`RowReorderHandleSlots` / `RowReorderHandleSlotProps` and
`RowReorderButtonsChrome` / `RowReorderButtonsChromeProps` /
`RowReorderButtonsSlots` / `RowReorderMoveButtonProps`.
`RowReorderAnnouncer` stays on `@adapttable/react/adapter`. Move-menu,
confirmation, success, policy, sort, and cycle labels extend
`RowReorderLabels` / `TableLabels`. See
[row reordering](./row-reordering.md).

**Row and column spanning.** `getCellSpan` / `ColumnDef.colSpan` / `ColumnDef.rowSpan` produce a per-row `TableBodyCell` list (`BodyCell` on the adapter entry) through `buildBodyCells`, `cellsForRow`, `coveredAddressSet`, `rowSpanSignature`, `spanningArmed`, `bodyCellsHaveRowSpan` and `cellSpanMark`. `cellSpanAppearance` (`"merged"` / `"plain"`) is how the origin cell is painted. Arrow keys skip a covered cell; CSV writes the origin once. Types: `GetCellSpan`, `GetCellSpanArgs`, `CellSpanRequest`, `CellSpanAppearance`, `TableBodyCell`. See [row and column spanning](./row-spanning.md).

**Full-width and separator rows.** `extraRows` is a list of `ExtraRow` (`kind: "separator" | "fullWidth"`, `beforeRowId`, `render`); the spliced main-entry shape is `TableExtraEntry` (`ExtraEntry` on the adapter entry). A named extra (`beforeRowId`) stays a full-width row in front of that person through reorder and pin; when a Team span would paint through it, `EXTRA_OVER_SPAN_STYLE` sits the extra on top of that column. `insertExtraRows` / `insertExtrasBeforeRows` / `extraRowsForSection` / `isExtraEntry` / `extraRowsArmed` / `EXTRA_ROW_PARTS` are the kit helpers. Label: `rowSeparator`. See [full-width and separator rows](./full-width-rows.md).

**Row styling and heights.** `rowStyle` / `rowHeight` resolve through `resolveRowStyle` / `resolveRowHeight`. Height wins over `style.height`. `rowStyleSignature` is the memo digest; `rowStyleArmed` is whether either hook was passed; `estimateFromRowHeight` is the virtualizer estimator. Types: `RowStyle`, `RowHeight`. See [row styling and heights](./row-styling.md).

**Row pinning.** `pinnedRowIds` / `onPinnedRowIdsChange` take a `RowPinState` (`{ top, bottom }` of `RowPinSide`). `applyRowPin(state, rowId, side)` is the in-memory helper; `partitionPinnedRows` splits a list into top / scroll / bottom; `EMPTY_ROW_PIN_STATE` is the empty lists. `useRowPinning` returns `RowPinningState`; `rowPinSignature` is the memo digest. Action keys: `PIN_TOP_ACTION_KEY`, `PIN_BOTTOM_ACTION_KEY`, `UNPIN_ROW_ACTION_KEY`. URL: `useRowPinningUrlState` (`UseRowPinningUrlStateOptions` / `UseRowPinningUrlStateResult`) writes `rowPin=id:top,id:bottom`. Labels: `pinToTop`, `pinToBottom`, `unpinRow` (`RowPinLabels`). `rowSourceIndex(entry)` is the dataset index when pinning remapped the window. From `@adapttable/react/adapter`: `pinnedRowStickyStyle` / `pinnedRowCellStyle`, `pinnedRowPart` / `pinnedRowSticky`, `orderedCardEntries`, `useOffsetHeight`, `PINNED_TOP_PART` / `PINNED_BOTTOM_PART`. See [row pinning](./row-pinning.md).

**Pinned summary rows.** `pinnedSummaryRows({ top, bottom })` (`PinnedRows`) sticks host-owned objects outside the row model — sort, filter, grouping, pagination and selection never see them, so they coexist with grouped and tree tables. Identities are `pinnedSummaryRowId(side, index)` (`PINNED_SUMMARY_KEY_PREFIX` + `:side:index`); `PinnedSummaryEntry` / `isPinnedSummaryRowId` / `pinnedSummarySideFromId` / `pinnedSummaryEntries` / `allPinnedSummaryEntries` / `resolvePinnedRows` / `EMPTY_PINNED_ROWS` are the helpers. Parts: `PINNED_SUMMARY_TOP_PART` / `PINNED_SUMMARY_BOTTOM_PART` via `pinnedSummaryPart`. Labels: `pinnedSummaryRow`, `pinnedSummaryTop`, `pinnedSummaryBottom`. Not URL or Saved Views — the objects are host data. See [pinned summary rows](./pinned-summary-rows.md).

**Filter internals.** `FILTER_TYPES` lists the built-in types and
`FILTER_TYPE_OPS` the operators each one offers (a `FilterTypeOps`: its `ops`
and its `defaultOp`), `filterLabel`
resolves a filter's caption, `filterStateKeys` names the URL keys one filter
owns, `hasActiveHeaderFilter` says whether any of them holds a value worth
marking the column with — a cleared text field leaves `""` and a cleared
multi-select leaves `[]`, and neither is a filter — `FilterRuntime` is what
`buildFilterRuntime` returns, and
`ResolvedFilterOptions` is what `useFilterOptions` resolves.
`isDeclarativeFilters` tells the array form from JSX. A form reads its values
through `FilterFormSource` with `listFilterValues` and `scalarFilterText`.
Count filters: `COUNT_OPERATORS` / `COUNT_OPERATOR_SYMBOL` / `CountOperator`,
state via `countFilterExtra` / `countFilterStateFromExtra` / `CountFilterState`
/ `isCountFilterComplete` / `clearCountFilterExtra` /
`sanitizeCountFilterParams`, and a chip label from `countFilterChipLabel`.
Range widgets: `useRangeFilterWidget` / `RangeWidgetState` /
`RangeFieldWidget` / `RangeOp` / `RangeOpArity` / `RANGE_SUFFIXES` /
`RANGE_OPS` / `RANGE_OP_LABEL_KEYS` / `RangeOpLabelKeys` /
`writeRangeFilter`. Operator registry: `TEXT_OPS` /
`NUMBER_OPS` / `DATE_OPS` / `TEXT_OP_LABEL_KEYS` / `NUMBER_OP_LABEL_KEYS` /
`DATE_OP_LABEL_KEYS` / `FilterOp` / `TextOp` / `NumberOp` / `DateOp` /
`FILTER_OP_SUFFIX` / `filterOpKey` / `isFilterOpKey` /
`isValuelessFilterOp` / `isListFilterOp` / `isBetweenFilterOp` /
`parseTextOp` / `parseNumberOp` / `parseDateOp` /
`readFilterOp` / `parseListOperand` / `parseNumberList` / `isEmptyRowValue` /
`formatFilterChip` / `filterOpLabel` / `useTextFilterWidget` /
`TextFieldWidget` / `useBooleanFilterWidget` / `BooleanFieldWidget` /
`BooleanChoice` / `parseBooleanChoice` / `coerceBooleanValue`.
Relative dates: `RELATIVE_NAMED` / `RELATIVE_PRESETS` /
`RELATIVE_PRESET_LABEL_KEYS` / `RelativeDateToken` / `RelativeDateRange` /
`RelativePreset` / `parseRelativeToken` / `isRelativeDateToken` /
`countedRelativeToken` / `splitRelativeToken` / `joinRelativeToken` /
`relativeTokenLabel` / `resolveRelativeRange`.
AND/OR trees: `FILTER_TREE_PARAM` / `FILTER_TREE_VERSION` /
`parseFilterTree` / `serializeFilterTree` / `isActiveFilterTree` /
`evaluateFilterTree` / `conditionToExtra` /
`isFilterTreeConditionSet` / `settledFilterTree` — a condition still waiting
for a value filters nothing: it gets no chip, is not counted, is left out of
evaluation and is not sent to a server. `parseStrictFilterTree` (on
`@adapttable/core/query`) reads a tree the way a server must: `undefined`
unless every node is a well-formed group or condition, where
`parseFilterTree` drops the malformed node and keeps the rest. Mutations:
`emptyFilterTree` / `addFilterTreeCondition` / `addFilterTreeGroup` /
`removeFilterTreeNode` / `replaceFilterTreeNode` /
`setFilterTreeCombinator` / `walkFilterTreeConditions` /
`FilterTreeNode`. Builder (on each adapter): `FilterTreeBuilder` /
`FilterTreeBuilderProps`. Layout (on `@adapttable/react/adapter`):
`FilterTreeChrome` / `FilterTreeChromeProps` / `FilterTreeClassNames` /
`FilterTreeSlots` / `FilterTreeSelectProps` / `FilterTreeInputProps` /
`FilterTreeButtonProps` / `FilterTreeDisclosureProps` / `FilterTreeOption`.
Chips:
`useFilterTreeChips` / `UseFilterTreeChipsOptions` /
`filterTreeChipLabel`. Checklist (on each adapter): `ChecklistFilter` /
`ChecklistFilterProps`. Layout (on `@adapttable/react/adapter`):
`ChecklistChrome` / `ChecklistChromeProps` / `ChecklistClassNames` /
`ChecklistSlots` / `ChecklistSearchProps` / `ChecklistButtonProps` /
`ChecklistCheckboxProps`. Headless: `useChecklistFilter` /
`ChecklistFilterState` / `collectChecklistValues` / `ChecklistValue` /
`CHECKLIST_VIRTUALIZE_AT` / `CHECKLIST_ITEM_HEIGHT` /
`CHECKLIST_LIST_HEIGHT`. Header row (on each adapter): `FilterHeaderRow` /
`FilterHeaderControl` / `FilterHeaderRowProps` / `FilterHeaderControlProps`
(`closeOnSelect`).
Layout (on `@adapttable/react/adapter`): `FilterHeaderChrome` /
`FilterHeaderControlChrome` / `FilterHeaderChromeProps` /
`FilterHeaderControlChromeProps` / `FilterHeaderClassNames` /
`FilterHeaderSlots` / `FilterHeaderSearchProps` / `FilterHeaderSelectProps`
/ `FilterHeaderRangeProps` / `FilterHeaderMultiProps` / `FilterHeaderOption`.
Helpers: `filterDefForColumn` / `headerFilterStickTop` /
`resolveFilterMode` / `toolbarShowsFilters` / `FilterChromeMode`. Facets: `computeFilterFacets` /
`rowsExcludingFilter` / `FacetMap` / `FacetCounts`. The tree is a `QueryFilterGroup` of
`QueryCondition`s (`isFilterGroup` narrows a child). See
[filtering](./filtering.md).

**Keyboard cell navigation.** `useGridFocus(options)` is the focus grid —
`UseGridFocusOptions` in, `GridFocusState` out (`getGridProps`,
`getCellPropsAt`, `getRowPropsAt`, `getColumnHeaderProps`, `selectColumn`,
`focusCell`, `announcement`, `enabled`), and
composing `cellNavigation()` wires it for you. The move arithmetic is separate
and pure: `moveGridFocus(from, move, bounds)` over a `GridCell` and
`GridBounds`, with `GridFocusMove` naming the intents and
`gridFocusMoveForKey(press, dir)` maps a `GridKeyPress` to one (applying the
RTL swap). `sameGridCell` compares addresses. `GRID_CELL_ATTR` /
`gridCellAttr(cell)` are the `data-grid-cell` attribute focus uses to find a
cell in the DOM. `GridFocusAnnouncer` / `GridFocusAnnouncerProps` render the
live region and come from `@adapttable/react/adapter`.
`contextMenuCopyTarget(gridFocus, target)` returns a `ContextMenuCopyTarget`
saying what a context-menu Copy should take — the clicked cell, or the
selection it landed inside — resolving the address through
`gridFocus.cellAt(rowId, columnKey)` so the sort, filter, page and virtual
window are all followed. See [cell navigation](./cell-navigation.md).

**The column-selection checkbox.** `columnSelectionCheckbox` adds a checkbox to
every column header that selects that column — the touch and screen-reader path
into the same state Ctrl/Cmd+click reaches. `GridFocusState` resolves it:
`columnCheckbox` is true when the option and `cellNavigation` both are,
`isColumnSelected(col)` answers whether the selection is exactly that column,
and `toggleColumn(col)` selects it or clears. The control is core chrome with a
kit checkbox in it — `ColumnSelectCheckboxChrome` /
`ColumnSelectCheckboxChromeProps` / `ColumnSelectCheckboxProps` /
`ColumnSelectSlots` from `@adapttable/react/adapter`, with
`columnSelectLabel(label, column)` composing `labels.selectColumn` and the
column's name. See [cell navigation](./cell-navigation.md).

**Cell range selection.** Shift with a movement key or a shift-click extends a
rectangle from its anchor. `CellRange` is the pair of corners and
`CellRangeBounds` the sorted edges; `cellRangeBounds` sorts a range dragged up
or left, `isInCellRange` tests membership, `cellRangeSize` multiplies rather
than enumerating, `extendCellRange` moves the head while keeping the anchor,
`singleCellRange` / `isSingleCell` cover the one-cell case, and
`cellRangeIndices` lists the rows and columns for an exporter. See
[cell navigation](./cell-navigation.md).

**Clipboard.** `clipboardRangeText(options)` turns the selected rectangle into
the tab-separated text a spreadsheet reads (`ClipboardRangeOptions` in), and
`writeClipboardText` puts it on the clipboard, answering whether it landed
rather than throwing. Coming back the other way, `readClipboardText` returns the
clipboard's text or `null` when the browser refuses it, `parseClipboardTable`
parses tab-separated text into a grid of raw strings (quoted tabs and newlines
intact), and `pasteRangeEdits(options)` maps that grid onto a range
(`PasteRangeOptions` in) as `CellEdit` values — one per cell, already through
the column's `parseValue` or its editor's own parse, ready for the same handler an inline edit uses. `cellPasteHandler(options)`
resolves who receives them — `onCellPaste` when given, otherwise `onCellEdit`
one cell at a time, `undefined` when the table takes no edits at all
(`CellPasteHandlerOptions` in). On `<DataTable>` they are `cellNavigation({ onPaste, onCut })`. See [cell navigation](./cell-navigation.md).

**Fill handle.** `fillDirection(source, to)` says which way a drag from the
selection's corner is filling (`FillDirection`, or `null` inside the selection),
`fillTargetRange(source, to)` is the rectangle it would cover — what the preview
highlights — and `fillRangeEdits(options)` turns the gesture into `CellEdit`
values (`FillRangeOptions` in), continuing an arithmetic series when the source
is one and repeating otherwise. `cellFillHandler(options)` resolves the
recipient (`CellFillHandlerOptions`), and `batchEditHandler(batch, onCellEdit)`
is the rule both it and `cellPasteHandler` follow. Adapters export their
kit-owned `FillHandle` and render it over `FillHandleChrome` /
`FillHandleChromeProps` / `FillHandleSlots` / `FillHandleSlotProps` from
`@adapttable/react/adapter`; on `<DataTable>` it is `cellNavigation({ onFill })`. See
[cell navigation](./cell-navigation.md).

**Undo and redo.** `useEditHistory(options)` remembers gestures and replays
them through `onCellEdit` (`UseEditHistoryOptions` in, `EditHistoryState` out —
`undo`, `redo`, `canUndo`, `canRedo`, `clear`, `record`), with
`EditHistoryEntry` the recorded pair. `useTableEditHistory(props)` is the
table-level wiring — it takes the `editHistory` prop
(`TableEditHistoryProps`) and returns the history plus the commit channel that
records each inline edit as a one-cell gesture. `asGesture(apply, record)` wraps
a cell-edit handler as one undo entry. `asBatchGesture(apply, record)` does the
same for `onBatchEdit`, so one save is one undo; `editHistory()` records a
`rowEditing()` save the same way. `readCellValue(row, column)` reads a
cell's current value in the type an edit commits — what an undo puts back. Compose `editHistory()` to
arm it; `editHistory({ depth, onChange })` (`EditHistoryOptions`) hands a host
an `EditHistoryHandle` — `undo`, `redo`, `canUndo`, `canRedo`, `clear`.
`editing(commit, { onDirtyChange })` reports `DirtyEdits` (`count`, `confirm`,
`confirmRow`, `confirmAll`), and `cellNavigation({ onRangeChange })`
(`CellNavigationOptions`) the selected `CellRange`, each on mount and on
change. See [cell editing](./cell-editing.md).

**Server-side grouping.** A source that declares `supports.grouping` receives
`query.groupBy` (the keys, outermost first) and, with `supports.aggregates`,
`query.aggregates` from `useQuerySource`'s `aggregates` option. It answers with
`QueryGroupRow` values — `value`, `count`, optional `aggregates`, `groups` and
`rows` — on the source's `groups` field (`QueryGroupsPage` types a whole page),
and `serverGroupEntries(options)` (`ServerGroupEntriesOptions`) lays them out as
the same entries local grouping produces. `groupLeafCount(entry)` is the count a
header shows: the server's when it grouped, the rows in hand otherwise. See
[row grouping](./row-grouping.md).

**Column sizing.** A `ColumnDef` takes `width`, `minWidth`, `maxWidth` and
`flex`; composing `fitColumns()` makes the columns share the container.
`columnFlexShares(options)` computes each flexible column's percentage
(`ColumnSizingOptions`), `columnSizeStyle(column, shares, userWidth)` is the
style a cell carries — dragged width first, then the column's own, then its
share — and `fittedTableStyle(fitColumns)` is what the `<table>` needs for
percentages to mean anything. See
[column management](./column-management.md).

**Column auto-sizing.** `measureColumnWidth(root, key)` returns the width a
column needs for its widest rendered cell — measured from the DOM by the
`data-column-key` every cell carries — and `autoSizeColumns(root, keys,
setWidth)` sizes a whole set, returning how many it could measure. A cell that
already fits is not grown again on a later click. A resize handle sizes its
own column on double-click, and the column menu's action calls
`shell.autoSizeColumns`. See [column management](./column-management.md).

**Column virtualization.** `useColumnWindow(options)` windows the horizontal
axis (`UseColumnWindowOptions` in, `ColumnWindow` out — the columns to render
and the `paddingStart` / `paddingEnd` that hold the rest open), and
`ColumnSpacer` / `ColumnSpacerProps` from `@adapttable/react/adapter` render one
of those spacers.
The render model swaps the windowed columns in, so an adapter maps over
`model.columns` the same way and renders `model.columnSpacers` either side. Compose
`virtualize({ virtualizeColumns: true })` to arm it. See
[virtualization](./virtualization.md).

**Virtualized row detail.** `useRowPairMeasurer(virtualizer, enabled)` returns
`RowPairMeasurer` — `row(index)` and `detail(index)` ref callbacks — which
report a row and its open panel as one height through the virtualizer's
`resizeItem` (`ResizableVirtualizer`). It is what lets `renderRowDetail` and
`virtualize` be used together; adapters take it as `measureRowPair` in place of
`measureElement` when the table can expand rows. See
[virtualization](./virtualization.md).

**Row grouping.** `groupBy` takes a key or an ordered list; `parseGroupBy(value)`
turns any of its forms (`GroupByInput`) into the key list and `formatGroupBy`
back into the URL's list param, each key percent-encoded so a key may hold a comma.
The source and the view state hold the keys as a list.
`groupingPanel(groupBy?, extras?)` from each kit's `/grouping-panel` subpath
adds the interactive strip and still accepts every `GroupingExtras` option.
It publishes `GroupingPanelState`: ordered `groupBy`, the `aggregations`
model every surface reads, drag/drop and keyboard bindings, `add` / `remove`
/ `moveBy`, and `setAggregateOperation` / `addAggregate` / `removeAggregate`
/ `restoreAggregateDefaults`. A column's `aggregatable` (`false` / `true` /
`{ default?, operations }`) is the one offer the panel, the column menu, a
URL and a request all resolve. `GroupAggregateOverride` is a built-in name, a
host operation id, or `"none"`; `GroupAggregateOverrides` maps those session
choices by column. `serializeGroupAggregateOverrides` /
`parseGroupAggregateOverrides` encode both the column key and the operation
id (`encodeURIComponent`, split on the first `:`), so custom ids with
colons, commas, percents or Unicode round-trip. `serializeAggregationDerivedKey`
is the cache key for the effective set. Built-in `budget:sum` URLs
stay compatible. `withGroupAggregateOverrides` layers them over a developer
`groupAggregates` mapper and refuses a disallowed id at execution, while
`withQueryAggregateOverrides` does the same for server `query.aggregates`.
`queryAggregateOps` reads those requested functions back as the operations a
column is told about — `TableSource.groupAggregations`, which
`useQuerySource` and `useServerData` publish as of the response being drawn —
`useQuerySource` from the query's `dataUpdatedAt` read against its request,
`useServerData` from the `responseKey` a host echoes back, without which a
request it cannot place is reported as unknown. The developer's original
`aggregates` option is published separately as `queryAggregates`, so Restore
defaults never treats the current response as the initial query. An absent
key preserves the host request; `"none"` removes it only while
`readerControlAllowed` is true. `TableSource.honorsAggregates` is false when
a server groups but drops `query.aggregates`, which hides the aggregation
controls rather than letting them mutate unused local state. A column's
`formatAggregate` says how the result reads, taking the value and an
`AggregateFormatContext` — the column key, and the operation where the table
knows it. It is applied where the cell is drawn: `groupRowLayout` and
`groupAggregateEntries` take the group's `GroupAggregateOps` and hand each
cell through it, and `groupAggregateNode` does one cell for a kit that lays
out its own group rows.

Adapter authors bind the `GROUPING_PANEL` slot with
`createAdapterGroupingPanelFeature(AdapterGroupingPanelComponents)`.
`GroupingPanelChrome` takes `GroupingPanelChromeProps` /
`GroupingPanelSlotProps` and a `GroupingPanelSlots` object whose required
pieces receive `GroupingPanelSurfaceProps`, `GroupingPanelDropZoneProps`,
`GroupingPanelChipProps`, `GroupingPanelSelectProps`,
`GroupingPanelRemoveZoneProps`, `GroupingPanelAggregationItemProps`,
`GroupingPanelAggregationRemoveProps`, `GroupingPanelChecklistProps`,
`GroupingPanelChecklistOption`, and
`GroupingPanelRestoreProps`; select entries are `GroupingPanelOption`s and
native event wiring uses `GroupingDragProps` / `GroupingDropProps`.
`GroupingPanelInteractions` carries those callbacks and builds the panel's
state with `panelState(input)`, where a `GroupingPanelStateInput` names the
render's `groupBy`, its columns and the `GroupingPanelSource` (the grouping and
aggregate fields of the table's source),
`GroupingChipKeyboardProps` defines the equal keyboard path, and
`GroupingDragState` describes the active drag while `GroupingDragSource` names
its header-or-chip origin. Every kit exports its kit-owned `GroupingPanel`;
Radix additionally names `RadixGroupingPanelProps`.
Column-menu plugins return a `ColumnMenuItem`: either an ordinary action or a
`ColumnMenuChoice` made of `ColumnMenuChoiceOption`s.

`buildGroupedFlatModel(options)` walks the tree into the flat `GroupedFlatEntry`
list adapters render — each group entry carrying its `level`, its `groupBy` key,
its `path` and the leaves of its whole subtree — and `groupIndentStyle(level)`
from `@adapttable/react/adapter` is the indent every kit applies. `GroupSort`
names the orderings `groupSort` accepts (`"label"`, `"label-desc"`, `"count"`,
`"count-desc"`, or a comparator) and `GroupNode` is what it and `groupFilter`
receive: `value`, `label`, `level`, `groupBy` and the group's `leafRows`.
Paging is `groupPageSize` / `groupRowPageSize`: `useGroupPaging()` holds how
much has been revealed (`GroupPagingState`, whose `paging` is a `GroupPaging`),
the model emits a `groupMore` entry for the rest, and each adapter mounts
`GroupMoreButton` / `GroupMoreButtonProps` over `GroupMoreButtonChrome` /
`GroupMoreButtonChromeProps` / `GroupMoreButtonSlots` /
`GroupMoreButtonSlotProps`. An offer's `GroupMoreScope` says whether it reveals
more groups or more rows inside one.
`groupRowParts(kind)` names the `data-adapttable-part` values for each of the
three rows a grouped body renders (`GroupRowKind`), and `GroupToggleSpacer`
holds the chevron's width on the two rows that have no chevron, so a footer
lines up with the header it closes.
Expansion is the `collapsedGroupIds` / `onCollapsedGroupIdsChange` pair —
`useGroupCollapseUrlState(options)` keeps it in the URL
(`UseGroupCollapseUrlStateOptions` in, `UseGroupCollapseUrlStateResult` out,
serialized by `readCollapsedGroups` / `writeCollapsedGroups` under
`PARAM_GROUP_CLOSED`), and the table's grouping bundle carries `expandAll`,
`collapseAll` and `collapseToDepth`. See
[row grouping](./row-grouping.md).

**Tree data.** A hierarchy the data declares, not one derived from values, so
it is a separate model from grouping. `TreeShape<TRow>` is how a host declares
it — `getChildren` for nested rows, `getParentId` for a flat list with a parent
column, `hasChildren` for children not fetched yet. `buildTreeEntries(options)`
(`BuildTreeEntriesOptions` in) flattens it into the `TreeEntry<TRow>` list
adapters render, each entry carrying its `level`, `path`, `descendantIds` and
`loading`; `useTreeExpansion(options)` holds the open set
(`TreeExpansionState`), `treeColumnKey(columns, declared?)` picks the column
that carries the chevron, and `filterTreeRows(options)` keeps a match together
with every ancestor that leads to it. `treeIndentStyle(level)` indents a cell
and `treeCardStyle(level)` a mobile card; `treeRowAria(entry)` gives a tree
row its `aria-level`, `aria-expanded` and `aria-posinset`, which every
binding's desktop row carries; `treeTableAria(entryCount)` gives the table
its `treegrid` role and `aria-rowcount` while its rows are a tree; `bodyRowEntries(rows, tree)` returns
the `BodyRowEntry<TRow>` list a body maps over, tree or flat. Each adapter
mounts `TreeCell` / `TreeCellProps` and `TreeToggle` / `TreeToggleProps`
over `TreeCellChrome` / `TreeCellChromeProps` / `TreeToggleChrome` /
`TreeToggleChromeProps` / `TreeToggleSlots` / `TreeToggleButtonProps`.
Lazy branches are
`hasChildren` + `onLoadChildren`: `useLazyChildren(options)` holds which nodes
are fetching (`LazyChildrenState`, `UseLazyChildrenOptions` in) and the tree
bundle carries `loadingIds` / `failedIds`. A server-side tree is
`supports: { tree: true }` plus `expandedIds` on `useServerData` /
`useQuerySource`, which sends the open ids as `query.expandedIds`.

**A real table under a row.** `nestedTable` takes a `NestedTableFor<TRow>` and
returns a `NestedTable` — a `label` and a `table(defaults)` that mounts the kit's
own component. `NestedTableDefaults` is what it receives:
`searchable: false`, the parent's `density`, `labels` and the `tableLabel`.
`nestedTableDefaults(label, parent)` builds them and `nestedTableDetail(options)`
turns the declaration into the `renderRowDetail` the table places under a row
(both from `@adapttable/react/adapter`, with `NestedTableParent` for what the
parent contributes). See [tree data](./tree-data.md).

**Find in table.** `findMatches(options)` returns every cell whose text
contains the query, in absolute addresses (`FindMatchesOptions` in);
`matchKey(cell)` / `matchKeySet(matches)` make membership a constant-time
question and `stepMatch(index, total, step)` wraps the walk.
`useFindInTable(options)` is the bar's state — `open`, `query`, `matches`,
`index`, `current`, `next`, `previous` (`UseFindInTableOptions` in,
`FindInTableState` out). The query is shareable table state: pass the same
`urlAdapter` / `urlSync` / `urlKey` the table already uses and a `find` param
rides beside `q`. `URL_WRITE_DEBOUNCE_MS` is the trailing debounce on
that write (replace-state only). Each adapter mounts `FindBar` / `FindBarProps`
over `FindBarChrome` / `FindBarChromeProps` / `FindBarSlots` /
`FindSearchProps` / `FindButtonProps` / `FindButtonKind`.
`useFindFocus(current, focusCell,
selectRange, follow)` takes the table's focus to the match a step reached;
with `follow` (`FindFollow`: the find state and the grid's `trackFocus`) a
typed query selects its match and leaves focus in the box. Cells carry `data-cell-match` /
`data-cell-match-current`, which `isMatchedCell` / `isCurrentMatchCell` read and
`cellHighlightStyle(props, base, selected)` resolves into one background. Compose
`findInTable()` to arm it. From `@adapttable/react/adapter`,
`createAdapterFindInTableFeature(FindBar, FindButton)` makes a kit's
`findInTable`, `findButtonRender(Button)` draws its toolbar Find control
(`AdapterFindButtonProps`: the toolbar props plus `onOpenFind` and `findOpen`),
`useFindState()` reads the live find state, `null` outside a table that
composed find, and `withFindMarks(base, find, firstRowIndex)` lays the match
marks over cell props built without cell navigation. See
[cell navigation](./cell-navigation.md).

**Selection statistics.** `selectionStats(options)` returns `SelectionStats` —
`cells`, `numeric`, and `sum` / `average` / `min` / `max`, each `null` when the
selection holds no numbers (`SelectionStatsOptions` in). Adapters export their
kit-owned `SelectionStatsBar` and render it over `SelectionStatsChrome` /
`SelectionStatsChromeProps` / `SelectionStatsSlots` /
`SelectionStatsSlotProps` / `SelectionStatPart` from
`@adapttable/react/adapter`; it is empty below two cells. Compose
`selectionStats()` from `@adapttable/<kit>/status-bar` to arm it. See
[cell navigation](./cell-navigation.md).

**Highlighting a row.** `useHighlight(enabled)` returns a `HighlightState`:
`flashRow(rowId)`, `flashCell({ rowId, columnKey })` (a `HighlightedCell`),
`clear()`, `isRowHighlighted` / `isCellHighlighted`, and `animated`. Marks
are keyed by row id rather than position, so one survives the sort, filter
or page change that moves the row. Flashing the same row again restarts its
clock instead of stacking. Under `prefers-reduced-motion` the mark still
appears — `animated` goes false and it holds steady, and longer, because a
steady mark is easier to miss than one that moves. Reduced motion means less
movement, not less feedback.

**`PivotPanel`** is each adapter's pre-wired configuration panel — import it
from your kit and pass `fields`, `config` and `onChange`. It is
`PivotPanelChrome` with that kit's slots already filled.

**`SavedViewsPanel`** is each adapter's pre-wired management panel — import it
from your kit and pass the views plus the five handlers. shadcn's names its own
`SavedViewsPanelProps`: the views, the five handlers, `error`, `labels`, `footer`,
`className`, and a `classNames` map merged per key over the shadcn preset. It
is the panel's whole contract, with no slot type to fill in — the kit has
already filled them.

**Saved-view storage and versioning.** `useSavedViews` takes a
`SavedViewsStore` (`list` / `save` / `remove`, all async) that replaces
localStorage, a `SavedViewVisibility` (`"private"` | `"team"`) for new views,
and a `SavedViewMigration` for views behind `SAVED_VIEW_VERSION`. Its result
adds `rename`, `move`, `setDefault`, `defaultView`, `reload` and `error`, why the
last change was not kept or the list did not load. A store's
fourth member, `reorder(names)`, is optional and persists the list's order —
without it a store keeps every other operation and `move` reorders for the
session only. See [saved views](./saved-views.md).

**The saved-views management panel.** `SavedViewsPanelChrome` from
`@adapttable/react/adapter` is a titled card listing every saved view;
`SavedViewsPanelChromeProps` takes the views, the five handlers, an optional
`error` (the one of `useSavedViews`, told in one line under the list) and an
optional `footer` rendered inside the card. Applying a view is
clicking its name; rename, move, set-default and delete are an icon cluster
described by `SavedViewRowControl`, keyed by `SavedViewControlKey`.
`SavedViewsPanelSlots` names the four kit-supplied pieces —
`SavedViewsPanelSurfaceProps`, `SavedViewsPanelRowProps`,
`SavedViewsPanelInputProps` and `SavedViewsPanelEmptyProps`. Reordering is
buttons, and renaming is an inline input that Escape abandons. See
[saved views](./saved-views.md).

**Your router's URL adapter.** `routerUrlAdapter(options)` builds a
`UrlStateAdapter` from a router's current search string and its navigate;
`RouterUrlAdapterOptions` is that pair. It depends on no router, so React
Router, TanStack Router and Next.js all take two lines. See
[URL state](./url-state.md).

**Adaptive capabilities.** `@adapttable/ai` is the optional, provider-neutral
agent contract. The root exports `AGENT_SCHEMA_VERSION`, `CAPABILITY_KEYS`,
`CapabilityKey`, `WritePolicy`, `ApprovalPolicy`, `CommitPolicy`,
`RowAddressScope`, `createAgentSession`, `CreateAgentSessionOptions`,
`buildManifest`, `enabledKeys`, `guideOf`, `summaryOf`, `validateSchema`,
`eligibleSuggestions`, `assertUniqueSuggestions`, and
the types `AgentApply`, `AgentAggregateOperation`, `AgentAggregationColumn`,
`AgentAggregations`, `AgentAggregationsPatch`, `AgentCapabilityContext`,
`AgentCapabilityDefinition`,
`AgentCellEdit`, `AgentColumn`, `AgentFilter`, `AgentFilterOption`, `AgentLimits`,
`AgentManifest`, `AgentManifestAggregation`, `AgentObservation`, `AgentPolicy`, `AgentRowAddressing`,
`AgentSession`, `ApprovalOutcome`, `ApprovalResult`, `ApprovalSubject`,
`CapabilityGuide`, `CatalogEntry`,
`ExecuteError`, `ExecuteResult`, `JsonSchema`, `ResolvedRow`, `RowKeyRef`,
`RowPositionRef`, `RowReadQuery`, `RowRef`, `RowWindow`, `RowWindowRow`,
`WriteExecuteResult`, `WriteProposal`, `WriteRowResult`,
`sharedApproval`, `SharedApproval`, `ResolvedApproval`,
`agentFiltersFromDefs`, `FilterCatalogColumnPatch`,
`agentColumnsFromNeutral`, `TableAgentColumnPatch`,
`LiveObservationOptions`, `NeutralQueryOverlay`, `monotonicRevision`,
`observationFromNeutral`, `readRowsFromNeutral`, `resolveRowFromNeutral`
and `revisionToken`,
and the assistant contracts `AssistantAction`, `AssistantConversation`,
`AssistantOutcome`, `AssistantOutcomeStatus`, `AssistantPlanner`,
`AssistantProposal`, `AssistantRequest`, `AssistantSuggestion`,
`AssistantTurn`, `AssistantExchange`, `AssistantTransport`,
`AssistantTransportReply`, `AssistantTurnInput`, `AssistantSendInput`,
`AssistantResumeInput`, `AssistantResumeHandle`, `CapabilityProgress` and
`CapabilityPresentation`, plus the receipt
readers `receiptFromResult`, `receiptsFromResults`, `turnStatus` and the types
`AssistantReceipt`, `AssistantReceiptStatus`, `AssistantTurnStatus`.
`@adapttable/ai-react` exports `useTableAssistant`,
`TableAssistantOptions`, `TableAssistantState`, `AssistantMessage`,
`AssistantStatus`, `AssistantInterruption`, `AssistantResumeHandle`,
`AssistantSuggestion`, `tableAgent`, `TableAgentOptions`,
`TableAgentColumnPatch`, `TABLE_AGENT_STATE`, `TableAgentBridge` and
`SharedApproval`. `@adapttable/ai/http` adds `assistantHttpTransport`. Receipts come from
`receiptFromResult` and `receiptsFromResults` as `AssistantReceipt`, whose
optional `AssistantReceiptSubject` names what changed so the panel can say
"Filter applied — Team is Core" rather than a capability key. `subjectFor`
builds that subject for a built-in capability from what the session returned,
carrying the columns and values as `AssistantReceiptTerm` pairs — label and
formatted value, never a key — so the panel joins them in the reader's
language through `assistantReceiptTerms`. The turn's transports fill
`AssistantTransportReply.subjects` with it; a host capability has no entry,
because only its own runner knows what it did.
Each kit ships the panel on its own `@adapttable/<kit>/assistant` entry,
exporting `TableAssistant` and `tableAssistant`. Core chrome exports
`TableAssistantChrome` (`TableAssistantChromeProps`, `TableAssistantProps`),
`TABLE_ASSISTANT`, `createAdapterTableAssistantFeature`,
`TableAssistantPresentation` — `"floating"` for a nonmodal window over the
page, `"panel"` for a surface the host places, `"sheet"` for the kit's modal —
with `TableAssistantBoundary` scoping a floating window to the viewport or to
a container of your own. `TableAssistantSlots` collects
`TableAssistantPanelProps`, `TableAssistantSheetProps`,
`TableAssistantWindowProps`,
`TableAssistantButtonProps`, `TableAssistantComposerProps` and
`TableAssistantBadgeProps`, plus `TableAssistantMenuProps` and
`TableAssistantMenuItem` — the examples menu in the composer, which each kit
draws with its own menu primitive. `TableAssistantAvatars` sets the mark
beside each speaker, each one a `TableAssistantFace`: a string is read as a
name and drawn as its initials, anything else renders as given — an image, a
kit's own Avatar. Either side left out keeps the built-in face. `greeting`
sets the assistant's opening line, and an empty one opens the panel silent. The view types are `TableAssistantView`,
`TableAssistantMessageView`, `TableAssistantReceiptView` with
`TableAssistantReceiptSubject` — what an action changed, supplied by whoever
ran it — and `TableAssistantSuggestionView`, plus `assistantIsBusy` and
`assistantIsUsable`.
The panel's presentation rules are `@adapttable/core/binding`'s, so every
binding draws the same conversation: `assistantBadgeTone`
(`TableAssistantBadgeTone`), `assistantLauncherName`, `assistantQuestion`,
`assistantRejoinable`, `assistantComposerState`
(`TableAssistantComposerState`), `assistantWithGreeting`,
`assistantVoicePlaceholder`, `assistantInitials`, and for receipts
`assistantShownReceipts`, `assistantReceiptHeadline`, `assistantReceiptDetail`,
`assistantReceiptWhere`, `assistantReceiptNeedsSave`, `assistantUndoReason`,
`assistantUndoTurnLabel` and `assistantActionsName`. Progress reads through
`assistantProgressText` and `assistantWorkingText`. The floating window's
placement is `assistantFloatingStyle` and `assistantLauncherStyle`, each a
`TableAssistantPlacement`, with `assistantFloatingFits` and
`ASSISTANT_FLOATING_MIN_WIDTH` deciding when it becomes the kit's sheet.
Each published kit exports
`agentApproval` and `AgentApproval` (`AgentApprovalProps`). Core chrome
exports `AgentApprovalChrome` (`AgentApprovalChromeProps`),
`AGENT_APPROVAL`, `AGENT_APPROVAL_STATE`, `AgentApprovalPending`,
`approvalReview`, `ApprovalReview`, `ApprovalReviewItem`,
`APPROVAL_PREVIEW_LIMIT`, `ApprovalReviewChrome`,
`ApprovalReviewChromeProps`, `ApprovalReviewSlots`,
`AgentApprovalDecision`, `AgentApprovalOperation`,
`AgentApprovalProposal`, `AgentApprovalButtonProps`,
`AgentApprovalListProps` and `AgentApprovalSlots`. Portable adapters live
on subpaths: `@adapttable/ai/json` (`toJsonTools`, `JsonFunctionTool`,
`executeJsonTool`, `JsonToolCall`, `parseEnvelope`, `executeEnvelope`,
`AgentEnvelope`), `@adapttable/ai/openai` (`toOpenAITools`,
`toOpenAIToolName`, `fromOpenAIToolName`,
`OpenAIFunctionTool`, `OpenAIFunctionDefinition`, `OpenAIToolsOptions`,
`executeOpenAITool`, `OpenAIToolCall`, `OpenAIToolCallFunction`),
`@adapttable/ai/mcp` (`toMcpTools`, `McpTool`,
`toMcpResources`, `McpResource`, `mcpListChanged`, `executeMcpTool`),
`@adapttable/ai/http` (`createAgentHttpClient`, `connectAgentHttp`,
`runAgentHttpTurn`, `parseAgentHttpRequest`, `parseAgentHttpResponse`,
`agentSystemPrompt`, `AgentSystemPromptInput`,
`AGENT_HTTP_SCHEMA`, `AgentHttpKind` (`hello` / `schema` / `turn`),
`AgentHttpMessage`, `AgentHttpUnresolved`, `sessionId`, `viewRevision`,
`pinCatalog`, `AgentHttpPinAck`, `AgentHttpAudio`,
`AgentHttpRequest`, `AgentHttpResponse`, `AgentHttpError`,
`AgentHttpClientOptions`, `AgentHttpTurnResult`). See
[adaptive capabilities](./agent-capabilities.md),
[`@adapttable/ai`](./ai.md), [agent integrations](./ai-integrations.md)
and [connect a backend](./ai-http.md).

**Server queries.** `parseTableQuery(input, schema)` from
`@adapttable/server` validates a request against a `QuerySchema` and returns a
`ServerTableQuery` — page, limit, offset, search, sort chain, grouping, the
reader's group aggregation per column in `groupAggregates`, filters, filter
tree, pivot, the folded pivot groups in `pivotCollapsed`, and
cursor, plus a `QueryRejection[]` naming everything it refused. The schema
picks the level of checking: `columns: "any"` shapes every filter
(`shapedFilters`, one `ShapedFilter` per key), a column list checks names,
and `filters` — a shorthand record or the table's own `FilterDef[]`, read as
`ServerFilterDef`s — types and checks each filter (`typedFilters`, one
`TypedFilter` per key: `TextFilter`, `SelectFilter`, `ListFilter`,
`BooleanFilter`, `NumberRangeFilter`, `DateRangeFilter` or
`CustomTypedFilter`), with `filterTypes` (`ServerFilterType`s) for registered
types. `groupBy` lists every grouping key. `prepareQuerySchema(schema)` reads a schema's
lookups once for a route that checks every request against it; the
`PreparedQuerySchema` it returns goes to `parseTableQuery` in place of the
schema. `pickFilters(defs, keys)` scopes the declared
filters per caller, and `splitListParam(raw)` inverts the table's
multi-value encoding.
`QueryInput` is a `Request`, `URL`, query string or `URLSearchParams`;
`ServerFilterValue` is one filter's value. See
[server queries](./server-queries.md).

**The query model without React.** `@adapttable/core/query` is the half of the
model a backend needs and no more: the parameter names (`PARAM_PAGE`,
`PARAM_LIMIT`, `PARAM_SEARCH`, `PARAM_SORT`, `PARAM_SORT_BY`,
`PARAM_SORT_DIR`, `PARAM_GROUP_BY`, `PARAM_GROUP_AGGREGATES`, `PARAM_PIVOT`,
`PARAM_CURSOR`, `FILTER_PREFIX`), `serializeTableQuery(query, { urlKey })`,
which writes a `TableQuery` as the query string `parseTableQuery` reads back,
the page-size defaults (`DEFAULT_LIMIT`, `MAX_LIMIT`), the
operators (`FILTER_TYPE_OPS`, `TEXT_OPS`, `NUMBER_OPS`, `DATE_OPS`,
`parseDateOp`, `isListFilterOp`, `isValuelessFilterOp`), the list and
group-aggregate codecs (`splitListParam`, `safeDecode`,
`parseGroupAggregateOverrides`), the `ft=1.{…}` codec (`parseFilterTree`,
`serializeFilterTree`, `isActiveFilterTree`, `FILTER_TREE_PARAM`,
`FILTER_TREE_VERSION`, and `isFilterTreeConditionSet` / `settledFilterTree` for
the tree that actually filters), the `pivot=rows:…` codec (`serializePivot`,
`deserializePivot`, plus `serializePivotState` / `deserializePivotState` for the
whole `PivotUrlState` — the `config` and the folded `collapsed` keys), the
`formula=key:text` codec (`serializeFormulaColumns`,
`deserializeFormulaColumns`, `FormulaColumnSpec`), `isFilterGroup` for walking a
tree, and the types they speak in — `QueryCondition`, `QueryFilterGroup`,
`SortLevel`, `SortDirection`,
and the pivot pair `PivotConfig` (`rows`, `columns`, `measures`, `subtotals`,
`grandTotals`) and `PivotMeasure` (a column `key`, an `agg`, an optional
`label`). The filter-tree codec and the types are also on
`@adapttable/core`, the pivot codec on `/pivot` and the formula codec on
`/formula`; this entry carries no `"use client"` boundary and no React import
and loads where React is not installed. See
[server queries](./server-queries.md#decoding-a-parameter-yourself).

**Formulas.** `buildFormulaColumns(specs)` from `@adapttable/core/formula`
turns `FormulaColumnSpec`s into columns, returning a `FormulaColumnsResult`:
the columns, the `errors` that would not parse, and any `cycles`. A value is a
tagged `FormulaValue` (`FormulaErrorCode`, `FORMULA_ERRORS`, `FORMULA_BLANK`),
built with `formulaNumber` / `formulaText` / `formulaBoolean` / `formulaError`
or read off a row with `toFormulaValue`, rendered with `formulaDisplay`,
compared with `formulaSortValue`, and tested with `isFormulaError`.
`parseFormula` returns a `ParseResult` holding a `FormulaNode` tree
(`BinaryOp`), `formulaRefs` names what a formula reads, `evaluateFormula` runs
one against a `FormulaScope`, and `FORMULA_FUNCTIONS` lists the built-ins,
including `POWER` and `SQRT`. See [formulas](./formulas.md).

**Formulas in the URL.** `useFormulaUrlState({ urlAdapter, urlSync, urlKey,
defaultFormulas })` from `@adapttable/react/formula` returns a
`UseFormulaUrlStateResult` — the `formulas` to hand `buildFormulaColumns`, and
an `onFormulasChange` that persists them; `UseFormulaUrlStateOptions` names the
options and `URL_WRITE_DEBOUNCE_MS` is the trailing debounce on the URL
write. `serializeFormulaColumns` and `deserializeFormulaColumns` are the
encoding on its own, exported from `@adapttable/core/formula` and from the
React-free `@adapttable/core/query`; reading produces `FormulaColumnSpec`s and
never evaluates anything. Saved views capture the parameter with the rest.

**The pivot engine.** `pivot(rows, options)` from `@adapttable/core/pivot`
returns a `PivotResult`: `columnTree`, a tree of `PivotColumnNode`s carrying
each dimension value's `label`, `path`, header `span` and `children`;
`columnLeaves`, the rendered columns left to right as `PivotColumnLeaf`es (a
stable `key`, the column `path`, the `measure` shown in it, and `total` for the
grand-total column); `rows`, the body as `PivotRow`s (`key`, `path`, `depth`,
a `PivotRowKind` of `"leaf"` / `"subtotal"` / `"grandTotal"`, `label`, `cells`
in `columnLeaves` order, and the `count` of source rows behind the line); and
`rowDepth`, how many dimensions sit down the side. `PivotOptions` carries the
`columns` — so dimension and measure values resolve through `sortValue` exactly
as sorting and grouping do — a `format` for a computed cell, and the
`collapsed` subtotal keys. A row with no value for a dimension buckets under
`PIVOT_BLANK` instead of vanishing, and the grand-total line's key is
`PIVOT_GRAND_TOTAL_KEY`. See [pivot tables](./pivot.md).

**Editing a pivot configuration.** The panel's non-widget half, so every kit's
buttons agree on what a move means. A `PivotField` is a column `key` plus the
`label` to show it under, and `PIVOT_ZONES` lists the `PivotZone`s a field can
sit in — `"rows"`, `"columns"`, `"measures"` — in panel order.
`availableFields(fields, config)` is what no axis has claimed yet;
`assignField(config, key, zone, index)` places a field (past the end appends,
and a dimension leaves the other axis rather than pivoting twice);
`removeField(config, zone, index)` takes one off; `moveField(config, zone,
index, delta)` is the keyboard step within a zone; and `setMeasureAgg(config,
index, agg)` changes what a measure computes. Each returns a new `PivotConfig`,
starting from `EMPTY_PIVOT_CONFIG`. `isPivotReady(config)` is false while no
measure has been chosen — a half-built configuration the panel shows and the
table waits on, not an error. `measureLabel(measure, fields, aggregationLabels?)`
is the caption the panel and the column header share. Its optional read-only map
changes aggregation captions only, for example `{ sum: labels.selectionSum }`.
An explicit `measure.label` still wins; an unmapped aggregation keeps its canonical
name, and a function aggregator uses the field caption.
`pivotPanelZones(fields, config, labels, aggregationLabels?)` accepts the same map
for its measure entries. Omitting the map preserves the existing captions. Vue’s
pivot panel reuses its localized aggregation-option captions for measure chips
and their move/remove controls. None of these captions changes configuration keys
or serialized pivot state. See [pivot tables](./pivot.md).

**Pivot state in the URL.** `usePivotUrlState({ urlAdapter, urlSync, urlKey,
defaultConfig })` from `@adapttable/react/pivot` returns a
`UsePivotUrlStateResult` — the `config` to hand both the panel and `pivot`, an
`onConfigChange` that persists it, the folded `collapsed` set to pass as
`pivot`'s `collapsed` option, and `onCollapsedChange`;
`UsePivotUrlStateOptions` names the options. An empty pivot writes no
parameter. See [URL state](./url-state.md).

**Pivoting on the server.** `serverPivotResult(page, options)` from
`@adapttable/core/pivot` turns a server's answer into the same `PivotResult`
the local engine returns, so one rendering path serves both tiers. A
`QueryPivotPage` is the column-dimension `columns` paths in display order, the
body `rows`, and the `total` line when the server computed one; each
`QueryPivotRow` is a row `path` (empty for the grand total), its `cells` in
column-then-measure order, optional `totals` for the grand-total column, a
`count`, and `subtotal` when the line totals the ones beneath it. Absent cells
render empty rather than zero. `ServerPivotOptions` is the `config` that was
sent — for the measures and their order — plus the same `format`. See
[server queries](./server-queries.md).

**The pivot configuration panel.** `PivotPanelChrome` from
`@adapttable/react/adapter` renders the three zones and the controls that move
fields between them; `PivotPanelChromeProps` takes the fields, the config and
an `onChange`. `PivotPanelSlots` names the five kit-supplied pieces —
`PivotPanelSurfaceProps` (the body), `PivotZoneProps` (a titled zone),
`PivotFieldProps` (one field with its move and remove controls),
`PivotAddProps` (the add control) and `PivotAggProps` (a measure's aggregation
chooser). `createPivotField(Row, Button)` builds the field piece from your
kit's row (`KitPivotFieldRowProps`) and compact button
(`KitPivotFieldButtonProps`). Keyboard-first by construction: the move controls
are buttons, so the panel needs no pointer. See [pivot tables](./pivot.md).

**A pivot, as table props.** `pivotTableModel(result, options)` from
`@adapttable/react/pivot` turns a `PivotResult` into a `PivotTableModel` — the
`columns`, `rows`, `rowKey` and `summaryRow` a `DataTable` takes — so the pivot
is rendered by your kit rather than by markup of your own. The column tree
becomes `column.group`, the grand total becomes the footer, and the row-header
column is keyed `PIVOT_ROW_COLUMN_KEY`. `PivotTableModelOptions` are the
`fields` that caption the measures, the `labels` behind the aggregation names
and the grand-total captions, the corner cell's `rowHeader`, the per-level `indent`, and
`renderRowHeader` — where a fold control goes, since core ships no controls.
See [pivot tables](./pivot.md#rendering-it-with-your-kit).

**Replacing a mobile card's body.** `renderCard(row, card)` returns the card's
content; the shell renders around it. `renderCard` has the type `ReactMobileCardRenderer` from `@adapttable/react`, and `card` is a
`MobileCardModel`: `index`,
`selected`, `expanded`, and `fields` — a `MobileCardField` per column carrying
its `column`, resolved `label` (`undefined` when the column asked for none) and
`value`, the same node the built-in would have shown. See
[mobile](./mobile.md).

**Replacing the error state.** `slots.error` is a `Slot<TableErrorState>`:
a node, or a function receiving the `TableErrorState` the built-in was
showing — `error`, `retry` (absent when the source cannot re-fetch, so a
static `data` array offers no dead button) and `retrying`. Adapters derive it
with `tableErrorState(source)` and resolve the slot with `fillSlot(slot,
state)`, both from `@adapttable/react/adapter`, where the slot and the node
it resolves to are React content. `@adapttable/core` exports the neutral pair
for a non-React host. See
[customization](./customization.md).

**Density chooser and fullscreen toggle.** `densityChooser()` puts a density
control in the toolbar. Without a controlled `density` prop, the feature owns
the choice, starts at `defaultDensity` and keeps it in the URL; pass `density`
to control it and `onDensityChange` to observe requests. `fullscreen()` puts a fullscreen toggle
beside it, and that button hides itself where the browser will not allow
fullscreen at all. Adapters build both from `viewControlsToolbar(props,
fullscreen)` / `ViewControlsToolbar` in `@adapttable/react/adapter`. Density
is an always-resolved read/write contract passed to the toolbar slots; whether
the density button draws is decided by feature composition. Fullscreen stays
present-or-absent from the feature and browser support.
Adapters with a custom chrome path call `useResolvedDensity(props)` directly;
its `ResolvedDensity` result carries the same resolved value and request
callback.

**Fullscreen.** `useFullscreen(element)` promotes the table and returns a
`FullscreenState`: `active`, `supported`, `toggle`, `exit`, and — the part
that matters — `container`. The Fullscreen API hides everything outside the
promoted element, so an overlay portalled to `document.body` stays mounted,
focused and announced while being completely invisible. Hand `container` to
each kit's portal target and menus keep working; ignore it and they vanish.
State is read from the document rather than remembered, because Escape and
the browser's own control both leave fullscreen without asking.

**Density in the URL.** `useDensityUrlState(options)` returns a `TableDensity`
(`"comfortable"` | `"compact"`) and `onDensityChange` to spread onto the
table when your own code holds the density and the URL should carry it.
`densityChooser()` without a `density` prop does this by itself. `UseDensityUrlStateOptions` /
`UseDensityUrlStateResult` type it. Choosing the default removes the
parameter rather than restating it.

**Command palette.** `commandPalette` opens a palette on Cmd/Ctrl+K listing
every table action — `true` for the built-ins, or `CommandPaletteOptions`
(`{ commands, shortcuts, button, open, onOpenChange }`) to add your own and remap the chord. A `Command`
IS a `ContextMenuItem`, so an action is written once and offered in both
places rather than drifting between them; `tableCommands(options)` builds the
target-free ones (print, export, clear filters) and `filterCommands(commands,
query)` is the case- and accent-folded substring match the input runs.
Composing `print(onPrint)` is what makes Print appear. Shortcuts are data:
`Shortcut` is a chord and a command key, `DEFAULT_SHORTCUTS` is Cmd/Ctrl+K,
and `useShortcuts(options)` binds them — `mod` means Cmd on a Mac and Ctrl
elsewhere. Adapters build theirs over `CommandPaletteChrome` /
`CommandPaletteChromeProps` / `CommandPaletteSlots` /
`CommandPaletteSurfaceProps` / `CommandPaletteInputProps` /
`CommandPaletteItemProps` and arm it with `useCommandPalette` (returning a
`TableCommandPalette`; `UseCommandPaletteOptions` is the hook's input), from
`@adapttable/react/adapter`. See
[customization](./customization.md#command-palette).

**Context menus.** `contextMenu` arms right-click menus for headers, rows and
cells — `true` for the built-ins, or `ContextMenuOptions` (`{ items }`) to
append your own behind a divider. `ContextMenuItem` is one entry (`key`,
`label`, `onSelect`, and optional `disabled` / `danger` / `separatorBefore`);
`ContextMenuTarget` is what was clicked; `ContextMenuActions` are the handlers
the built-in entries call. Every route in works: right-click, Shift+F10, the
menu key, and a long press. Adapters build theirs over `ContextMenuChrome` /
`ContextMenuChromeProps` / `ContextMenuSlots` / `ContextMenuSurfaceProps` /
`ContextMenuItemProps` and arm it with `useTableContextMenu`
(`TableContextMenuOptions` is the hook's input; it returns a
`TableContextMenu`: `regionProps` to bind once, plus `items`, `at` and
`close`). `ContextMenuPoint` is the click coordinates the chrome hands the
surface. All from `@adapttable/react/adapter`. The surface slot receives an
`anchorRef` — a zero-size element at the click point — because every kit's
menu positions against an element rather than coordinates. See
[customization](./customization.md#context-menus).

**Context-menu targets.** `resolveContextTarget(from, rowFor)` works out
which header, row or cell an event happened in, returning a
`ResolvedContextTarget` — the target and the element to put focus back on —
or `null` when there is no menu there. It reads the `data-adapttable-part`
names and `ROW_ID_ATTRIBUTE` (`data-row-id`), which every kit's rows and
header cells carry, so an adapter binds one set of handlers to the element
containing all three rather than to each of them. Precedence: a cell inside a
row wins, a header cell is neither, and a click on the row outside any data
cell is a row target.

**Side panel.** `sidePanel` docks table settings beside the table instead of
in a popover over them. `SidePanelOptions` types it — `panels`, `open`,
`onOpenChange`, `side` (a `SidePanelSide`, `"start"` or `"end"`) — and
`SidePanelEntry` is one panel (`key`, `label`,
`content`). It is controlled, because the control that opens it is the
host's. Adapters build theirs over `SidePanelChrome` / `SidePanelChromeProps`
/ `SidePanelSlots` / `SidePanelFrameProps` / `SidePanelTabProps` /
`SidePanelCloseProps` and dock it with `SidePanelLayout` /
`SidePanelLayoutProps` from `@adapttable/react/adapter`; the tab strip's
keyboard contract lives in core, not in each kit. See
[customization](./customization.md#side-panel).

**Status bar.** `statusBar` puts a strip under the table reading the row
range, how many rows are selected, and what a multi-cell selection adds up
to. Adapters render their kit-owned status bar over `StatusBarChrome` /
`StatusBarChromeProps` / `StatusBarSlots` / `StatusBarSlotProps` /
`StatusBarItem` from `@adapttable/react/adapter`. It hosts the selection
figures rather than repeating them: with `enabled` false the chrome renders
those alone, which is why an adapter has one element here and no branch. The
row range comes from the same arithmetic the pagination footer uses.
`StatusBarChromeProps.notices` / `TableChrome.featureNotices` carry
`FeatureNotice` values (`FeatureNoticeKind` names the inert opt-in). They draw
in the status strip when `statusBar()` or `selectionStats()` is composed, and
the table root carries the active kinds in `data-adapttable-notices`. See
[customization](./customization.md#toolbar-and-status-bar).

**Toolbar regions and undo/redo.** `toolbar` fills the middle of the toolbar;
`toolbarSlots` (`ToolbarSlots` — `start`, `end`) fills either end.
`undoRedoButtons` adds Undo and Redo, which render only when `editHistory` is
armed and disable rather than disappear; `undoRedoToolbar(wanted, history,
labels)` from `@adapttable/react/adapter` is the one rule both wiring paths
resolve that with. Labels are `undoEdit` and `redoEdit`. `print(onPrint, { button: true })`
(`PrintOptions`) adds a Print button;
`printToolbar(wanted, onPrint, labels)` resolves that pair the same way
(`PrintToolbar` is the resolved `{ onPrint, label }`), and
the caption is `labels.print`. See
[customization](./customization.md#toolbar-and-status-bar).

**Reading a cell as text.** `columnText(column, row)` returns a column's cell
as a string for anything that cannot render JSX. It resolves
`formatValue` → `exportValue` → `accessor` when that yields a primitive or a
`Date` → `sortValue` → the key's data path, and never returns `undefined`. A
cell whose accessor returns `null`, `undefined` or an empty text, and that no
renderer such as `Cell` draws, reads as `""`; give the column a `formatValue` to
say something else. See [columns](./columns.md).

**Odds and ends.** `ComputedColumnSpec` is the declaration
[`computedColumn`](./columns.md) takes. `TableQueryKeyOptions` options the cache-key
builders. `HeaderSelectionState` is the header checkbox's tri-state.
`defaultSearchText` is the default searchable-text projector (a row's own
values, flattened). `columnMenuLabel` gives a column its readable name in the
menu (header string → `mobileLabel` → key). `runRowAction` runs a row action
through the confirmation handler. `visibleRowActions` drops `isHidden` entries
from a resolved list. `LayoutStorage` is the slice of the `Storage`
API the column-layout hook needs, injectable for tests. `SavedViewsMenu` /
`SavedViewsLabels` are the adapters' saved-views control and its strings. The CLI
exports `Kit`, the union of UI kits `@adapttable/cli init` can detect.

**Locale exports.** `@adapttable/i18n/locales/<tag>` exports one label set,
named by its tag: `ar`, `cs`, `de`, `en`, `es`, `fa`, `fr`, `he`, `hi`, `id`, `it`,
`ja`, `ko`, `pl`, `pt`, `ru`, `tr`, `ur`, `zh`, and `zhTW` from `/locales/zh-TW`. See
[i18n & RTL](./i18n-rtl.md).

Adapter-machinery names (`headerGroupRows`, `insertExtraRows`, `useFullscreen`,
`columnMenuActions`, `BodyCell`, …) resolve only from
`@adapttable/react/adapter`. Body data comes from
`usePlainChromeBodyData` or `useVirtualChromeBodyData`.

Notable non-hook helpers: `rowsToCsv` / `downloadCsv` / `downloadTableCsv`
(CSV export — or compose `exportCsv()` for a built-in button),
`compareValues`,
`computePagination`, `headerGroupRow` / `headerGroupRows` /
`htmlGroupedHeaderPlan` / `groupedHeaderChildRule` /
`groupedHeaderCellStyle` / `groupedHeaderLabelStyle` / `groupedHeaderAlign` / `columnGroupStubStyle` / `COLUMN_GROUP_STUB_WIDTH`,
`columnGroupPath` / `columnGroupId` / `COLUMN_GROUP_ID_SEP` /
`COLUMN_GROUP_STUB_PREFIX` / `COLUMN_GROUP_RENDER_PREFIX` /
`isColumnGroupStubKey` / `isColumnGroupRenderKey` /
`isColumnGroupSummaryKey` /
`columnGroupHeaderCaption`,
`flattenColumnTree` / `isColumnGroup` / `marriedOrderHolds` /
`applyCollapsedColumnGroups` / `toggleCollapsedColumnGroup`,
`columnHeaderLabel` / `columnHeaderController` /
`resolveColumnHeader` / `resolveColumnFooter` / `columnsHaveFooter`,
`ColumnHeaderController` / `ColumnHeaderContext` / `ColumnFooterContext`,
`columnMenuRows` / `filterColumnMenuRows` / `columnMenuActions` /
`showAllColumns` / `hideAllColumns` / `unpinAllColumns` /
`resetColumnLayout`, `ColumnMenuAction` / `ColumnMenuActionContext`,
`columnRowDragProps` / `columnDropProps` / `columnReorderKeyProps` /
`columnResizeHandleProps` (RTL-aware), `pinnedCellStyle` / `edgePinStyle` /
`PIN_Z`, `tableMinWidth` / `resolveColumnWidth` / `parsePxWidth`,
`rowClickProps`, `resolveFilterDefs` / `drawnFilterDefs` / `buildFilterRuntime` /
`filterPredicate` / `showSimpleFilterFields` / `materializeAutoOptions` / `clearedFilterExtras`,
`builtInFilterSpecs` / `defaultFilterRegistry` / `resolveFilterRegistry` /
`createFilterRegistry` / `emptyFilterRegistry` / `filterTypeSpec` /
`filterWidgetKind` / `filterTypeOps` / `filterTypeDefaultOp` /
`renderRegisteredFilter`,
`mergeProps`, `stableKey`, `getPath`, `humanizeKey`, `resolveLabels` /
`defaultLabels` (every string), `pageSizeOptions`, and the constants `DEFAULT_LIMIT` (25),
`PAGE_SIZE_OPTIONS`, `SEARCH_DEBOUNCE_MS` (300), `AUTO_OPTIONS_LIMIT` (50),
`FILTER_AI_OPTIONS_LIMIT` (same 50, the assistant option cutoff),
`ACTIONS_COLUMN_KEY` (`"actions"`).

## Feature composition types

`ColumnMenuOptions`, `FilterPanelOptions` and `HeaderFilterOptions` are the
arguments of `columnMenu()`, `filters()` and `headerFilters()`.
`FeatureOwnedOptionKey` is one name in `FEATURE_OWNED_OPTION_KEYS`, the
options those factories set.

| Export                         | What it is                                                                                                                                                                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `TableFeature<TRow>`           | A composed feature: `id`, optional `apply`, `setup`, `provider` and `renders`. Row-aware factories return this; `TRow` is the row of the table they are written in, or the one their callback names.                                 |
| `StaticTableFeature`           | A feature whose configuration says nothing about rows — `grouping("team")`, `virtualize()`, `columnMenu()`. Composes into any table with no type argument.                                                                           |
| `RowTypedFactory<TFactory>`    | A row-aware factory whose callbacks take their row type from the table the feature is written in. It adds one form no call matches, which takes `NoCall` and returns `RowTypedFeature<TRow>`; both exist for the type checker alone. |
| `RowTypedFeatureList<TRow>`    | Vue: what a row-aware factory that returns several features promises, such as `editingFamily()`. Exists for the type checker alone.                                                                                                  |
| `TableFeatureHost<TRow>`       | What `setup(host)` registers against: filter types, editors, aggregators, writers, column-menu actions, panels, commands, context-menu items.                                                                                        |
| `StaticFeatureHost`            | The same host minus the two row-shaped registrations, which is what a static feature sees.                                                                                                                                           |
| `standardFeatures(options?)`   | On each kit's `/preset` entry: the zero-configuration members plus the ones whose options you supply; `findButton: true` draws the toolbar Find control. Returns a plain array you can extend.                                       |
| `StandardFeatureOptions<TRow>` | `grouping`, `bulkActions`, `filters`, `savedViews`, `urlState` — each the argument its own factory already takes; `urlState: false` keeps the view in memory.                                                                        |
| `editingFamily(onCellEdit)`    | On each kit's `/editing` entry: cell editing, dirty marks, edit history and undo controls, passed to `features` as one entry. Row and batch editing join beside it.                                                                  |
| `filteringFamily(defs)`        | On each kit's `/filtering` entry: the filter panel for `defs` and the header filter controls, as one entry.                                                                                                                          |
| `columnLayoutFamily()`         | On each kit's `/column-layout` entry: the columns menu, resizing and fitting, as one entry.                                                                                                                                          |
| `columnLayout()`               | On each kit's `/column-layout` entry: applies the hidden columns, order, pins, widths and names of a passed `columnLayout` or `defaultColumnLayout`, and draws no control.                                                           |
| `cards()`                      | On each kit's `/cards` entry: the rows as cards on a phone, and the sort choice beside them. Without it the table scrolls sideways there.                                                                                            |
| `search()`                     | On each kit's `/search` entry: the toolbar's search field, its delay and its search when focus leaves it. Without it the table has no search field.                                                                                  |
| `urlState(options?)`           | On each kit's `/url-state` entry: the view in the address. `UrlStateOptions`: `key` sets this table's parameters apart, `adapter` connects a router. Without it the view stays in memory.                                            |
| `AdapterGroupingPanelFeature`  | The overloaded kit `groupingPanel()` factory after an adapter supplies its group headers and panel chrome.                                                                                                                           |
| `RowDetailFeatureOptions`      | What `rowDetail` and `nestedTable` take in React and Vue, from the same `/features` entry: which panels start open, and `expandedRowIds` with `onExpandedRowIdsChange` for an app that holds the open rows.                          |
| `GroupingExtras<TRow>`         | Everything `grouping` takes beyond the key, including the row-shaped `groupAggregates` and `groupSort`.                                                                                                                              |
| `StaticGroupingExtras`         | The subset that says nothing about the row — paging, collapse state, footers — so `grouping(key, thoseOnly)` stays row-independent.                                                                                                  |
| `StaticExportCsvOptions`       | The export options that say nothing about the row: everything but `onBeforeExport`, `onAfterExport`, `request` and `fetchAll`. `exportCsv` with only these returns a `StaticTableFeature`.                                           |
| `FeatureProps<TRow>`           | What a feature's `apply()` writes — the props v3 removed from `<DataTable>`. A host composes the feature instead; see [upgrading from v2](./migrate-from-v2.md).                                                                     |
| `ComposedTableProps<TRow>`     | `BaseDataTableProps` plus `FeatureProps`: the shape the table works with once features have applied, which is what an adapter's internals read.                                                                                      |

See [feature composition](./features.md).

### A table's strings

A table carries the strings it draws and no others. `BASE_LABELS` holds
the strings every table draws (its name, paging, sorting, the empty, loading
and error states, and the announcements). Each feature declares its own
strings in `labels`: `FILTER_LABELS`, `SAVED_VIEW_LABELS`, `EXPORT_LABELS`,
`EDITING_LABELS`, `ASSISTANT_LABELS`, `ROW_LABELS`, `GRID_LABELS`,
`FIND_LABELS`, `PIVOT_LABELS`, `GROUPING_LABELS`, `COLUMN_MENU_LABELS`,
`ACTION_LABELS`, `VIEW_CONTROL_LABELS`, `VIEW_MODE_LABELS` and
`VIRTUALIZE_LABELS`, all from `@adapttable/core/binding`. `featureLocaleLabelsOf(features)` lists the loaders
of the composed features' translated strings (`FeatureLocaleLabels`, read from
each feature's `localeLabels`, the one field `LocalizedFeature` names).
`featureLabelsOf(features)` lists the composed
features' strings and `resolveTableLabels(labels, featureLabels)` resolves a
table's strings: the base strings, then each feature's, then the host's
`labels`. Resolved options carry the composed features' strings as
`featureLabels`; `featureLabelsFor(props)` on `@adapttable/react/adapter`
reads them for a kit.

A feature's own chrome resolves with `resolveFeatureLabels(labels, groups)`:
the base strings, then its groups, then the labels it was handed. Its result
is typed `FeatureStrings<groups>`, the base keys plus `GroupKeys<groups>`, so
a chrome cannot read a string its groups do not hold. `FilterStrings` is that
type for the filters' chrome and the filter-tree helpers, `AssistantStrings`
for the assistant and approval chromes, `ActionStrings` for the context menu
and command palette, and `FindStrings` for the find bar. `FILTER_LABELS` is
also on `@adapttable/react/adapter`, and `BASE_LABELS` on
`@adapttable/vue/adapter`.

## Source capabilities

What the data layer behind the table can actually do. A control that needs
more than the source has is turned OFF and says why, instead of quietly doing
something narrower — `scope: "all"` writing one page, `groupBy` doing nothing,
"select all N matching" over rows nobody can name.

| Export                                                                  | What it is                                                                                                                                                     |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TableSourceCapabilities`                                               | The declaration on `TableSource.capabilities`: `fullDataset`, `grouping`, `selectAcrossPages`, `exportScope`, `totalCount`, `aggregateOperations`.             |
| `GroupingCapability` / `ExportScopeCapability` / `TotalCountCapability` | `"client" \| "server" \| false`, `"all" \| "page"`, and `"exact" \| "loaded"`.                                                                                 |
| `sourceCapabilities(source, support?)`                                  | The one place the answer is decided: the source's own declaration when it has one, otherwise inferred from its shape (and `QuerySupport.grouping` when given). |
| `servedCapabilities(total, supports)`                                   | What a server source that groups can do, said before its first groups arrive.                                                                                  |
| `CapabilitySource`                                                      | The handful of fields that read consults — enough to ask without holding a whole source.                                                                       |
| `capabilityReason(capability, labels)`                                  | The sentence a kit puts on the control it disabled, for `"grouping"` or `"exportScope"`, read from the resolved labels.                                        |
| `offersAllMatching(selection, total)`                                   | Whether the "select all N matching" banner applies: the source can reach past the page, the page is fully selected, and more rows match.                       |

| Capability          | Runtime consequence                                                                                                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `fullDataset`       | When false, only the page on screen is reachable.                                                                                                                                                                                          |
| `grouping`          | When false, `groupBy` is ignored, the status bar carries `noticeGroupingUnavailable`, and dev mode warns.                                                                                                                                  |
| `selectAcrossPages` | When false, selection stays on the rows on screen; the banner never appears and `selectAllMatching()` no-ops.                                                                                                                              |
| `exportScope`       | `"all"` permits a source-owned full export only when `allFilteredRows` actually supplies the rows. A declaration alone is not transport. `request` or `fetchAll` is an independent executable route; with none, Export all stays disabled. |
| `totalCount`        | `"loaded"` means `total` is what has loaded rather than the match count.                                                                                                                                                                   |

Omitting `capabilities` changes nothing: the same answers are inferred from
the source's shape. See [data tiers](./data-tiers.md#what-a-source-can-do--capabilities).

## Types

| Type                                                                                                                                                                                                                                                                                                                     | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TableSource<TRow>`                                                                                                                                                                                                                                                                                                      | The uniform data + state contract a table consumes (rows, total, `pageCount` for a source that pages without a count, `requestPaginationMode` for one that pages as the table asks, `defaultLimit`, `allFilteredRows`, `allSearchedRows`, `facets`, loading flags, state read/write). Server grouping that cannot honour `query.aggregates` sets `honorsAggregates: false`.                                                                                                                          |
| `TableQuery`                                                                                                                                                                                                                                                                                                             | The consolidated server-tier query: `page`, `limit`, `search`, `sortLevels`, `filters`.                                                                                                                                                                                                                                                                                                                                                                                                              |
| `TableQueryParams`                                                                                                                                                                                                                                                                                                       | Baseline query params a backend list endpoint receives.                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `QuerySupport`                                                                                                                                                                                                                                                                                                           | What a server endpoint can answer: `grouping`, `aggregates`, `filterTree`, `facets`, `cursor`.                                                                                                                                                                                                                                                                                                                                                                                                       |
| `QueryExtensions`                                                                                                                                                                                                                                                                                                        | The optional query fields those capabilities unlock, carried on `TableQuery`.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `QueryAggregate`                                                                                                                                                                                                                                                                                                         | One aggregate to compute: `{ key, fn }` where `fn` is an `AggregateName` or your backend's own name.                                                                                                                                                                                                                                                                                                                                                                                                 |
| `aggregate`                                                                                                                                                                                                                                                                                                              | Builds a `summaryRow` / `groupAggregates` mapper from a declaration — see [row grouping](./row-grouping.md).                                                                                                                                                                                                                                                                                                                                                                                         |
| `AggregateName` / `AGGREGATE_NAMES`                                                                                                                                                                                                                                                                                      | The built-in aggregate names: `sum`, `avg`, `count`, `min`, `max`.                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `Aggregator` / `AggregateSpec` / `AggregateOptions`                                                                                                                                                                                                                                                                      | A custom aggregate function, the per-column declaration, and `aggregate()`'s options (`columns`, `format`).                                                                                                                                                                                                                                                                                                                                                                                          |
| `Aggregatable` / `AggregatableConfig` / `AggregateOperation` / `CustomAggregateOperation`                                                                                                                                                                                                                                | A column's reader-controlled offer: `false` / `true` / `{ default?, operations }`. `operations` is built-in names or `{ id, label, calculate? }`.                                                                                                                                                                                                                                                                                                                                                    |
| `AggregateOperationId`                                                                                                                                                                                                                                                                                                   | A built-in name or a host's own stable id. Sent to a server; never a function.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `ResolvedAggregatable` / `ResolvedAggregateOperation` / `resolveAggregatable` / `resolveAggregatableColumns` / `impliedOperations`                                                                                                                                                                                       | The validated offer for one column or every column. `aggregatable: true` reads `impliedOperations` from the declared filter/editor type.                                                                                                                                                                                                                                                                                                                                                             |
| `allowsOperation` / `allowsReaderOperation` / `offerableOperations` / `AggregationSourceSupport`                                                                                                                                                                                                                         | The one execution gate: a column must offer the id, and the source must be able to compute it.                                                                                                                                                                                                                                                                                                                                                                                                       |
| `AggregationModel` / `AggregationModelInput` / `AggregationItem` / `AggregationCandidate` / `AggregationOrigin` / `aggregationModel`                                                                                                                                                                                     | The list the panel and column menu both draw: active items, addable candidates, whether the reader is still at the developer's defaults, and `hasDefaults` when restore would put a developer baseline back.                                                                                                                                                                                                                                                                                         |
| `resolveEffectiveAggregation` / `EffectiveAggregation` / `EffectiveAggregationInput` / `EffectiveAggregationKind` / `effectiveAggregateOps` / `readerControlAllowed` / `columnAggregationSignature`                                                                                                                      | Shared precedence for display and execution: a valid reader override or permitted suppression, then a valid executable column default, then the original host mapper or request. `EffectiveAggregationKind` is that one owner. `effectiveAggregateOps` is the map the calculator and the first server request both use.                                                                                                                                                                              |
| `toAggregateInstant` / `toAggregateOrdered` / `AggregateOrderedValue`                                                                                                                                                                                                                                                    | How `min` / `max` compare a value: a `Date`, a finite number, or a strict ISO date / datetime / time string (`AggregateOrderedValue`). Locale forms are skipped, not guessed.                                                                                                                                                                                                                                                                                                                        |
| `addAggregation` / `removeAggregation` / `restoreAggregationDefaults` / `reconcileAggregations` / `initialOperation` / `declaredByDeveloper` / `AGGREGATE_SUPPRESSED`                                                                                                                                                    | Reader transitions and URL/saved-view cleanup. Removing a developer default writes `AGGREGATE_SUPPRESSED` (`"none"`) only while the reader may still choose that column.                                                                                                                                                                                                                                                                                                                             |
| `computedAggregateKeys`                                                                                                                                                                                                                                                                                                  | Column keys that already have an aggregate cell in the current group rows — enough to show a read-only opaque mapper, not enough to name its operation.                                                                                                                                                                                                                                                                                                                                              |
| `CUSTOM_AGGREGATE` / `DeclaredAggregates` / `declaredAggregates` / `withDeclaredAggregates` / `GroupAggregatesMapper`                                                                                                                                                                                                    | Metadata on `aggregate()`: a declared mapper's operation ids, or `CUSTOM_AGGREGATE` when the host supplied a function. `withDeclaredAggregates` tags a mapper so Restore defaults can name those ids.                                                                                                                                                                                                                                                                                                |
| `QueryCondition` / `QueryFilterGroup`                                                                                                                                                                                                                                                                                    | A leaf condition (`key`, `op`, `value`) and a nestable AND/OR group of them.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `isFilterGroup`                                                                                                                                                                                                                                                                                                          | Narrows a filter-tree child to a nested group while walking the tree.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `PaginatedResponse<TRow>`                                                                                                                                                                                                                                                                                                | Standard envelope: `items`, `total`, `page`, `limit`, `hasNext`.                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `ColumnLayoutState`                                                                                                                                                                                                                                                                                                      | `{ hidden, order, pinned, widths, names?, collapsedGroups? }` — the column-layout shape.                                                                                                                                                                                                                                                                                                                                                                                                             |
| `ColumnGroupDef<TRow>` / `ColumnInput<TRow>`                                                                                                                                                                                                                                                                             | A parent header with `children`, or a leaf-or-parent union. See [column groups](./column-groups.md).                                                                                                                                                                                                                                                                                                                                                                                                 |
| `ColumnGroupShow`                                                                                                                                                                                                                                                                                                        | `"open" \| "closed" \| "always"` — when a leaf under a collapsible group is visible.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `ColumnGroupRecord` / `FlattenedColumns`                                                                                                                                                                                                                                                                                 | Collapse policy for one parent, and the `{ leaves, groups }` result of `flattenColumnTree`.                                                                                                                                                                                                                                                                                                                                                                                                          |
| `TableLabels`                                                                                                                                                                                                                                                                                                            | Every string the table renders; all keys optional, English defaults fill gaps.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `RowAction<TRow>` / `BulkAction`                                                                                                                                                                                                                                                                                         | Action definitions with `disabledReason`, `isHidden`, optional `confirm` wiring.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `RowActionsLayout`                                                                                                                                                                                                                                                                                                       | `"buttons" \| "menu"` — omit / `"buttons"` is the strip; `"menu"` is the 3-dot control.                                                                                                                                                                                                                                                                                                                                                                                                              |
| `RowActionsRenderContext<TRow>` / `RowActionsRenderer<TRow>`                                                                                                                                                                                                                                                             | What `renderRowActions` receives (`row`, `actions`, `confirm`, `labels`) / the renderer type.                                                                                                                                                                                                                                                                                                                                                                                                        |
| `visibleRowActions`                                                                                                                                                                                                                                                                                                      | Filters `isHidden` actions out of a resolved list. Default layouts use this; a custom cell can keep hidden ones.                                                                                                                                                                                                                                                                                                                                                                                     |
| `BulkActionContext`                                                                                                                                                                                                                                                                                                      | `{ allMatching, total }` — scope handed to a bulk action handler.                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `ActionConfirm<TArg>`                                                                                                                                                                                                                                                                                                    | Confirmation dialog wiring (`title`, `message`, `confirmLabel`, `danger`).                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `ActionAiOptions` / `ActionApprovalPolicy` / `ApprovalPresentation`                                                                                                                                                                                                                                                      | What a row or bulk action says about being invoked by an agent — approval overrides that inherit field by field from the shared assistant configuration / `"required"` or `"automatic"`, whether a human is asked / `"widget"`, `"table"` or `"modal"`, where they are asked. Distinct from `confirm`, which is a person confirming their own click. See [agent capabilities](./agent-capabilities.md).                                                                                              |
| `ConfirmHandler` / `ConfirmRequest`                                                                                                                                                                                                                                                                                      | The injectable confirmation seam (`(request) => void`).                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `defaultConfirm`                                                                                                                                                                                                                                                                                                         | The built-in `ConfirmHandler` (`window.confirm`; DENIES when no dialog exists).                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `ActiveFilterChip` / `ChipLabelResolver`                                                                                                                                                                                                                                                                                 | One removable chip (`key`, `label`, `onRemove`) / value → chip-label function.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `UrlStateAdapter`                                                                                                                                                                                                                                                                                                        | The router seam: `getSearch()`, `setSearch(search, { push? })`, `subscribe(onChange)`.                                                                                                                                                                                                                                                                                                                                                                                                               |
| `SavedView`                                                                                                                                                                                                                                                                                                              | `{ name, search }` — one captured view.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `FilterDef` / `FilterType` / `FilterOption` / `FilterOptionsSource` / `FilterAiOptions`                                                                                                                                                                                                                                  | The declarative filter surface (see [FilterDef](#filterdef)), including what the assistant may see.                                                                                                                                                                                                                                                                                                                                                                                                  |
| `FilterTypeSpec` / `FilterTypeRegistry` / `FilterWidgetKind`                                                                                                                                                                                                                                                             | One registered type / the immutable registry / which built-in widget to draw. Register types with `TableFeatureHost.registerFilterType` / `extendFilterType`.                                                                                                                                                                                                                                                                                                                                        |
| `FilterWidgetRenderProps`                                                                                                                                                                                                                                                                                                | Props a custom `FilterTypeSpec.render` receives.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `CellProps<TRow>`                                                                                                                                                                                                                                                                                                        | `{ row, rowIndex }` — what a `Cell` component receives.                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `SortDirection` / `SortLevel`                                                                                                                                                                                                                                                                                            | `"asc" \| "desc"` / one entry in the multi-sort chain.                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `Direction`                                                                                                                                                                                                                                                                                                              | `"ltr" \| "rtl"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `ColorScheme`                                                                                                                                                                                                                                                                                                            | `"light" \| "dark" \| "auto"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `PaginationMode`                                                                                                                                                                                                                                                                                                         | `"infinite" \| "paged" \| "auto"` (`"auto"` resolves by viewport: mobile → infinite).                                                                                                                                                                                                                                                                                                                                                                                                                |
| `FilterValue` / `ExtraFilters`                                                                                                                                                                                                                                                                                           | One URL-round-tripped filter value / the keyed bag of them.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `ColumnMetadata<TRow>` / `ColumnModel<TRow>`                                                                                                                                                                                                                                                                             | The neutral column the engine reads, and its alias on the main entry. `ColumnDef` is the React column that extends it.                                                                                                                                                                                                                                                                                                                                                                               |
| `ColumnModelFilter<TRow>` / `ColumnModelEditor`                                                                                                                                                                                                                                                                          | A neutral column's declarative filter and editor, before a binding narrows them — `ColumnDef` narrows both to `ColumnFilter` and `CellEditor`.                                                                                                                                                                                                                                                                                                                                                       |
| `DisplayValue`                                                                                                                                                                                                                                                                                                           | What a binding stores for a cell it will render — a primitive, or an object only that binding understands. The engine hands it back untouched and stringifies it only when it is already a primitive. React's faces of these say `ReactNode` instead.                                                                                                                                                                                                                                                |
| `MobileCardRenderer<TRow>`                                                                                                                                                                                                                                                                                               | The neutral mobile-card renderer. A React table wants `ReactMobileCardRenderer`, whose field values are `ReactNode`.                                                                                                                                                                                                                                                                                                                                                                                 |
| `SummaryRowFn<TRow>`                                                                                                                                                                                                                                                                                                     | Map a set of rows to per-column summary cells — one shape for `summaryRow` and `groupAggregates`. The React face of core's neutral `GroupAggregatesFn`, so its values are `ReactNode`.                                                                                                                                                                                                                                                                                                               |
| `AngularComputedColumnSpec<TRow, TValue>`                                                                                                                                                                                                                                                                                | Input to `computedColumn` from `@adapttable/angular`: the neutral spec with an Angular `column`.                                                                                                                                                                                                                                                                                                                                                                                                     |
| `ReactComputedColumnSpec<TRow, TValue>`                                                                                                                                                                                                                                                                                  | Input to `computed` from `@adapttable/react`: the neutral spec with a React `column`.                                                                                                                                                                                                                                                                                                                                                                                                                |
| `ReactFormulaColumnsResult<TRow>`                                                                                                                                                                                                                                                                                        | What `buildFormulaColumns` from `@adapttable/react/formula` returns — the neutral result with `ColumnDef` columns.                                                                                                                                                                                                                                                                                                                                                                                   |
| `ReactColumnGroupDef<TRow>`                                                                                                                                                                                                                                                                                              | A parent header whose children are React `ColumnDef`s. Available from `@adapttable/react` and `@adapttable/react/adapter`.                                                                                                                                                                                                                                                                                                                                                                           |
| `ReactUseColumnLayoutResult<TRow>`                                                                                                                                                                                                                                                                                       | `useColumnLayout`'s result over React columns.                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `ReactMobileCardField<TRow>` / `ReactMobileCardModel<TRow>` / `ReactMobileCardRenderer<TRow>`                                                                                                                                                                                                                            | One card field / a card's model / a custom card body, with `ReactNode` values rather than the neutral model's `DisplayValue`. See [mobile cards](./mobile.md).                                                                                                                                                                                                                                                                                                                                       |
| `ReactColumnResizeHandleProps` / `toReactColumnResizeHandleProps`                                                                                                                                                                                                                                                        | Resize-handle props typed for a React element / convert the neutral props to them. For adapter authors, from `@adapttable/react/adapter`.                                                                                                                                                                                                                                                                                                                                                            |
| `TableEngineConfigPatch<TRow>`                                                                                                                                                                                                                                                                                           | Live configuration a binding replays onto a committed engine: the incremental query options plus `locale`, `paginationMode`, `page` and `limit`.                                                                                                                                                                                                                                                                                                                                                     |
| `CapabilityPlan` / `CapabilityStaging`                                                                                                                                                                                                                                                                                   | A governed write's side-effect-free proposal / whether a capability honours `commit: "stage"`. See [AI integrations](./ai-integrations.md).                                                                                                                                                                                                                                                                                                                                                          |
| `CapabilityPartial`                                                                                                                                                                                                                                                                                                      | Whether a capability's `execute` applies `plan.payload` rather than its own arguments, and may therefore be offered for row-by-row approval. Defaults to `"unsupported"`. See [agent capabilities](./agent-capabilities.md).                                                                                                                                                                                                                                                                         |
| `ApprovalSubject` / `ApprovalResult`                                                                                                                                                                                                                                                                                     | What a reader is asked to confirm — the rows a write touches, or the operation behind a write that enumerates none / what they decided: a boolean for the whole write, or the positions they approved. See [agent capabilities](./agent-capabilities.md).                                                                                                                                                                                                                                            |
| `SharedApproval`                                                                                                                                                                                                                                                                                                         | The assistant's own approval defaults — the policy string it already took, or `{ policy, presentation }`. An action overrides either field on its own through `ai`. See [agent capabilities](./agent-capabilities.md).                                                                                                                                                                                                                                                                               |
| `SortableValue`                                                                                                                                                                                                                                                                                                          | Comparable primitive returned by a sort-value extractor.                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `SortByOption`                                                                                                                                                                                                                                                                                                           | `{ value, label }` for the mobile sort-by select.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GetCellSpan` / `GetCellSpanArgs` / `TableBodyCell` / `BodyCell` / `CellSpanRequest` / `CellSpanAppearance`                                                                                                                                                                                                              | Span callback / `{ row, column, rowIndex, columnIndex, sectionRows, sectionRowIndex }` / one rendered body cell on the main / adapter entry / `{ colSpan?, rowSpan? }` / `"merged" \| "plain"`. See [row and column spanning](./row-spanning.md).                                                                                                                                                                                                                                                    |
| `ExtraRow` / `TableExtraEntry` / `ExtraEntry` / `ExtraRowKind`                                                                                                                                                                                                                                                           | Host-injected slot / the spliced main-entry / adapter-entry shape / `"separator" \| "fullWidth"`. See [full-width and separator rows](./full-width-rows.md).                                                                                                                                                                                                                                                                                                                                         |
| `insertExtraRows` / `insertExtrasBeforeRows` / `extraRowsForSection` / `isExtraEntry` / `extraRowsArmed` / `EXTRA_ROW_PARTS` / `EXTRA_OVER_SPAN_ROW_STYLE` / `EXTRA_OVER_SPAN_STYLE` / `extraHostFillStyle` / `extraCountBeforeRowIds` / `inflateBodyCellRowSpans` / `extraCoveredTableSlots` / `extraUncoveredColSpans` | Splice extras into a `kind`-tagged list / splice named extras in front of a pin section / extras whose target sits in this section / narrow one / whether any were asked for / the part names kits stamp / lift an extra above a continuing span / extra cell padding and RTL align / the host `rowStyle` fill for that extra's person / count extras in front of ids / grow a row span so extras do not drop the last person / slots an extra would leave open / uncovered colSpans for that extra. |
| `RowStyle` / `RowHeight`                                                                                                                                                                                                                                                                                                 | Per-row style callback / a number or `(row, index) => number`. See [row styling and heights](./row-styling.md).                                                                                                                                                                                                                                                                                                                                                                                      |
| `resolveRowStyle` / `resolveRowHeight` / `rowStyleSignature`                                                                                                                                                                                                                                                             | Merge style + height / read one height / memo digest of the resolved style.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `rowStyleArmed` / `estimateFromRowHeight`                                                                                                                                                                                                                                                                                | Whether either hook was passed / virtualizer `estimateSize` from `rowHeight`.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `RowPinState` / `RowPinSide`                                                                                                                                                                                                                                                                                             | `{ top, bottom }` id lists / `"top" \| "bottom"`. See [row pinning](./row-pinning.md).                                                                                                                                                                                                                                                                                                                                                                                                               |
| `RowPinningState` / `RowPinLabels`                                                                                                                                                                                                                                                                                       | Headless pin state and the three action strings.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `ExportCsvProp`                                                                                                                                                                                                                                                                                                          | The configuration accepted by `exportCsv()`: `true`, an `ExportCsvOptions`, or absent. See [export](./customization.md#export).                                                                                                                                                                                                                                                                                                                                                                      |
| `WidthColumn`                                                                                                                                                                                                                                                                                                            | A column reduced to what width resolution reads — its `key` and declared `width`.                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GroupedHeaderAlign`                                                                                                                                                                                                                                                                                                     | Alignment of a spanning group header: `"start"`, `"center"` or `"end"`. See [column groups](./column-groups.md).                                                                                                                                                                                                                                                                                                                                                                                     |
| `BuildGroupedFlatModelOptions`                                                                                                                                                                                                                                                                                           | What `buildGroupedFlatModel` flattens — `rows`, `groupBy`, `columns`, `getRowId` and the collapse/aggregate options. See [row grouping](./row-grouping.md).                                                                                                                                                                                                                                                                                                                                          |
| `HorizontalOverflow`                                                                                                                                                                                                                                                                                                     | `useHorizontalOverflow`'s result — a callback `ref` and `overflowing`, true only while the content is wider than its wrapper.                                                                                                                                                                                                                                                                                                                                                                        |
| `FeatureNoticeAppearance`                                                                                                                                                                                                                                                                                                | How an inert feature already looks to the person at the table: `"off"`, `"disabled"` or `"one-page"`.                                                                                                                                                                                                                                                                                                                                                                                                |
| `SESSION_ATTR`                                                                                                                                                                                                                                                                                                           | `data-adapttable-header-filter` — the attribute tying a header filter's trigger to its overlay, so one editing session is identifiable across both. See [filtering](./filtering.md).                                                                                                                                                                                                                                                                                                                 |
| `TableCommandOptions`                                                                                                                                                                                                                                                                                                    | What `tableCommands` needs for the table-wide entries: labels, plus `onPrint` / `onExport` / `onClearFilters` and `hasFilters`.                                                                                                                                                                                                                                                                                                                                                                      |
| `UseShortcutsOptions`                                                                                                                                                                                                                                                                                                    | What `useShortcuts` needs: `enabled`, the `shortcuts` list, `onCommand`, and where to listen.                                                                                                                                                                                                                                                                                                                                                                                                        |
| `ValidationCheckResult`                                                                                                                                                                                                                                                                                                  | The outcome of `EditValidationState.check` — `allowed`, and `error` when it is not. See [cell editing](./cell-editing.md).                                                                                                                                                                                                                                                                                                                                                                           |
| `editableCellController`                                                                                                                                                                                                                                                                                                 | Derives one cell's editing controller. Returns `mode: "display"` whenever the host passed no `onCellEdit`, so a table that never opted in renders exactly as before.                                                                                                                                                                                                                                                                                                                                 |
| `FeatureHostState`                                                                                                                                                                                                                                                                                                       | The registrations a feature's `setup` collected — filter types, queued patches, menu factories, side-panel entries — as the table reads them. See [feature composition](./features.md).                                                                                                                                                                                                                                                                                                              |
| `FilterTypeExtend`                                                                                                                                                                                                                                                                                                       | One queued `extendFilterType` patch: the `type` being extended and the `patch` merged onto its spec.                                                                                                                                                                                                                                                                                                                                                                                                 |
| `ColumnMenuActionFactory`                                                                                                                                                                                                                                                                                                | A plugin's extra column-menu actions, appended after the built-ins.                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `ContextMenuItemsFactory`                                                                                                                                                                                                                                                                                                | A plugin's extra context-menu entries, appended after the built-ins.                                                                                                                                                                                                                                                                                                                                                                                                                                 |

## Development warnings

Misconfiguration warns once per message in development (silent in
production):

- no data tier, or both `source` and `data` provided;
- duplicate column keys (sorting, selection, and column layout all target
  keys), checked by `warnDuplicateColumnKeys(columns)` on
  `@adapttable/core/binding` in every binding;
- unresolvable sorts (no matching column, or a non-primitive accessor without `sortValue`);
- a column `filter` whose key is also defined in the `filters` array (the array wins);
- `options: "auto"` on a tier with no full dataset, and async options that fail to load;
- two tables sharing a URL namespace without distinct `urlKey`s;

## Companion types

Every documented hook and component exports its option/result/prop types
under predictable names — `useFoo` ships `UseFooOptions` (and
`UseFooResult` where the return type is named), a component `Foo` ships
`FooProps` — and each companion follows its owner's stability tier. The
full set: `UseDataTableOptions`, `UseFrontendDataOptions`,
`UseServerDataOptions`, `UseTableDataOptions` / `UseTableDataResult`,
`UseTableUrlStateOptions`, `UseSavedViewsResult`, `UseSelectionOptions`,
`UseColumnLayoutOptions`, `UseColumnLayoutStorageStateOptions` /
`UseColumnLayoutStorageStateResult`, `UseColumnLayoutUrlStateOptions` /
`UseColumnLayoutUrlStateResult`, `UseRowPinningUrlStateOptions` /
`UseRowPinningUrlStateResult`, `UseQuerySourceOptions` (`selectPage` plus
optional `selectorKey` to re-project unchanged pages),
`UseActiveFilterChipsOptions`,
`UseExtraChipsOptions`, `UseBulkActionRunnerOptions`,
`UseBulkBarStateOptions`, `UseInfiniteScrollOptions`,
`UseScrollToTableTopOptions`, `UseTableVirtualizationOptions`,
`MountStaggerOptions`.

## The adapter contract

Everything the eight built-in React adapters are made of ships from its own
entry point, **`@adapttable/react/adapter`** — the same public surface a
ninth adapter would use; there are no private channels. Same package,
same semver promise as the main entry. This tier is aimed at adapter
authors; app code rarely (if ever) imports from it:

```ts
import { useDataTableShell, paginationSlots } from "@adapttable/react/adapter";
```

A handful of names stay on the main entry even though adapters also use
them, because app-facing signatures reach them (`PinSide` in the column
layout state, `PaginationInfo` from `computePagination`, the
`useDataTable` prop-getter payload types, `ResolvedPaginationMode`,
`TableLayout`).

**Orchestration.** `useDataTableShell(props, renderAutoForm)` is the whole
shared engine behind a batteries-included `<DataTable>` — it resolves the
data tier, builds the declarative-filter runtime, wires the chrome, and
returns the `tableProps` / `toolbarProps` bundles
(`DataTableShellTableProps`, `DataTableShellToolbarProps`,
`DataTableShellChromeProps`).
`renderedRowsOf(chrome): readonly TRow[]` returns the same data-row inventory
published by the runtime: grouped leaf rows, tree entries, or source rows.
Native renderers can map row IDs to that inventory for reorder controls even
when their widget inserts group headers or windows the displayed rows. Keep
the widget's structural indexes separate from these data-row indexes.
`useStickyToolbarLayout`
and `resolveStickyToolbar` park search and page-size with a sticky header.
`DataTableShellProps`
is its kit-agnostic prop surface. `tableRenderModel(props)` / `TableRenderModel` derive the
shared render prelude from `SharedTableRenderProps`; `TableBodyRegion`
names which body region renders (desktop rows, mobile cards);
`VirtualTableRow` is one materialized virtual row/card entry.
HTML kits assemble the desktop table through `useDesktopTableAssembly`
(`DesktopAssemblyOptions` / `DesktopAssemblyProps` in,
`DesktopTableAssembly` out) and `createDesktopRow` — wiring, not pixels.
The reserved chrome widths are `DESKTOP_SELECTION_WIDTH`,
`DESKTOP_EXPANSION_WIDTH`, `DESKTOP_ACTIONS_WIDTH` (override via
`DesktopChromeWidths`). The plan names `DesktopHeaderLeaf`,
`DesktopTablePin`, `DesktopRowWiring`, `DesktopRowSlot`, `DesktopBodySlot`,
`DesktopGroupSlot`, `DesktopGroupEntry`, `DesktopExtraSlot`, and
`DesktopVirtualPadSlot`. Ant Design stays on its native `<Table>`. See
[customization](./customization.md#desktop-table-assembly).
`useResolvedAdapter` resolves the URL backend the way the shell does;
`PageSelector` projects a fetched page to rows, an optional total, and
optional `facets`, and
`InfiniteQueryLike` is the minimal `useInfiniteQuery` shape
`useQuerySource` reads (structural — TanStack Query stays a type-only
peer).

**Render plumbing.** The prop-getter payload types (`TableElementProps`,
`RowElementProps`, `CellElementProps`, `SearchInputElementProps`,
`SortButtonElementProps`, `RowClickProps`) name what `useDataTable`'s
getters and `rowClickProps` return. Pinning: `PinSide` / `PinnedSide` /
`PinOffset` / `PinLeads` describe the layout, `nextPinSide` cycles a
column's pin, `pinActionLabel` labels the action, and
`pinnedDataCellStyle` / `pinnedEdgeCellStyle` / `pinnedColumnWidth` /
`PinnedCellStyle` compute direction-aware sticky styles. Pager math:
`paginationSlots` / `paginationItems` build the windowed pager model
(`PaginationSlot`, `PaginationItem`, `PaginationInfo`). Column chrome:
`ColumnMenuChromeProps`, `ColumnMenuSlotProps`, `ColumnMenuRow`, `ColumnMenuLabels`,
`ColumnDragState`, `ColumnDragRowAttrs`, `ColumnDropProps`,
`ColumnRowDragProps`, `ColumnReorderKeyProps`,
`ColumnResizeHandleProps` and `COLUMN_DND_MIME` power the column menu's
reorder/resize/pin rows. `columnResizeHandleProps(columnKey, onResize, label,
options?)` accepts `ColumnResizeHandleOptions`, whose optional `signal` ties a
custom handle to its owner. Aborting cancels pending drag frames, removes the
handle's document listeners, and makes retained pointer, keyboard and autosize
callbacks inert. Existing callers can omit the options. The handlers read
`ResizePointerEventLike`, `ResizeKeyEventLike` and `ResizeHandleEventLike`, which
a DOM event and every framework's event satisfy. Toolbar glue: `SearchInputState` (debounced
search binding), `FilterTriggerToggle` (popover/drawer trigger
handlers). Editing/grouping glue: `focusEditorOnMount`,
`notifyLayoutChange` (announce a responsive layout change right before
publishing it; once the table edits, it keeps the active editor's focus and
caret across the change), `preserveEditorFocusOnLayoutChange` (capture the
active editor before a DOM replacement and restore its focus and caret after
paint), `openEditorFromCell` (hand a double-click anywhere in a cell, or a click
under `editActivation: "click"`, to that cell's edit button),
`rowEditingSignature`, `HeaderGroupCell`, `HtmlGroupedHeaderCell`, `headerGroupRow` /
`headerGroupRows` / `htmlGroupedHeaderPlan` / `groupedHeaderChildRule` /
`groupedHeaderCellStyle` / `groupedHeaderLabelStyle` / `groupedHeaderAlign` / `columnGroupStubStyle` / `COLUMN_GROUP_STUB_WIDTH`, `columnGroupHeaderCaption`. Each adapter mounts `ColumnGroupToggle` /
`ColumnGroupToggleProps` over `ColumnGroupToggleChrome` /
`ColumnGroupToggleChromeProps` / `ColumnGroupToggleSlots` /
`ColumnGroupToggleButtonProps`. Shared
utilities: `logicalAlign` (logical → physical alignment),
`mergedCellStyle` (spreadsheet merge paint for a spanned cell),
`cellSpanMark` (`"2x1"` on the origin),
`cellFlashAttr` / `rowFlashSignature` (`data-flash` on a patched cell),
`resolveMobileLabel` (a card field's caption), `isSelectedCell` (whether a
cell's props put it inside the selected range, for a kit applying its own fill),
`shallowEqualByKeys`, `resolveVirtualRows`, `SHARED_DESKTOP_ROW_KEYS`,
`DEFAULT_CARD_SIZE_PX`, `useKeyedVirtualization` / `KeyedVirtualization`
(virtualize an opaque keyed list, e.g. grouped entries),
`useMountStagger` (the `animate` stagger),
`DesktopTableChrome` / `DesktopTableChromeProps` /
`DesktopTableChromeClassNames` / `DesktopTableHosts` and `MobileCardsChrome` /
`MobileCardsChromeProps` / `MobileCardsChromeClassNames` / `MobileCardsHosts` /
`MobileCardSlot` (the one desktop table and mobile card list every kit fills
with its own elements and controls), `mobileCardSlots` / `MobileCardSlotKit` /
`MobileCardEntry` / `MobileCardListProps` / `MobileCardGrouping` /
`MobileCardGroupEntry` (the card
list's order, pinned totals, groups, extra rows and each card's list-item
attributes, drawn with the kit's card host and body), `MobileCardBodyProps` /
`mobileCardPropsEqual` (a card body's inputs and its memo comparator), `KitEnvironment` / `withKitEnvironment`
(the direction, locale, labels and density a kit read from its UI library,
with the table's own props winning), `useLocaleLabels` (that library
locale's labels, loaded on demand), `useKitLocaleLabels` (the same for a
table's `features`: the language without the assistant's strings, plus the
strings of each composed feature that brings its own),
`withAssistantLocaleLabels` (gives a kit's assistant or approval feature the
loader of the assistant's strings, for a kit that follows its library's
language), `ReducedMotionScope` (marks a table whose
UI library turned motion off),
`useOverlayTransition` / `OverlayTransition` (turns an `open` boolean into
`{ rendered, state }` — `rendered` outlives `open` by one exit so an overlay
has something to animate on the way out, and reduced motion skips both edges),
`OVERLAY_MOTION` (the durations and curves the unstyled, shadcn, Base UI and
Radix drawers share),
`useEscapeClose` / `EscapeCloseOptions` (close an overlay on Escape wherever
focus is, since kits disagree about when they do it themselves — pass
`ignoreWithin` a selector for controls inside that answer the key first, so
one Escape closes one layer),
`commitOrCancelKeys(onCommit, onCancel)` (Enter and Escape of a one-line
field, left to an input method while it composes),
`useLatest(value)` (a stable object whose `current` is the value of the last
committed render, for handlers, effects and ref callbacks),
`useEventCallback(callback)` (a stable function that calls the latest render's
callback; call neither during render),
`useOpenForQuestion(question)` (the open state of a panel that also opens by
itself when a new question arrives, such as a move that needs confirming),
`createRowActionIcons(glyphs)` with `RowActionGlyphs` and
`createRowEditIcons(glyphs)` with `RowEditGlyphs` (the glyph of a row's
control: the host's own first, then the kit's), `rowEditIconsIn(Frame)` (the
same with the shared pencil, check mark and cross), `pathGlyph(Frame, ...paths)`,
`dotsGlyph(Frame, ...centers)` and `verticalDotsGlyph(Frame)` (a glyph of
paths, of dots, or of the three dots of a "more" button, in the kit's own SVG
frame),
`filtersFormOf(Tree, Fields, widgets)` with `FiltersFormTreeProps` and
`FiltersFormFieldsProps` (the filters panel's body, from the kit's condition
builder and its simple fields),
`filterOpOptions(ops, labelKeys, labels)`,
`headerFilterBooleanOptions(labels)` and `relativeTokenEditor(token, labels)`
with `HeaderFilterOption` and `RelativeTokenEditor` (what a filter field's
operator, yes/no and relative-date selects offer and store),
`toggledItem(items, item)` (a list with an item added or taken out),
`loadingLineWidth(column)` (the width of a placeholder line, the first column's
the longest) and `LoadingStatus` (says to a screen reader that rows are loading,
for placeholder rows inside a table),
`isComposingKey(event)` (whether a key belongs to an input method, in Safari
too),
`isFromOtherPopup(root, target)` (whether a key was pressed in a popup that does
not hold the table),
`isFromPopup(element, target)` (whether an event that reached an element comes
from a dialog, menu or list opened there, drawn inside it or through a portal),
`useMenuKeyboard` / `MenuKeyboard` (focus, arrows, Home, End and Escape for a
context menu drawn in an element with no menu keyboard of its own),
`placeMenuAtPoint(menu, at)` (opens a menu at the pointer, moved back inside the
window), `floatMenu(menu, list, place)` with `FLOATING_MENU_STYLE` and
`PlaceFloatingMenu` (the open list of a native `<details>` menu beside its
button, on the browser's top layer; returns what ends it),
`assistantButtonStyle(part)` / `TableAssistantControlStyle` (the 56 px
launcher),
`restoreFocusSoon` (hand focus back to the control an overlay was opened
from, reclaiming it once if the kit's own focus handling drops it, and
leaving focus a reader moved elsewhere alone), `returnFocus(triggerRef)` (focus a
menu's trigger once the menu has gone, unless somebody has taken the focus),
`focusWasDropped(trigger)` (whether nobody has), and the inline icon set
(`FiltersIcon`, `SearchIcon`, `EyeIcon`, `GripIcon`, `PinIcon`,
`ExpandChevron`, `sortArrow`). Row reorder chrome (on each adapter):
`RowReorderHandle`, `RowReorderHandleProps`, `RowReorderButtons`,
`RowReorderButtonsProps`. Layout: `RowReorderHandleChrome`,
`RowReorderButtonsChrome`. Also `RowReorderAnnouncer`,
`rowReorderSignature`, `REORDER_COLUMN_WIDTH`,
`ROW_DND_MIME`. Row pin chrome: `rowPinSignature`, `rowSourceIndex`,
`pinnedRowStickyStyle`, `pinnedRowCellStyle`, `pinnedRowPart`,
`pinnedRowSticky`, `orderedCardEntries`,
`bindMobileCardList`, `mobileCardListStyle`,
`useOffsetHeight`, `PINNED_TOP_PART`, `PINNED_BOTTOM_PART`.

A kit hands the binding one typed set of primitives and the binding draws each
feature's controls from them. `KitPrimitives` is the whole set (`Button`,
`IconButton`, `TextInput`, `Select`, `Checkbox`, `Popover`, `Menu`, `Text`) and
`KitPrimitivesOf<...>` the subset one factory needs; their props are
`KitButtonProps`, `KitIconButtonProps`, `KitTextInputProps`, `KitSelectProps`
(`KitOption`), `KitCheckboxProps`, `KitPopoverProps` (its trigger receives
`KitTriggerProps`), `KitMenuProps` (`KitMenuItem`) and `KitTextProps`, with
`KitButtonVariant`, `KitTone` and `KitDataAttributes` shared between them. One
factory per feature control returns the component the kit exports:
`createFindBar`, `createRowEditActions`, `createBatchEditBar`,
`createAgentApproval`, `createTreeToggle`, `createTreeCell`,
`createColumnGroupToggle`, `createGroupMoreButton`, `createRowReorderHandle`,
`createRowReorderButtons`, `createEditableCellSlots`, `createFilterHeaderRow`
and `createFilterHeaderControl`. `createRowReorderHandle` and `createRowReorderButtons` take
either the primitives the shared keyboard move menu draws with or the kit's
own `MoveMenu`; `createFilterHeaderRow` and `createFilterHeaderControl` take a `KitFilterHeader`: the primitives, with either a popover for the shared multiple choice or the kit's own `Multi`. `MobileTarget` is the context a mobile card list sets, and `useMobileTarget`
returns the 44 px touch-target style inside it; `POINTER_TARGET` is the 24 px style of a small button outside it. `OVERLAY_LAYER` holds the z-index of what a kit floats: `panel`, `list` and `modal`. `PortalContainerProvider` and `usePortalContainer` hand overlays the element to open in while the table is fullscreen. `PressArea` goes around a small
button's glyph and lets a press within 24 px of it count, without a style on the
button; a button that clips its overflow clips the area too.

`TableComposition` draws one table from a kit's pieces: it builds the
announcers, the toolbar with its saved-views and columns menus, the bars
under it, the body for the state the data is in, the side panel, the footers
and the overlays, and hands them to the kit as `KitTableFrameProps`. A kit
passes a `KitTable` (its `Frame`, toolbar, body, skeleton, empty, error and
pager renderers) and props shaped as `KitTableProps`, which adds
`KitTableSlots` and `KitTableClassNames` (root, toolbar, table, card, footer
and the host's `tableFooter`) to the shell's props; its toolbar receives
`KitToolbarProps`, whose `loadsMore` says the table loads its next page as it
scrolls. The frame receives the table's `density`, and the skeleton renderer a
`KitSkeletonShape`: whether the body will be cards, whether rows have
actions, and `inTable` when the placeholder is rows inside the kit's own table.
`loadingLine` draws one placeholder line for the rows of a table whose header
stays while they load. `KitLoadingProps` and `KitErrorProps` are what a kit's own placeholder
and load-failure components take.

A kit's desktop table and mobile cards draw each optional control with
`FeatureSlot` and its slot key (`TREE_CELL`, `TREE_TOGGLE`, `FILL_HANDLE`,
`EXPAND_TOGGLE`, `FILTER_HEADER`, `ROW_EDIT_ACTIONS`, `ROW_REORDER_HANDLE`,
`ROW_REORDER_BUTTONS`, `COLUMN_GROUP_TOGGLE`, `COLUMN_HEADER_RENAME`,
`COLUMN_SELECT`, `GROUP_HEADER_ROW`, `GROUP_HEADER_CARD`), so a table that omits
the feature omits the component; `fallback` is what the position draws when no
feature fills it. `CellContent` draws a body cell's content:
`cellDisplay(column, row, rowIndex)`, or the editable cell a composed editing
feature puts in its place.

`createColumnMenu(kit, useLook)` returns the Columns menu drawn with a kit's
button, icon button, text input, select, popover, text and divider
(`KitDividerProps`). `useLook` is the kit's hook for `KitColumnMenuLook`: the
spacing of the panel, heading, search, bulk row, column rows, submenu and
rename form, and the colour of the drop line; `fixedRow`, when given, spaces the rows of the columns the table injects (row reorder, actions) apart from column rows. A kit whose text input draws its own label and
error passes a `RenameField` (`KitRenameFieldProps`) for the rename form; the
field receives the part names its label, input and error carry
(`KitRenameFieldParts`). `flatItem` puts each column's controls straight in its
`column-menu-item`, which then takes the row's style and drag wiring, and
`footerDivider: false` drops the rule above the size and reset buttons. `panelInset` is the height the kit's popover adds around the panel (its padding, border and gap from the trigger), kept clear of the window's edge when the panel's height is set by the room below the trigger. An
optional `usePartClass` (`KitUsePartClass`) gives the host's class to the
elements the menu draws itself. Every kit's menu names the panel
`column-menu-panel`, its title, search, bulk row, each item (the injected
reorder and actions rows too, marked `data-reorder` and `data-actions`) with
its grip, visibility, label, pin and more controls, the submenu, the rule
`column-menu-separator`, and the `column-menu-auto-size` and
`column-menu-reset` buttons; visibility and pin carry `data-active` while on,
and the label `data-hidden` while its column is hidden.

`createColumnHeaderRename(kit, useLook)` returns a column header's rename
control: a button beside the caption that swaps the caption for the same
rename form, and the announcer that reports the new name. The kit gives its
button, icon button, text input and text, an optional `RenameField`, and the
button's `editIcon`; `useLook` returns `KitHeaderRenameLook`, the spacing of
the control, the form and its buttons, and `buttonFirst` to put the button before the caption; it also takes `usePartClass`. Enter in the field saves.

`createSavedViewsMenu(kit, useLook)` returns the saved-views menu: a button
that opens a panel listing the saved views — a click applies one and closes the
panel, the trailing button deletes it — above a row that saves the table's
current state under a typed name and keeps the name field focused for the next
one. A rule separates the list from that row while there is a list. A line
above that row says when a change was not kept. The kit gives its button, icon
button, text input, popover and divider, the delete button's `deleteIcon`, and
an optional `Text` that draws that line; `useLook` returns `KitSavedViewsLook`,
the spacing of the panel, the rows, the rule, the save row and the name field.
An optional `usePartClass` gives the host's class to the panel, rows and save
row; the rule is `views-divider`, and the button carries `data-active` while
the panel is open.

`createPaginationFooter(footer)` turns a kit's footer into the `PaginationFooter` an app places itself, fed by `usePagination(link)`.

`createPager(kit)` takes a `KitPager` and returns the table's footer (`KitTable.footer`): the
page-size choice (none in a grouped table, where every row is on one page),
the range shown (none while there are no rows), "page n of m" and the page
controls, laid out by the kit's `Frame` (`KitPagerFrameProps`). The kit gives
its `RowsPerPage` (`KitRowsPerPageProps`), a `Caption` and its `Pages`
(`KitPagesProps`); the pager reads only what `KitPagerView` names from the
finished table. A kit without its own pagination component builds `Pages`
with `createPageButtons(kit, look)`: previous, the first, last and nearby page
numbers with an ellipsis where pages are skipped, and next, the current page
filled and marked `aria-current="page"`, spaced by `KitPageButtonsLook`.

`createChecklistFilter(kit, look)` returns a kit's checklist filter
(`KitChecklistFilter`): the search field, the "select all" and "clear"
buttons and one labelled checkbox per value with its count, from the kit's
text input, button and checkbox. A checkbox with a label puts `rootPart` and
`style` on its labelled root. `KitChecklistLook` gives the buttons' variant
and each checkbox's layout in the wrapping list.

`createDesktopTable(kit)` builds the desktop table: every row with its
leading rails, column-window spacers, data cells and actions rail, the
detail row, the header leaves and groups, the virtual spacers and the column
summary. A `KitDesktopTable` gives the kit's `Row` (`KitDesktopRowProps`),
`Cell` (`KitDesktopCellProps`, by `KitDesktopCellKind`), `HeaderCell`
(`KitDesktopHeaderCellProps`, by `KitDesktopHeaderCellKind`), summary `Foot`,
`SortLabel` (`KitSortLabelProps`) and an
optional `HeaderCaption` that draws an unsortable column's caption and tooltip
with the kit's own tooltip, the
rail `widths`, a `usePaint` hook returning `KitDesktopPaint` (from
`KitDesktopRowState` and `KitDesktopLeafState`), and a `useChrome` hook for the
table elements around the rows; the component takes `KitDesktopTableProps`. A paint's `group` styles the header over a group of columns (`KitDesktopGroupCell`), starting from the style every kit shares (`KitGroupHeaderStyle`, given the kit's hairline colour); `columnGroups()` and `collapsibleColumnGroups()` draw it. A paint may set `summaryCell`, the type of a pinned total row's cells (semibold when absent), `captionRow`, the row that holds a heading's caption, and `classHighlight`, when the kit marks selected and matched cells by class alone. `pinnedSurfacePaint(surface)` returns the `rail` and `cell` of a paint for a kit whose pinned surfaces are one colour. `selectedRowStyle(tint)` is the style of a selected row, and `tintedSurface(surface)` the background of a pinned cell that shows its row's tint. An optional `usePartClass` hook (`KitUsePartClass`, which `createMobileCards` also takes for each field's row, the actions and detail boxes, and the tree and reorder controls) gives the host's class for the parts the binding draws itself (caption control, header actions, resize handle, tree, reorder, column-select and column-group controls). Rails and headers carry `data-pinned` while they stick, header cells `data-sticky` while the header sticks, leaf headers `data-sorted`, and virtual spacer rows `virtual-spacer`.

`createMobileCards(kit)` builds the card list the same way: each card's
regions (`KitCardRegions`: tree, select, expand, the fields or the host's
card, reorder, row editor, actions, detail) and the field grid. A
`KitMobileCards` gives the kit's `CardFrame`, `FieldLabel` and `FieldValue`
(`KitCardTextProps`), card `Select` (`KitCardSelectProps`),
`SummaryCard` (`KitSummaryCardProps`: the `totals` laid out as a card's
fields are, and the `fields` as `KitSummaryField`) and where it goes, a `useLook`
hook returning `KitCardsLook`, the card element's props and the list
elements; the component takes `KitMobileCardsProps`.

`createToolbar(kit)` builds the toolbar in its fixed order: the host's start
slot, the field `search()` fills, the sort choice `cards()` fills, the host's
toolbar content, the button and popover `filters()` fills, the saved-views and
columns menus, the features' extras, add-row, the host's end slot and
rows-per-page. A `KitToolbar` gives the kit's `Frame` (`KitToolbarFrameProps`),
`Button` and `RowsPerPage` (`KitRowsPerPageProps`).

`createFiltersControl(kit)` builds the toolbar's filters button and the wiring
of its popover. A `KitFiltersControl` gives the kit's `FiltersButton`
(`KitFiltersButtonProps`) and whether its popover anchors to the button or wraps
it. Pass the result to `createAdapterFiltersFeature` as `FiltersControl`; it
fills `FILTERS_CONTROL` (`FiltersControlProps`).

`createAdapterSearchFeature(SearchField)` turns the kit's search field
(`KitToolbarSearchProps`) into `search()`, which fills `SEARCH_FIELD`
(`SearchFieldProps`).

`createSortChoice(kit)` builds the sort choice from a `KitSortChoice`: the
kit's `SortSelect` (`KitToolbarSortProps`) and `Button`.
`createAdapterCardsFeature` (`AdapterCardsComponents` in) turns it and the
kit's card list into `cards()`, which fills `CARDS_BODY` (`CardsBodyProps`,
drawn by a `CardsBodyDraw`) and `SORT_CHOICE` (`SortChoiceProps`).

`urlState()` and `savedViews()` keep the view in a query string. They publish it
under `QUERY_STRING_VIEW` as a `QueryStringView`: the adapter, the table's key and
what makes its store (`CreateViewStore`). Without them the view is in memory.

A table the binding draws is a `TableCore` (`TableCoreOptions` in):
`UseDataTableResult` without the search box, which the field holds itself.

`createGroupHeader(kit)` returns `GroupHeaderRow` and `GroupHeaderCard`: a
group's toggle (none on a footer or "show more"), select-all, label, count,
and its subtotals under their columns on a row (`KitGroupRowProps`) or
captioned on a card (`KitGroupHeaderProps`). A `KitGroupHeader` gives the
kit's desktop `Row` and `Cell`, `Checkbox`, `Toggle` (`KitGroupToggleProps`),
`Text` (`KitGroupTextProps`, by `KitGroupTextKind`), `Card`
(`KitGroupCardProps`), `MoreButton` and a `useLook` hook returning
`KitGroupLook`.

One factory per toolbar control a feature adds, so a table carries only the
controls of the features it composes: `createUndoRedoButtons(Button, Group?)`,
`createExportCsvButton(Button, Surface)` (with the kit's surface for a long
export's progress), `createPrintButton`, `createDensityButton`,
`createFullscreenButton`, `createCommandPaletteButton` and `createFindButton`,
each from the kit's toolbar button. A primitive button marked `busy` shows the
kit's working state and takes no presses.

`createRowActionButtons(kit)` returns a row's actions
(`RowActionButtonsProps`): which show, why one is disabled, the confirm
before a destructive one, keeping the press off the row, and a strip of
buttons or one menu. A `KitRowActions` gives the kit's `Action`
(`KitRowActionProps`), `Strip`, `Menu` (`KitRowActionMenuProps`, items as
`KitRowActionItem`) and `iconFor`. `createAdapterRowActionsFeature(RowActions)`
turns it into the kit's `rowActions()` (`AdapterRowActionsFeature`) and
`createAdapterRowPinningFeature(RowActions)` into its `rowPinning()`, whose pins
share the place. Both fill `ROW_ACTIONS` (drawn by a `RowActionsDraw`), once in a
row's trailing cell and on its card.

`createCellEditor(kit)` returns the editor of the cell being edited
(`CellEditorProps`): it picks a checkbox, multi-select, select or input for
the column, keeps Enter, Escape and Tab in the editor, commits a tick at
once, and hides the validation message while the cell is in conflict. A
`KitCellEditors` gives `Checkbox` (`KitCellCheckboxProps`), `MultiSelect`,
`Select` (`KitCellEditorProps`), `Input` (`KitCellInputProps`) and
`rendersError`, true when the kit's inputs draw the message.
`createEditableCell({ Editor, slots, rendersError })` returns the cell that
shows its value until editing starts (`EditableDataCellProps`).

`createBulkBar(kit)` returns the bulk action bar: hidden with nothing
selected, the count, the offer to extend a full page to every matching row
(and to clear it), each action's confirm, scope and unavailable reason, and
the error after a failed run. A `KitBulkBar` gives `Frame`
(`KitBulkBarFrameProps`), `Text` (`KitBulkTextProps`, `KitBulkTextKind`) and
`Button` (`KitBulkButtonProps`, `KitBulkButtonKind`). `mergeRefs(...refs)` hands one element to several refs, for a kit control that takes a ref from its overlay and the binding's `elementRef`.
`createAdapterSelectionFeature(Checkbox)` returns the kit's `selection()` (an
`AdapterSelectionFactory`) and
`createAdapterBulkActionsFeature` (`AdapterBulkActionsComponents` in) its
`bulkActions()`. Both fill `ROW_CHECKBOX`, once for each row and the header, and
take a `provider` for a library that draws the selection column itself.

**Bulk actions.** `useBulkBarState` / `BulkBarState` /
`BulkBarChromeProps` derive everything a bulk-action toolbar renders
(selected ids, in-flight action, the "select all matching" banner);
`BulkActionOutcome` is a run's result and `bulkActionErrorMessage` its
failure text.

**Misc helpers.** `deriveSortByOptions` builds mobile "Sort by" options
from sortable columns; `toolbarSortOptions(sortByOptions, isMobile, derived)`
picks what the toolbar's sort select offers: the host's `sortByOptions` on any
layout, otherwise the derived options on the card layout and none on desktop;
`resolveColumns` fills declarative column defaults (humanized headers,
locale-resolved accessors);
`resolveDisabledReason` normalizes a row action's `disabled`;
`useSummaryCells` maps a `summaryRow` builder over the visible columns;
`ResolvedPaginationMode` is `paginationMode` after `"auto"` resolves;
`TableLayout` names which layout is rendering (desktop table or mobile
cards); `TableStateMutators` is the setter half shared by `TableSource`
and `useTableUrlState` — the same mutations exist whether state lives in
the URL, in memory, or behind a server query;
`localizedColumnPath`, `normalizeLocaleTag` and `resolveLocaleTag` are
the shared locale-resolution algorithm (see [i18n & RTL](./i18n-rtl.md)).

**Conformance.** `@adapttable/core/conformance` is the suite every built-in
adapter passes, with no test runner and no framework in it.
`tableConformanceTests(driver, harness)` returns the tests
(`ConformanceTest`) for a runner to register. A `ConformanceDriver` mounts
the table for a `ConformanceScenario` and returns a `ConformanceMount`; a
`ConformanceHarness` carries the runner's `expect` (`ConformanceExpectation`)
and DOM Testing Library's `fireEvent` (`click` and `keyDown`) and `waitFor`.
A scenario's `labels` (`ConformanceLabels`) are the host's words the table must
use. `CONFORMANCE_ROWS`
(`ConformanceRow`) and `CONFORMANCE_COLUMNS` (`ConformanceColumn`) are the
scenario data. [Testing an adapter](./building-an-adapter.md#testing) shows a
React driver.

A shared suite of your own runs the same way.
`collectConformanceTests(define)` hands `define` a `ConformanceRegistry` —
`describe` (`ConformanceDescribe`), `it` (`ConformanceIt`), `beforeEach` and
`afterEach` — and returns the flat `ConformanceTest` list it registered: each
name carries its `describe` path, and each run carries its group's hooks,
setup outermost first and teardown innermost first, after a failing test too.
A `ConformanceBody` is any test or hook body; one a `beforeEach` returns runs
after the test. `it.each` and `describe.each` register one entry per case,
filling `%s`, `%d` and `%i` in the name from the case's values, and `$key` from
an object case's field (a string quoted), and spreading an array case into the
body's arguments (`CaseArgs`).

## The AI packages

`@adapttable/ai` is React-free and model-neutral: it turns a live table into a
capability catalog an agent can read and call, and every protocol adapter below
is a view over that one catalog. `@adapttable/ai-react` is the binding that
mounts it on a React table. See [AI & agents](./ai.md), the
[HTTP contract](./ai-http.md) and
[protocol integrations](./ai-integrations.md).

### `@adapttable/ai` — the session and its catalog

`createAgentSession(options)` builds the session from a `CreateAgentSessionOptions`
description of the table: `AgentApply` is the write seam the host fills
(its optional `conditionToExtra` says how a filter type of your own stores a
condition; a live table answers it from its own filter types),
`AgentObservation` is what the table reports each time it is read, `AgentColumn`
/ `AgentFilter` / `AgentFilterOption` describe its shape, `AgentLimits` and
`AgentPolicy` its bounds, and `AgentRowAddressing` / `RowAddressScope` say how a
row may be named. The result is an `AgentSession`: `buildManifest` renders its
`AgentManifest` (and per-column `AgentManifestAggregation` ids), `enabledKeys` lists what the table actually offers, and
`CAPABILITY_KEYS` / `CapabilityKey` are the built-in names.

A capability is a `CatalogEntry` backed by an `AgentCapabilityDefinition`.
`AgentCapabilityKind` is its effect class (`read`, `view`, `write`,
`destructive`), which is what decides how much ceremony a call needs;
`CapabilityFamily` and `familyOf` group related keys for one-round discovery,
capped at `MAX_FAMILY_GUIDES`. `CapabilityGuide` is the per-capability
instruction, read with `guideOf` and `summaryOf`;
`AgentCapabilityContext` is what a custom capability's handler receives, and
`CapabilityPartial` / `CapabilityPlan` / `CapabilityStaging` describe work a
capability can stage rather than apply at once. `JsonSchema` and
`validateSchema` are the argument contract. Calls return an `ExecuteResult`
(`WriteExecuteResult` for writes, with `WriteRowResult` per row) or an
`ExecuteError`. `AgentColumnAuthoring` is the column-level authoring a table
author supplies.

**Controlled model delivery.** When a binding supplies `settleApply`, the
optional `AgentCapabilityContext.whenApplied()` waits for this call's earlier
apply requests. Use `await context.whenApplied?.()` before an intermediate
`observe()` or an operation that must follow a controlled update. `AgentApply`
setters keep their void-compatible signatures; the session also waits for
queued requests before returning the final execute result.

A confirmed change reports the captured revision in both the execute envelope
and the built-in result. A genuine no-op keeps its revision. Use the returned
revision for the next call; a custom observation may use non-unit increments.
An unconfirmed target returns `apply-not-confirmed`, and an intervening
source or table change rejects the call. Once an apply callback has run, its
idempotency key cannot invoke it again, including after cancellation or replay
cache eviction.

**Discovery.** `discover(request, source, limit?)` answers a `DiscoveryRequest` with a
`DiscoveryResult` drawn from a `DiscoverySource`, so a model asks once instead
of being handed everything. `createDiscoveryCache` memoizes it as a
`DiscoveryCache`, holding `DEFAULT_CACHE_GUIDES` guides across
`DEFAULT_CACHE_VERSIONS` contract versions.

**Context.** `buildAgentContext(session, options, inputs)` (also on the
narrower `@adapttable/ai/context` entry) renders an
`AgentContext` from `AgentContextOptions` and `AgentContextInputs`;
`AgentContextProfile` picks how much to send — `full` by default, bounded only
by `MAX_CONTEXT_BYTES`, with `DEFAULT_COMPACT_TOKENS` the budget `compact` opts
into, a guide left out carries
a `DeferralReason` saying which of the two cut it, and `ContextIncludeError`
names an `include` entry the table does not publish. `ContextCapability` and
`ContextColumn` are the rendered pieces, `AgentContextContract`,
`AgentContextView` and `AgentContextSelection` the halves a request carries.
`renderAgentContext(context)` turns it into the prompt text and
`agentInstructions(input)` writes the general rules beside it from an
`AgentInstructionsInput`; `agentSystemPrompt` composes the two.
`sampleColumnValues` and `sampleColumns` give a model real values to match on,
bounded by `SAMPLE_CAP`, with `matchesType` deciding what is worth sampling.
Row values reach a model only inside `rowProvenance`'s
`RowProvenanceEnvelope`, which marks them untrusted; `RowWindow`,
`RowWindowRow`, `RowReadQuery`, `RowRef`, `RowKeyRef`, `RowPositionRef` and
`ResolvedRow` are the read surface behind it.

**Approval.** `sharedApproval` and `resolveApproval` turn a `SharedApproval`
into a `ResolvedApproval`. A turn opens with `openTransaction`, collects
`PendingApproval`s, records answers with `recordDecision`, settles them with
`settleDecisions` and ends at `closeTransaction`; `ApprovalTransaction`,
`ApprovalSubject`, `ApprovalOutcome` and `ApprovalResult` are its types.
"Always allow" is deliberate rather than sticky: `createApprovalMemory` holds an
`ApprovalMemory` scoped to a contract version, `mayAlwaysAllow` says whether a
capability is eligible, and `assertAlwaysAllow` validates an `AlwaysAllowInput`
against the live catalog at build time, raising `ApprovalAlwaysAllowError` on a
key no table offers — a typo opts nothing in silently.

**Assistant.** `createTableAssistant(inputs)` (also on the narrower
`@adapttable/ai/assistant` entry) is the headless conversation
store: `TableAssistantInputs` configures it, `TableAssistantStore` is the
handle and `TableAssistantSnapshot` the value a view renders, holding
`AssistantMessage`s and an `AssistantStatus`. A turn is an `AssistantTurn` in an
`AssistantConversation` of `AssistantExchange`s, produced by an
`AssistantPlanner` or carried by an `AssistantTransport` (`AssistantRequest` in,
`AssistantTransportReply` out). `AssistantAction`, `AssistantProposal` and
`WriteProposal` are what it asks to do, `AssistantOutcome` /
`AssistantOutcomeStatus` how it ended, and `AssistantUnresolved` why it could
not. `AssistantQuestion`, `AssistantQuestionOption` and `AssistantAnswer` are
the question channel. `AssistantSuggestion`s are filtered by
`eligibleSuggestions` and checked by `assertUniqueSuggestions`;
`CapabilityPresentation` says how a capability is shown. Every turn is given an
`AssistantTurnInput` — an `AssistantSendInput` when the reader asked (its
`audio` an `AssistantAudio` clip when `sendClip` sent a recording) and an
`AssistantResumeInput` when it is rejoining — and a transport that names work
outliving its connection through `onResumable` hands back an
`AssistantResumeHandle` that `resume` takes. `AssistantInterruption` says which
of the three ended a turn no reply ended. A capability says how far it has got
through `CapabilityProgress` on its execution context; the session names the
call and passes it on as `AgentProgress`. Receipts come from
`receiptFromResult` / `receiptsFromResults` as `AssistantReceipt`s with an
`AssistantReceiptStatus` and `AssistantReceiptSubject` — `subjectFor` builds
one for a built-in capability, as `AssistantReceiptTerm` pairs of column label
and formatted value — and `turnStatus` reads the `AssistantTurnStatus`.

**Assistant bindings.** A framework binding of the assistant maps its own
options and the table's feature state with `tableAssistantInputs(options,
table)`: `AssistantBindingOptions` are the options it reads, where a panel
outside the table passes `approval`, `progress` and an `AlwaysAllowedState`,
and `AssistantTableState` is what a panel inside the table reads from feature
state. `tableAssistantFields(snapshot, store)` is the `TableAssistantFields` a
panel renders, its undo offer an `AssistantUndoView` — `assistantUndoView`
builds one from an `AssistantUndoOffer`.

**Undo.** `planUndo` turns a finished turn into an `AssistantUndo` of
`UndoCall`s, or an `UndoBlock` saying why not (`isUndoBlock` narrows it,
`undoBlocked` explains it); `runUndo` applies one, and `AssistantUndoOffer` is
what the panel shows.

**The table binding.** `TableAgentBridge` is how a host receives live updates —
a session to attach, a manifest to publish, a pending approval, a reader for the
live view, and an `AlwaysAllowedState` naming what the reader has agreed to stop
being asked about, with the `revoke` that takes one back. The panel reads those
back as `AssistantAllowance` entries — one per capability, each carrying the
name the table knows it by. A binding states what its own runtime offers through
`ObservationInputs` and `agentObservation` turns that into the observation a
session reads the table through, so every binding answers "what can this table
do" the same way. `contractFingerprint` and `contractVersion` identify the
contract a backend was sent, `displayProposals` and `ProposalResolver` render
proposed writes.
`observationFromNeutral`, `agentColumnsFromNeutral`, `readRowsFromNeutral`,
`resolveRowFromNeutral`, `monotonicRevision`, `revisionToken`,
`LiveObservationOptions`, `NeutralQueryOverlay` and `TableAgentColumnPatch`
build that observation from the neutral engine, and `agentFiltersFromDefs` with
`FilterCatalogColumnPatch` build the filter half. Aggregations are described by
`AgentAggregations`, `AgentAggregationsPatch`, `AgentAggregationColumn` and
`AgentAggregateOperation`, and applied with `aggregationsFor` /
`applyAggregations` over `AggregationInputs` and `AggregationState`. Cell writes
are `AgentCellEdit`s.

**A live table runtime.** `bindLiveSession(inputs)` binds the `TableRuntime` a
binding publishes to one `AgentSession`: it reads the runtime view as the
observation, serves row reads and row resolution from it, and applies view
changes and cell writes through the view's own setters, with the host's `apply`
callbacks laid over them. `LiveSessionInputs` carries the binding's
`TableAgentRuntimeOptions`, the runtime, a `RevisionCounter` from
`createRevisionCounter`, and the binding's flush, approval and progress hooks;
`viewRevisionStamp` is the stamp that counter moves on. It includes column
layout, row and column pinning, and selection even when the view carries a
neutral table. Set-like selection and hidden-column values use a stable order.
Runtime selection may expose `allMatching` and `acrossPages`; these describe
the current scope and do not authorize additional row access.

`flush(run)` invokes a binding-owned setter and reconciles synchronous state.
For controlled model updates delivered later, optional `settleApply(capture)`
returns `void` or `Promise<void>`. Call `capture(reconcile?)` once after model
delivery, optionally passing synchronous reconciliation. Return the delivery
promise when it is asynchronous, so the hook completes after capture. A late
capture after cancellation or session retirement does not invoke reconciliation.
The capture verifies the authoritative model; resolving the hook alone does
not confirm delayed persistence.

This delivery path covers binding-owned `hideColumn`, `setColumnOrder`,
`moveColumn`, `pinColumn` and explicit `setSelection` requests. Explicit host
`apply` overrides retain their return-value and promise acknowledgment
semantics. Bindings whose setters commit synchronously can omit `settleApply`.

`viewInputsFromRuntime` reads the same view in the shape the context builder
takes, and `sampledColumns` names the columns whose author asked for live
values. For approvals, `readerResolver` is the `ProposalResolver` over the
runtime view, `capabilityKind` and `alwaysAllowFor` are what `mayAlwaysAllow`
is asked with, `perItemRefusal` refuses every undecided row with the reader's
stated reason, and `exclusionKey` makes an exclusion list comparable.
`@adapttable/ai-react`'s `tableAgent` is this binding for React.

**A table agent controller.** `createTableAgentController(inputs)` is everything
a binding's table agent does on top of that session, with no framework in it:
it parks a write on the table's own approval surface, remembers what the reader
waved through, republishes a changed manifest, announces approvals to the
bridge, samples the columns that asked, and offers the table to a browser agent.
`TableAgentControllerInputs` carries the binding's live
`TableAgentControllerOptions` (the runtime options plus `bridge` and `webmcp`,
narrowed by `TableAgentWebMcpOptions`), its runtime and its commit hooks.
The controller and `TABLE_AGENT_STATE` are also on `@adapttable/ai/agent`, an
entry that does not carry `registerWebMcpTools`: through it, the WebMCP
registrar loads only when a table sets `webmcp`.
Its optional `settleApply` has the same delivery contract as `LiveSessionInputs`;
the controller forwards it to the live session. It complements
`flushAdmission`, which delivers pending state before a call is admitted.
The `TableAgentController` it returns has `subscribe` and `getState` — a
`TableAgentState` holding the session, the open approval, the always-allow
list, progress and a `TableAgentViewReader` — plus `sync`, called after each
commit, and `disconnect`, called when the table goes away. `tableAgent` in
`@adapttable/ai-react` is a thin subscriber to it.

**Row and bulk actions.** `tableActionCapabilities(declared, source)` turns a
table's `DeclaredTableActions` into one `AgentCapabilityDefinition` per action,
keyed `rowAction.<key>` or `bulkAction.<key>`, for
`createAgentSession({ capabilities })`; the `TableActionSource` supplies the
live actions, rows and selection each time one plans or runs.
`tableActionSignature(declared)` changes when the offered set does — keys,
labels, confirmation and approval. See
[agent capabilities](./agent-capabilities.md#row-and-bulk-actions).

**Streaming.** `createStreamReply` emits `AgentStreamEvent`s of
`AgentStreamEventKind`, capped at `MAX_STREAM_EVENTS`; `splitRecords` and
`parseStreamRecord` read them back, and `AgentStreamError` is the failure.

**What a table's pages are.** `agentPagination` turns what a binding can say
about its own source — `PaginationInput`: the current page and size, the sizes
the host offers, the counted total for the _current query_ where there is one,
whether a page number may be named — into an `AgentPagination`. It divides the
page count from the total and works out whether a further page exists; anything
unknowable is left absent rather than guessed, so "there is no next page" stays
distinct from "nobody counted". `pageRefusal` and `pageSizeRefusal` answer
whether a requested page or size can be served, in a sentence naming both
sides. The session checks both before the host is called, so a page past the
end is refused rather than reported as a move that happened.

**What a table can do.** `agentObservation` decides that once, for every
binding: a capability is available when the host wired a callback for it or the
runtime already offers it. A binding states its own half — `ObservationInputs`,
carrying `RuntimeOperations` for what the runtime does by itself, the host's
`AgentApply`, an `ObservedPolicy` and an `ObservedView` — and reads the answer
back. The page and size it publishes come from the `AgentPagination` it
carries, so the bound a session enforces and the pages a model is told about
are the same number by construction.

**When the context will not fit.** A `compact` build, or any build given a
`tokenBudget`, budgets the whole payload.
Column descriptions that do not fit are named in `selection.deferredColumns`
and fetched with `columns.describe`; a deferral says which kind of thing it was
through `DeferralKind`. A `tokenBudget` the caller chose that nothing can
satisfy raises `ContextBudgetError`, which names the floor the table costs with
everything deferrable already deferred.

### `@adapttable/ai/json` and `/openai`

Two shapes of the same catalog: JSON Schema tool definitions, and OpenAI
function tools whose names are mapped by `openAiToolNameMap` because the
provider's naming rules are narrower than a capability key.

### `@adapttable/ai/http` — the wire contract

`agentHttpJsonSchema` is the published request schema as a
`JsonSchemaDocument`, and `AGENT_HTTP_LIMITS` / `AgentWireLimits` are its
bounds. A reply carries `AgentHttpToolCall`s and answers them with
`AgentHttpToolResult` / `AgentHttpToolFailure`, whose payload is an
`AgentHttpToolValue` (`isToolValue` narrows it); `AgentHttpAnswer` is the text,
`AgentHttpQuestion` with `AgentHttpQuestionOption` the question channel,
`AgentHttpAudio` a spoken turn, and `AgentHttpUnresolved` a turn that stopped.
`AgentTurnError` is the typed failure. `PhaseState` is the phase-bound
execution record that makes a replayed call identical rather than repeated.
Contract pinning is a `PinRecord` with a `PinStatus`, held for
`DEFAULT_PIN_TTL_MS` across at most `DEFAULT_PIN_CONNECTIONS` connections, and
acknowledged with an `AgentHttpPinAck`.

### `@adapttable/ai/webmcp` — in-page tools

`registerWebMcpTools(session, options)` publishes the catalog on
`document.modelContext` — `ModelContextLike` is the shape it needs, so a test
or a polyfill can stand in. `WebMcpOptions` configures it, `WebMcpRegistration`
is the handle, and each `WebMcpTool` carries `WebMcpAnnotations` derived from
the capability's own `kind` rather than authored twice. Results are a
`WebMcpResult` of `WebMcpContent`.

### `@adapttable/ai/mcp` and `/mcp-apps` — MCP servers and embedded views

`toMcpToolList(session)` and `toMcpResourceList(session)` render an
`McpToolList` and `McpResourceList` with `McpListMeta`, each tool carrying
`McpToolAnnotations`; `mcpToolResult` returns an `McpToolResult` of
`McpContent`.

MCP Apps puts a real table inside the conversation. `mcpAppResource(session, options)`
declares an `McpAppResource` at a `mcpAppUri` with the `MCP_APP_MIME` type and
an `McpAppSecurity` policy `mcpAppCsp` renders; `McpAppResourceOptions`
configures it and `withMcpAppMeta` / `mcpAppToolMeta` attach the metadata that
binds a tool to its view. Inside the frame, `createMcpAppBridge(options)` speaks
JSON-RPC over an `McpAppChannel` to the host: `McpAppBridge` is the handle,
`McpAppBridgeOptions` configures it, `McpAppHostCapabilities` is what the host
admits to, and `McpAppToolInput` / `McpAppToolOutcome` report the host's own
tool traffic. `approveThroughHost` and `askThroughHost` route approval and
questions to the host's UI as an `McpAppElicitRequest` of
`McpAppElicitOption`s, answered with an `McpAppElicitResult`.

### `@adapttable/ai/ag-ui` — the AG-UI protocol

`aguiTransport(options)` is an `AssistantTransport` over an `AgUiConnection`;
`AgUiOptions` configures it. `aguiTools(session)` renders the catalog as
`AgUiTool`s named by `aguiToolName`. A run takes an `AgUiRunInput` of
`AgUiMessage`s and streams `AgUiEvent`s to an `AgUiRunOutcome`; an
`AgUiInterrupt` pauses for approval or a question and is answered with an
`AgUiResume` carrying an `AgUiResumeStatus`. `statePatch` emits RFC 6902
`JsonPatchOperation`s for shared state, and `AgUiProtocolError` is a malformed
or failed run.

### `@adapttable/ai/ai-sdk` — the AI SDK UI message stream

`aiSdkTransport(options)` is an `AssistantTransport` over an `AiSdkConnection`
configured by `AiSdkOptions`; `aiSdkTools(session)` renders `AiSdkTool`s named
by `aiSdkToolName`, and `aiSdkCapability` maps a tool name back to its
capability. The route sends `AiSdkRequest`s and streams `AiSdkPart`s —
`AI_SDK_STREAM_VERSION` is the version this adapter speaks and
`assertAiSdkVersion` refuses a stream it does not understand. Tool results go
back as `AiSdkToolOutput`s and approvals as `AiSdkApprovalResponse`s;
`AiSdkProtocolError` is a malformed or failed stream.

### `@adapttable/ai/voice` — dictation and clips

`createSpeechInput(options)` returns a `SpeechInput` whose `SpeechState` holds a
`SpeechStatus`. `SpeechMode` picks between the browser's own recognizer and
recording an audio `SpeechClip` for a backend to transcribe;
`SpeechInputOptions` and `VoiceOptions` configure it, and `rememberLanguage` /
`readRememberedLanguage` keep the reader's dictation language between visits.
`createSpeechSession(read)` is dictation for one composer across the options it
lives through: a `SpeechSession` keeps one controller while the mode and the
offered languages stand, `sync`s to new ones and `release`s the microphone, and
its snapshot is the `SpeechSessionView` a composer draws, read from
`SpeechSessionOptions`. `speechLanguages` is what a composer offers,
`speechSessionKey` what identifies the controller it needs, and
`SPEECH_UNSUPPORTED` the state of a composer with no microphone.

### `@adapttable/ai-react` — the React binding

`tableAgent` mounts a session on a live table and `useTableAssistant` drives the
conversation, exposing the same `TableAssistantStore` and
`TableAssistantSnapshot` as the headless store, including its `AssistantQuestion`
and `AssistantAnswer` channel. `useSpeechInput(options)` is the hook form of the
speech input, taking `UseSpeechInputOptions`.

### The pieces in core and react

`@adapttable/core` exports `ColumnAiOptions` — the per-column `ai` block a
table author writes to describe a column to a model.
`@adapttable/core/binding` exports
`BUILTIN_AGGREGATE_LABELS`, the English names of the built-in aggregate
functions, and `aggregationNames(labels)`, the same names in the table's
language, so a surface naming an aggregate reads the same word the table
shows.

`@adapttable/react/adapter` exports what an adapter needs to render the
assistant: `AGENT_VIEW_STATE` / `AgentViewState`,
`AGENT_ALWAYS_ALLOW_STATE` / `AgentAlwaysAllowState` and
`AGENT_PROGRESS_STATE` / `AgentProgress` — how far a running capability has
got — are the shared state keys,
`TableAssistantLanguageChipProps` is the dictation-language slot, and
`SpeechInputHandle` / `SpeechInputState` / `SpeechInputStatus` are the
structural view of a speech input — structural so that `@adapttable/react`
describes dictation without depending on `@adapttable/ai`.

The rendered assistant carries two blocks an adapter draws itself:
`TableAssistantQuestionView` with its `TableAssistantQuestionOption`s is a
question waiting on the reader, and `TableAssistantUndoView` is the offer to
put back what the last turn changed. `TableAssistantResumableView` says there
is work a released connection left running, which the panel offers to rejoin,
`TableAssistantProgressView` is how far a running capability has got, and
`TableAssistantAllowanceView` is one capability the reader stopped being asked
about.

`deriveRuntimeOperations` reads which view operations a live runtime offers by
itself, for a binding projecting them into `@adapttable/ai`'s
`agentObservation`. It reports what the runtime does; what that means for a
capability is decided there, once, rather than per binding.

## The Angular AI binding

`@adapttable/ai-angular` is a public, opt-in Angular binding over
`@adapttable/ai`. See
[Angular getting started](./angular/getting-started.md) for installation guidance.
Importing the Angular table or its native kit does not load an agent controller
or a transport.

- `tableAgent(options)` mounts the neutral table-agent controller. Options can
  be a signal: policy and callbacks stay current without recreating the table.
  `TableAgentOptions`, `TableAgentBridge`, `TableAgentColumnPatch` and
  `SharedApproval` describe that boundary. `TABLE_AGENT_STATE` publishes the
  live session. Removing the table releases subscriptions, parked approval,
  bridge announcements, pending sampling and WebMCP registrations.
- `injectTableAssistant(options)` returns a signal of `TableAssistantState`;
  `TableAssistantOptions` supplies the session, transport, optional host-owned
  transcript/open state, context, suggestions and resume handle. Sending,
  cancellation, receipts, questions, interrupted turns, resume and undo use
  the same neutral controller as other bindings. Explicit host context and
  always-allow inputs override table feature state.
- `injectSpeechInput(options)` returns a signal of the structural
  `SpeechInputHandle`. `SpeechInputOptions`, `VoiceOptions` and `SpeechClip`
  describe browser dictation or a backend recording, live draft/clip callbacks,
  offered languages and locale. Recognized words update the draft without
  automatically sending it; destruction releases the input.
- HTTP, JSON, OpenAI, MCP, MCP Apps, WebMCP, AG-UI and AI SDK integrations still
  come from `@adapttable/ai`'s existing subpaths. Angular changes the mounting
  lifecycle, not the transport or protocol. The `angular-ai-*` examples show
  each path against a real native Angular table.

## Angular assistant and approval controls

The binding's `AdaptTableAssistantChrome` renders a `TableAssistantProps` view
through required `TableAssistantSlots`; `TableAssistantChromeProps` also names
those controls. `TableAssistantNode` is Angular template/text/icon content,
with `TableAssistantFace` / `TableAssistantAvatars` for the speaker marks and
`TableAssistantMenuItem` for menu entries. Slot contracts are
`TableAssistantButtonProps`, `TableAssistantComposerProps`,
`TableAssistantMenuProps`, `TableAssistantPanelProps`,
`TableAssistantSheetProps`, `TableAssistantWindowProps`,
`TableAssistantBadgeProps` and `TableAssistantLanguageChipProps`.
`TableAssistantPresentation` selects floating, panel or sheet, while
`TableAssistantBoundary` selects the viewport or containing table.

`AdaptAssistantContent`, `AdaptAssistantMessage`, `AdaptSpeakerMark`,
`AdaptAssistantWorking`, `AdaptAssistantAlwaysAllowed` and
`AdaptAssistantReceipt` render core's message, status, receipt and allowance
models. `AdaptAssistantComposer` takes `AssistantComposerProps`; it preserves
IME input and Shift+Enter, and sends on an unmodified Enter. The
`injectConversationScroll` / `ConversationScroll` pair follows new messages
only while the reader remains near the end. `FLOATING_MIN_WIDTH`,
`floatingFits`, `floatingStyle`, `launcherStyle` and
`injectAssistantFloatingFits` adapt core's placement to Angular.
`createAdapterTableAssistantFeature` fills `TABLE_ASSISTANT` with the kit's
component. Shared kit wiring exports `accentTableAssistantProps`, `assistantSelectValue`,
`assistantTextareaValue`, `assistantExamplesSelect`, `tableAssistantButtonInlineStyle`,
`commandPaletteInputValue`, `closeDialogOnEscape`, `AdaptCommandEmpty`,
`BOOTSTRAP_AGENT_APPROVAL_SLOTS`, `AdaptBootstrapApprovalButton`, `AdaptBootstrapApprovalAction`,
and `AdaptBootstrapApprovalList`. The native table accepts optional `assistant` props for that slot,
or a host can render the component beside the table.

What both Bootstrap kits draw with Bootstrap's own classes comes as components, each with one
`props` input:

- Editing: `AdaptBootstrapRowEditButton` and `AdaptBootstrapBatchEditButton`.
- Side panel: `AdaptBootstrapSidePanelFrame`, `AdaptBootstrapSidePanelTab` and
  `AdaptBootstrapSidePanelClose`.
- Header filters: `AdaptBootstrapHeaderFilterSearch`, `AdaptBootstrapHeaderFilterSelect` and
  `AdaptBootstrapHeaderFilterRange`.
- Command palette: `AdaptBootstrapCommandInput`, `AdaptBootstrapCommandItem` and
  `AdaptBootstrapCommandPaletteButton`.
- Assistant: `AdaptBootstrapAssistantBadge`, `AdaptBootstrapAssistantPanel` and
  `AdaptBootstrapAssistantWindow`.

`AdaptAgentApprovalChrome` takes `AgentApprovalChromeProps` and required
`AgentApprovalSlots`. `AdaptApprovalReviewChrome` shares the review body using
`ApprovalReviewChromeProps`, `ApprovalReviewSlots` and Angular
`AgentApprovalListProps`. `createAdapterAgentApprovalFeature` fills
`AGENT_APPROVAL`. Core's `approvalReview` supplies `ApprovalReview` and
`ApprovalReviewItem`; `AgentApprovalDecision`, `AgentApprovalOperation`,
`AgentApprovalProposal`, `AgentApprovalPending` and `AgentApprovalButtonProps`
keep host decisions typed. Exactly one of the table, widget or modal surfaces
owns a pending decision. Escape rejects; Enter is not blanket approval.

The `AGENT_APPROVAL_STATE`, `AGENT_ALWAYS_ALLOW_STATE`, `AGENT_PROGRESS_STATE`
and `AGENT_VIEW_STATE` keys carry `AgentApprovalPending`,
`AgentAlwaysAllowState`, `AgentProgress` and `AgentViewState` respectively.
The neutral `TableAssistantView` family describes the rendered conversation;
`assistantIsBusy` and `assistantIsUsable` remain core's status predicates.

`@adapttable/angular-unstyled/assistant` exports `AdaptTableAssistant`,
`tableAssistant`, `TABLE_ASSISTANT_SLOTS`, `AdaptAssistantButton`,
`AdaptAssistantInput`, `AdaptAssistantBadge`, `AdaptAssistantPanel`,
`AdaptAssistantSheet`, `AdaptAssistantWindow`, `AdaptAssistantLanguageChip`
and `AdaptAssistantMenu`. Approval exports are `AdaptAgentApproval`,
`agentApproval`, `AdaptApprovalButton`, `AdaptApprovalAction`,
`AdaptApprovalList` and `AGENT_APPROVAL_SLOTS`. These are native controls;
Chrome owns the structural parts, keyboard rules and localized labels.

`mobileCardRegionProps` from `@adapttable/react/adapter` supplies the mobile
list's native section attributes: its localized region name, bounded keyboard
scrolling and focus behavior. Kits keep their own card controls and rendering.

## The Angular binding

`@adapttable/angular` is the Angular binding for Angular 20 and newer. It
runs the same core stores and controllers as `@adapttable/react`, as
signals. It lays out structure — rows, cards, headers, keyboard wiring,
labels, live regions and part names — and every control a reader clicks
comes from a kit through a slot.

Adapter authors can extend `AdaptDataTableShell` for shared feature assembly,
source reconciliation, editing history and lifecycle. Its desktop/mobile
references implement `DataTableSurface`, which exposes the scroll element to
virtualization. `AdaptDesktopTableModel` and `AdaptMobileCardsModel` build live
header, row, field and custom-renderer plans while each kit renders its native
table or cards. `AdaptGroupHeaderRowModel` and `AdaptGroupHeaderCardModel`
provide group captions, aggregates and expansion props. `AdaptDesktopStructure`
and `AdaptMobileStructure` draw the shared desktop table and card list from a
kit's `AdaptDesktopSlots` / `AdaptMobileSlots` templates. A kit that declares its header-cell template inside
its table template marks it with `AdaptHeaderTemplate` and reads it from an
`AdaptHeaderTemplateSlot` it provides. `AdaptTableSurface` holds the inputs
and scroll box both structures and every kit body share;
`AdaptDesktopTableHost` and `AdaptMobileCardsHost` give a kit's table and card
components their structure's scroll box; `provideAdaptTableState()` provides
the find, palette and context-menu state a kit's data table needs; and
`scrollBoxStyle` is the scroll box's style rule.
`ADAPTTABLE_KIT_MOTION_OFF`, from `@adapttable/angular`, is the token a kit
provides when its UI library turns motion off.

`injectTableSurfaceHost(options)` returns a `TableSurfaceView`: the
structural view the compatibility shell and the lean host share.
`TableSurfaceHostOptions` is the rows, columns and features that host
composes. `editingBundleFor` builds the one editing bundle both the shell
and a feature mount use. A lean feature mount reads `SurfaceHandles` from
the `SURFACE_HANDLES` token. `SURFACE_OCCUPIED` (`SurfaceOccupation`) records
which of grid, grouping and editing the shell already created.
`SURFACE_GRID`, `SURFACE_GROUPING` and `SURFACE_EDITING` are the feature-state
keys a lean mount publishes. `injectTableSurfaceHost`,
`TableSurfaceHostOptions` and `TableSurfaceView` come from
`@adapttable/angular/adapter`; `editingBundleFor` and the surface tokens come
from `@adapttable/angular`.

For a library's overlays the adapter entry has `closeWithTable(list)`, which wraps
the library's `OverlayList` so the overlays a table opened close with its page, and
`whenTakenAway(element, leave)`, which tells one element the same;
`menuDisclosure(elements, injector)`, the open state (`MenuDisclosure`) of a toolbar
menu over its `MenuElements`; `injectHydrated()` and `injectDrawn()`, signals for
the browser's first drawing after a server's and for a component that is in the
page. The main entry has `injectElementId(kind)`, an id that is the same on both,
and `nextElementId(kind)`, the next one where nothing can be injected.

`AdaptAutoFilterFormModel` builds field plans. `AdaptTextFilterFieldModel`,
`AdaptRangeFilterFieldModel`, `AdaptSelectFilterFieldModel`,
`AdaptMultiSelectFilterFieldModel` and `AdaptBooleanFilterFieldModel` coordinate
field state and callbacks; `AdaptFilterOptionsModel` retains option-loading
state. `createFilterFieldId` supplies stable per-field label IDs. `filtersViewFor`
accepts `FiltersViewInput` and resolves a filter view for the shell. None of
these models supplies controls: adapters retain their inputs, selects,
checkboxes and custom renderers.

`AdaptColumnMenuModel`, `AdaptColumnMenuRowModel` and
`AdaptColumnMenuEdgeRowModel` coordinate menu search, column actions, rename,
order and start/end pins. The kit owns buttons and native popup integration.
`injectPopoverSpace({ origin, open, reserve })` returns a signal of available
room below an open origin, updating on resize and scroll; it does not position
or draw the overlay. `placeMenuAtPoint`, `floatMenu`, `FLOATING_MENU_STYLE` and
`PlaceFloatingMenu` place a kit's menus, and `injectTableHostDisplay()` is the
`display` of a part that may sit on a native table element.
A kit's card list takes `cardListStyle(tree)`, `CARD_GRID_STYLE`,
`CARD_GRID_COLUMNS`, `CARD_MIN_WIDTH_REM`, `CARD_CELL_STYLE`, `FULL_LINE_STYLE`,
`LINE_START_STYLE` and `CARD_LINE_ATTRIBUTE` from the same entry: as many equal
cards on a line as its width allows. `isDangerColor(color)` says whether an
action's colour names a destructive one, and `headerFilterLabel(def, labels)` is
the accessible name of a column's filter button.
`AdaptFilterHeaderRowModel` and `AdaptFilterHeaderControlModel` hold the inputs of
a kit's filter header row and of one compact header filter; the kit gives them its
`FilterHeaderSlots` and a template over `AdaptFilterHeaderChrome` or
`AdaptFilterHeaderControlChrome`.
`AdaptFilterOptionsError`, an element that takes a field's `error` and `labels`,
says under a filter that its choices did not load.
`AdaptFloatingDetails` opens the content of a native `<details>` in a table cell
above the table, and a press outside closes it.
`injectRowMoveMenuSession(options)` takes `RowMoveMenuSessionOptions` and returns
a `RowMoveMenuSession`, which closes a kit's row move menu after a choice and
answers its question once.
`injectBulkBarRunner(props)` returns a `BulkBarRunner`: it reads live bulk-action
labels and confirmation options when invoked and clears selection only on
success. `keepFocusNear(part, injector)`, called before a pressed control goes
away, hands focus to the control that takes its place in that part.
`savedViewsErrorText(error, labels)` is the line a kit's saved-views menu shows
while the views carry an `error`, `undefined` otherwise.
`watchClickedOpener(document)` (`ClickedOpener`) records the button a click
pressed, so a kit dialog or drawer hands focus back to it on close.

A panel drawn away from its button takes `adaptPanelFocus` (`AdaptPanelFocus`),
which focuses its first control once it shows, and a menu `adaptMenuKeys`
(`AdaptMenuKeys`), which walks its enabled entries with the arrows, Home and
End. `injectOutsidePress(root, close)` closes on a press outside `root`, and
`closeOnEscape(event, close)` on an Escape that then goes no further.
`injectLiveContextMenu(props)` is a kit's live context menu, and
`injectMenuAtPoint(menu, props)` keeps a menu element the kit draws itself at
the point it was opened. `injectMenuOutsidePress(menu, props)` closes a menu a
library places on a press outside it. `AdaptUnderTrigger` keeps a native panel
under its button, `AdaptNativeMoveMenu` makes a `<details>` a row's move menu, `injectHeaderFilterTrigger(props)` returns what a
header filter funnel draws (`HeaderFilterTrigger`), and `AdaptNativeSheet` and
`AdaptNativeExamples` make a native `<dialog>` and `<details>` the assistant's
sheet and examples menu. `AdaptAssistantBadge` and `AdaptAssistantPanel` are its
connection badge and in-flow panel as plain elements.
`rowActionItems(actions, row)` and `bulkActionItems(actions, ids)` list what a
kit draws as `ActionItem`s — icon, danger colour, reason and whether it is
disabled — and `AdaptActionIcon` draws the icon. `RowEditButtonSlotProps`
gives a row edit button its glyph or label (`RowEditButtonFace`), and
`FindButtonSlotProps` a find bar button its glyph. `AdaptFindField` and
`AdaptCommandField` sit on the input of a kit's find bar and command palette:
they take the focus, and hand on what is typed and pressed. A kit's slots read
`ContextMenuSurfaceSlotProps`, `ContextMenuItemSlotProps`,
`CommandInputSlotProps`, `CommandItemSlotProps`, `SidePanelFrameSlotProps`,
`SidePanelTabSlotProps` and `SidePanelCloseSlotProps`.

`isComposingKey(event)` says whether a key belongs to an input method, so an
overlay leaves its Enter and Escape alone, and `AdaptComposingKeys` keeps such a
key inside a panel whose library closes on any Escape.
`AdaptFieldEscape` makes a text field the innermost layer: its `(fieldEscape)`
answers an Escape while `[adaptFieldEscape]` is true, and the menu or dialog
around it closes on the next one.
See [building an Angular adapter](./angular/building-an-adapter.md).

- What starts open: `rowDetail` and `nestedTable` take `RowDetailFeatureOptions`
  (`defaultExpandedRowIds`, or `expandedRowIds` with `onExpandedRowIdsChange`
  to control the panels), `tree` takes `defaultExpandedIds`, and `grouping`
  takes `defaultCollapsedGroupIds`.
- `AdaptTableFeature.mount` receives a `FeatureMountContext`: the live runtime,
  Angular injector, per-table `FeatureState`, and synchronous `flush` /
  `flushAdmission` boundaries. `mountTableFeatures` accepts a feature list or
  signal, retains unchanged mounts and disposes replaced or removed mounts once.
  `createFeatureResources(injector)` returns `FeatureResources`: `reconcile`
  assembles a view, `use(key, dependencies, create)` retains a controller's
  injection scope while its dependencies are identical, and `dispose` releases
  all remaining scopes. Removed resources and the table's destruction also
  release their scopes. `tableFeaturesOf` combines injector-provided features
  with the table's own list; a later duplicate id wins for setup, options,
  rendering and mounting alike.
- A feature brings its own code to the table. `withFeatureImplementation`
  files an implementation on a feature under a `FeatureStateKey`, and
  `featureImplementation(features, key)` returns the one
  the composed features bring, a later feature winning. The table reads every
  optional feature's code this way, so a table bundles only the code of the
  features it composes. `FEATURE_IMPLEMENTATIONS` holds the keys:
  `editing` (`editingBundleFor`), `editableCell` (`editableCellController`),
  `editHistory` (`EditHistoryImplementation`, filed as
  `EDIT_HISTORY_IMPLEMENTATION`), `findInTable` (`FindInTableImplementation`,
  filed as `FIND_IN_TABLE_IMPLEMENTATION`), `exportCsv` (`injectExportCsv`),
  `rowReorder` (`RowReorderImplementation`), `grouping`
  (`GroupingImplementation`), `groupingPanel` (`GroupingPanelImplementation`),
  `rowPinning` (`RowPinningImplementation`), `tree` (`TreeImplementation`),
  `virtualize` (`VirtualizeImplementation`), `cards` (`CardsImplementation`:
  the kit's card `list` and its toolbar `sortChoice`) and `search`
  (`SearchImplementation`: the box's `field`, a `SearchField`
  (a `SearchInput` with its element's attributes), and the kit's
  `control`). Functions that run an
  implementation over the table travel under `groupingModel`,
  `groupingPanelModel`, `rowPinningModel`, `rowReorderModel` and `treeModel`.
  The row selection travels under `selection` (`selectionModel`, which reads a
  `SelectionTree` of nested rows), and the kit's
  checkbox for it under `selectionCheckbox`. The host's row actions travel under
  `rowActions` (`rowActionsModel`, a `RowActionsRuntime`), the kit's buttons for
  them under `rowActionButtons`, and its hint for a blocked action under
  `rowActionHint`. What the table draws for filters
  travels under `filtersView`. The built-in
  factories file these, and `withFeatureImplementation` adds the matching
  function to an implementation of your own, and what joins `findInTable` and
  `editHistory` to the table (`FindWiring` and `EditHistoryWiring`). What a
  table draws for groups and editing and what runs its export travel the same
  way, under `groupHeaders` (`groupHeaders`, from `GroupHeadersInput` to
  `GroupHeaderSlots`) and `groupedLayout` (`GROUPED_LAYOUT`, a `GroupedLayout`), and
  under `editingView` (`EDITING_VIEW_CODE`, an `EditingView`)
  and `tableExport` (`tableExport`, from `TableExportInput`). The status
  strip's props travel under `statusStrip` (`statusStrip`, from
  `StatusStripInput` to `StatusStripProps`), filed by `statusBar()` and
  `selectionStats()`: a feature of your own that fills `STATUS_BAR` extends one
  of them. The features that can be refused, and the strip, file
  `featureNotices` (`FEATURE_NOTICES`, a `FeatureNoticesImplementation`), which
  says which composed features cannot run and names them on the table's root.
  `rowDetail()` and `nestedTable()` file what opens a row under
  `rowDetailModel`; its `TableRowDetail` carries the `panel` component that
  draws one.
  `reusesServerRender` says whether a component hydrates markup a server drew. `feature(id, patch)` files the
  code of the options its patch sets: the filters' view for `filters` and
  `headerFilters`, and the column layout for `resizableColumns`,
  `enableColumnMenu`, `fitColumns`, `collapsibleColumnGroups` and `savedViews`,
  the row selection for `selectable` and `bulkActions`, what runs row actions
  for `rowActions`, the strip for `statusBar` and `selectionStats`, the open
  rows for `renderRowDetail` and `nestedTable`, and the notices for each option
  that can be refused. The filter engine travels under core's `FILTER_ENGINE`
  key. The adapter
  entry's `coreExportCsv`, `coreFilters`, `coreHeaderFilters` and
  `coreFindInTable` are the core factories with their implementations filed,
  for a kit to extend.
- A kit's `filters()` fills `FILTERS_CONTROL` with the toolbar's Filters button
  and the popover it opens. The component extends `AdaptFiltersControlHost`: a
  `#filtersTrigger` template draws the button, a `#filtersForm` one the form's
  slot, and `FiltersView.drawnWith` hands both (`FiltersControlParts`) to the
  overlay.
- `cardsFeature({ list, sortChoice })` is what a kit's `cards()` returns. The
  list extends `AdaptMobileCardsHost`; the sort choice extends
  `AdaptSortChoiceHost`, which holds its options and what a choice does.
- `searchFeature(control)` is what a kit's `search()` returns. The control
  extends `AdaptSearchHost` and binds `view().table.searchInputAttrs()`.
- `withSelectionCheckbox(feature, checkbox)` is what a kit's `selection()` and
  `bulkActions()` are built with: it files the row selection and the kit's
  checkbox, which extends `AdaptSelectionCheckboxHost`.
- `rowActionsFeature({ buttons, hint }, actions, options)` is what a kit's
  `rowActions()` returns (`RowActionsDrawn`, `RowActionsFeatureOptions`), and
  `withRowActionButtons(feature, buttons)` what its `rowPinning()` is built
  with. The buttons extend `AdaptRowActionsHost`, which holds the resolved
  actions, the host's own renderer and the labels.
- Angular kits turn the keyboard grid on by composing `cellNavigation()`.
  Filter placement is a feature option: `filters(defs, { mode })` and
  `headerFilters({ closeOnSelect })`.
  Row checkboxes come from the kit's `selection()` and `bulkActions()`.
  A kit's controlled `density` input
  overrides the chooser's state; `densityChange` reports requests and waits
  for the host to update the input. Omitting `density` keeps the chooser
  uncontrolled. Kits share core's `resolveDensity` and `requestDensityChange`,
  re-exported by the Angular binding.
- `TABLE_STORE` is the injection token of the table's one store
  (`createTableStore`); the table shell provides it and every stateful part
  of that table reads it, kit parts included.
- `createFeatureState`, `ADAPTTABLE_FEATURE_STATE` and `injectFeatureState`
  publish and read typed `FeatureStateKey` handles declared with
  `featureStateKey`. Tables and slots have isolated state scopes. An explicit
  publication refreshes readers even when a mutable handle's identity is stable.
- Toolbar controls read their feature's state: `injectDensityToolbar`,
  `injectFullscreenToolbar`, `injectExportToolbar`, `injectPrintToolbar` and
  `injectUndoRedoToolbar` return a signal of `DensityToolbar`,
  `FullscreenToolbar`, `ExportToolbar`, `PrintToolbar` or `UndoRedoToolbar`,
  published under `DENSITY_TOOLBAR_STATE`, `FULLSCREEN_TOOLBAR_STATE`,
  `EXPORT_TOOLBAR_STATE`, `PRINT_TOOLBAR_STATE` and `UNDO_REDO_TOOLBAR_STATE`;
  each key holds a signal. `SAVED_VIEWS_TOOLBAR_STATE` and
  `COLUMN_MENU_TOOLBAR_STATE` carry the two menus' props, which the
  `SAVED_VIEWS_ENTRY` and `COLUMN_MENU_ENTRY` toolbar entries draw; a kit
  adds each beside its menu fill. They live on `@adapttable/angular/toolbar`,
  so only a table that composes saved views or the Columns menu carries them.
  Inside a slot component, `[adaptSlot]` draws in that component's table when
  `[adaptSlotTable]` is left out. The toolbar outlet passes every
  entry `ToolbarEntrySlotProps`.
  `tableRuntimeFor` accepts a feature list or signal; retained runtime readers
  observe the current feature IDs. `RuntimeGrouping` and `RuntimeTableOptions`
  project the completed table's filtering, selection, layout, row pins, grouping/tree order, edits and actions
  through the neutral `TableRuntime` / `TableRuntimeView`.
- `injectFrontendData(options)` is the in-memory tier: it takes
  `FrontendDataOptions` (the rows, as a value or a signal, plus the URL-state
  options, and `isLoading`, `isFetching`, `error` and `refetch` to show when
  the rows came from a request) and returns a signal of the core
  `TableSource`.
- `injectLocalFrontendData(options)` is the in-memory tier with its view
  state in the table's store and no URL code: `LocalFrontendDataOptions` is
  `FrontendDataOptions` without `urlAdapter`, `urlSync` and `urlKey`.
- `injectServerData(options)` is the server tier: it takes
  `ServerDataOptions` — the page the host fetched (`rows`, `total`, and
  `loading`, `error`, `nextCursor` as values or signals), what the endpoint
  `supports`, and `onQueryChange`, a `TableQueryHandler` or a signal of one —
  and returns a signal of the core `TableSource`. `onQueryChange` receives one consolidated query per real
  change, once on first render with the URL-restored values; the request it
  supersedes has its `signal` aborted, and so does the one in flight when the
  injection context is destroyed. `isLoading` is the first load only; in
  infinite mode `fetchNextPage` appends; with `supports.cursor` the query
  carries the token the server issued, and paging back retraces them.
- `injectQuerySource(options)` is the query-library tier: its
  `QuerySourceOptions.query` is a function that receives the table's params
  as a signal and returns the host's infinite query — `injectInfiniteQuery`
  from `@tanstack/angular-query-experimental` (an optional peer), or anything
  with the `InfiniteQuerySignals` shape; pass a named function so the query's
  own options type it. It returns a signal of the core `TableSource`. The
  params follow the view (page, sort, search, filters, grouping) with
  `baseParams` merged underneath and `sanitizeParams` applied last; in paged
  mode the table shows the last page, in infinite mode every page so far, and
  `fetchNextPage` appends. With `supports.cursor` and `nextCursor`, paging
  forward sends the token the last page returned.
- `injectTableData(options)` chooses the tier a table runs on from
  `TableDataOptions`: a prebuilt `source` (`injectServerData`'s among them),
  or `data`, which the frontend tier searches, sorts and pages — and
  `onViewChange` is told of each of its changes, not of the first render. It merges the declared `filters`
  with the columns' `filter` shorthands, filters `data` by them, loads each
  filter's own option list once, and counts checklist facets from the rows
  when no server answered them; `engine` replaces the built-in filter engine.
  It returns `TableDataResult`: the `source` and the filter `runtime`, as
  signals.
- `injectTableDataLean(options)` is the same resolver for a shell that
  composes features (`TableDataLeanOptions`): it builds filters only with the
  `engine` it is handed, and keeps the view in a query string only with the
  `viewState` it is handed, so a table that composes neither carries no filter
  engine and no URL code.
- `injectDataTableLean(options)` is `injectDataTable` for a shell that
  composes features. `DataTableLeanOptions` adds `liveColumnLayout`, the
  layout a composed feature brings, so a table without a layout feature
  carries no layout controller. `columnLayoutFor(columns, options, injector,
groups)` builds that layout; the layout features file it under
  `FEATURE_IMPLEMENTATIONS.columnLayout`. The layout's `drawing`
  (`ColumnLayoutDrawing`) paints its pins and sizes a column to its content;
  the one a layout feature brings also draws the resize handles of
  `AdaptDesktopStructure`, and `injectDataTable`, for markup of your own, leaves
  them out.
  `groupedHeader(plan, columns, table)` turns a grouped header plan into rows
  of `HeaderEntry` cells (`ColumnHeaderEntry` or `GroupHeaderEntry`); the column-group features file it under
  `FEATURE_IMPLEMENTATIONS.groupedHeader`.
- `injectTableUrlState(options)` is the URL-synced view state: a
  `TableUrlState` with a `state` signal and the store's setters, configured by
  `TableUrlStateOptions`, whose `defaults`, `numberExtraKeys` and
  `arrayExtraKeys` may be signals the state follows. `ADAPTTABLE_URL_ADAPTER`
  is the injection token that sets the URL adapter every table with
  `urlState()` under an injector uses.
- `urlState({ key, adapter })` (`UrlStateFeatureOptions`, each option a value or
  a signal) keeps a kit table's view in the address. It files
  `injectTableUrlStateFor` under `FEATURE_IMPLEMENTATIONS.viewState`, which
  `savedViews()` files too, and `urlAdapterFor` under `urlAdapter`. The
  density a `densityChooser()` changes travels under `density` and what
  `fullscreen()` runs under `fullscreen`; the adapter entry's
  `coreDensityChooser` and `coreFullscreen` file them.
- `injectLocalTableViewState(options)` is the same `TableUrlState` held in
  memory, configured by `LocalTableViewStateOptions` (`defaults`,
  `numberExtraKeys`, `arrayExtraKeys`, `injector`).
- The other pieces of view state keep to the URL the same way:
  `injectColumnLayoutUrlState` (`ColumnLayoutUrlStateOptions`, returning a
  `ColumnLayoutUrlState` with the `layout` signal and `onLayoutChange`),
  `injectDensityUrlState` (`DensityUrlStateOptions`, `DensityUrlState`),
  `injectGroupCollapseUrlState` (`GroupCollapseUrlStateOptions`,
  `GroupCollapseUrlState`) and `injectRowPinningUrlState`
  (`RowPinningUrlState`, holding a `RowPinState`). Each is an `injectUrlSlice`
  (`UrlSliceOptions`, returning a `UrlSlice`: the `value` signal, `set` and
  `latest`) over core's slice: it reads its default while the URL is silent,
  writes after the store's debounce, flushes a waiting write when its
  injection context is destroyed, and follows a URL someone else changed.
- `@adapttable/angular/router` keeps table state in the Angular Router's URL:
  `provideAdaptTableRouterUrl()` provides `ADAPTTABLE_URL_ADAPTER` for an
  application or a route, and `angularRouterAdapter()` builds the adapter
  itself. It writes through `navigateByUrl` — replacing the history entry
  unless a write pushes — keeps the path and fragment, and tells the table
  about navigations it did not make. `@angular/router` is an optional peer.
- `injectDataTable(options)` is the headless table, configured by
  `DataTableOptions` and returning `DataTable`: rows, visible columns,
  pagination, sort, search, labels and direction as signals, plus the core
  prop getters (`tableAttrs`, `headerCellAttrs`, `sortButtonAttrs`,
  `rowAttrs`, `cellAttrs`, `searchInputAttrs`, `cardAttrs`), each an `Attrs`
  record. It also says what the table's frame shows: `bodyRegion` (skeleton,
  empty, cards or table), `emptyVariant`, `showFooter`, `pagerSlots`,
  `pageSizeOptions`, `canLoadMore` with `loadMore` and the load-more
  attributes for an infinite list, and `statusAnnouncement`, the sentence a
  sort or a page speaks. `injectIsMobile` (with `IsMobileOptions`) is the
  viewport breakpoint as a signal.
- `injectExportHandler` accepts a signal of `ExportContext` for selected rows,
  cell ranges, hidden columns, grouped or tree views, spans and summary values.
  It checks full-export capabilities at click time and disables unsupported
  all-row exports with the table's localized reason. The native kit supplies
  the current context automatically.
- `injectRowMutations(options, { injector }?)` exposes host-owned add, duplicate and delete
  actions as a signal. `RowMutationHandlers`, `RowMutationsOptions` and
  `RowMutationsState` describe the callbacks, localized labels and result.
  Deletion confirms by default. The native kit accepts these handlers through
  `rowActions(actions, options)` and renders Add in its toolbar.
- `editHistory(options)` enables undo and redo for inline and batch edits.
  `EditHistoryOptions` sets depth and an `onChange` observer receiving an
  `EditHistoryHandle`; `injectEditHistory` reads that history in a host
  component. `injectTableEditHistory` adapts `TableEditHistoryProps`
  to an `EditHistoryState` and a recording inline commit channel. Replays go
  through the original host callback. `undoRedoButtons()` from the native
  kit's `/editing` entry renders `AdaptUndoRedoButtons`; grid navigation
  forwards Ctrl/Cmd+Z and redo shortcuts. Kit plumbing includes
  `asBatchGesture`, `undoRedoToolbarProps` and `withRowMutationActions`.
- `injectEditConflict` exposes core's `EditConflictState` as a signal;
  `injectLiveEditConflict` connects it to cell, row and batch sessions through
  `LiveEditConflictInput` and `LiveEditConflictOptions`. `EditConflict`,
  `EditConflictChange`, `EditConflictChoice`, `EditConflictHandler` and
  `EditConflictPolicy` describe incoming changes and host decisions;
  `ReconcileLiveEdit`, `ReconcileLiveRowEdit` and `ReconcileLiveBatchEdit`
  describe explicit reconciliation. The native table wires live rows itself,
  with reactive `rowVersion`, `editConflictPolicy` and `onEditConflict` inputs.
  Untouched fields take incoming values; contested drafts ask before saving.
  Kit plumbing uses `renderedRowsOf` to exclude structural group headers.
- Editing extras accept `formatEditError`, `onEditError` and `onEditRollback`:
  a rejected host promise shows its message, reports the exact edit and offers
  rollback only when the host supplied it. `validateRow`, `applyEdit` and
  `onValidationFail` support whole-row validation without mutating host data.
- `injectDirtyCells(options)` (`DirtyCellsInjectOptions`) returns a signal of `DirtyCellState` over
  core's dirty-cell store. `DirtyCellsOptions` accepts `enabled` as a value or
  signal, an optional `injector`, and `onDirtyChange`. The callback receives
  `DirtyEdits` on mount and when the dirty set changes: `count` plus stable
  `confirm(rowId, columnKey)`, `confirmRow(rowId)` and `confirmAll()` methods.
  In the kit, `editing(commit, { onDirtyChange })` enables tracking even
  without visible marks. Core's editing arming keeps `trackDirty` separate
  from `dirtyMarkers`: either the observer or `dirtyIndicators()` arms
  tracking, while only `dirtyIndicators()` draws marks. `dirtyMarkerView`
  preserves the tracked count and confirmation methods while hiding the
  cell/row predicates when markers are off. The table never decides that an
  unacknowledged edit is saved merely because time passed.
- `injectGridFocus` connects range paste and fill to the original host callbacks
  through `CellNavigationChannelsOptions`. `editHistory()` records each range
  write as one gesture. `AdaptFillHandleChrome`, `FillHandleChromeProps`,
  `FillHandleFocus`, `FillHandleSlots` and `FillHandleSlotProps` draw a localized
  corner handle using a required kit control. The native `cellNavigation()`
  feature fills `FILL_HANDLE` with `AdaptFillHandle` and
  `AdaptFillHandleControl`; phone cards retain their inline editors.
- `AdaptMultiSelectEditorChrome` draws a group of required kit checkboxes,
  described by `MultiSelectEditorSlots` and `MultiSelectEditorCheckboxProps`.
  It keeps option order, focuses the first control and commits only when focus
  leaves the group. Native-capable editors retain the browser's multiple select.
  The native kit also exports `AdaptCheckboxCellEditor`: pass it to
  `AdaptEditableCell`'s `editor` input to choose checkboxes for multi-selects,
  with native controls for other editor kinds. The default remains
  `AdaptNativeCellEditor`.
- `injectRowSelection(options)` is row selection as signals, configured by
  `RowSelectionOptions` and returning `RowSelection`: the selected ids, the
  select-all tri-state, the toggles, and the attributes of the row and
  select-all checkboxes. Pass it to `injectDataTable` as `selection`, and each
  row states whether it is selected. It is uncontrolled unless `selectedIds`
  is given.
- `ColumnDef` is the Angular column. Its `cell`, `headerCell` and `footer`
  are a `Renderer`: an `ng-template` or a standalone component, which receives
  a `CellContext` or a `HeaderContext`. `resolveColumns` fills the defaults a
  column leaves out. `resolveRenderer(renderer, context)` returns a
  `ResolvedRenderer`: either the template, or the component with the context
  fields it declares as inputs; it returns `null` without a renderer.
  A template receives the whole context; components need not declare inputs
  for fields they do not use.
- `MobileCardRenderer<TRow>` is a `Renderer<MobileCardContext<TRow>>`.
  A custom card body receives `$implicit` / `row`, `index`, `selected`,
  `expanded` and `fields`. Each `MobileCardField` carries its Angular
  `column`, resolved `label`, a real `TemplateRef<CellContext<TRow>>` in
  `value`, and that template's `context`. Stamp `value` with `context` through
  `NgTemplateOutlet` to preserve the column renderer and the composed inline,
  row or batch editor. The value is renderable content, not a preformatted
  string. `RowActionsRenderer<TRow>` similarly takes `RowActionsContext`:
  `$implicit` / `row`, the row's resolved `actions`, `confirm` and live
  `labels`, as template context or matching component inputs.
- `rowClickProps(row, onRowClick, index?)` returns `RowClickProps`, or
  `undefined` without a callback. It guards clicks from interactive children,
  activates the focused row on Enter/Space and moves focus and the Tab stop
  between sibling rows with ArrowUp/ArrowDown. A binding applies the complete
  result, including its event handlers, `tabIndex`, row marker and style.
- `AdaptCell` and `AdaptHeader` render a column's content into the host's own
  `<td>` and `<th>`, `AdaptCellTemplate` declares a cell template beside the
  table (`<ng-template adaptCellTemplate="status" let-row>`), `AdaptAttrs`
  applies an `Attrs` record to an element. Its optional `adaptAttrsTarget`
  accepts an inner element or a stable getter returning one, so a kit's
  generated control receives the whole record. `undefined` uses the host;
  `null` defers writes until a target is available. Replacing the target
  releases its old attributes, styles, event handlers and ref before applying
  the record to the new element. `AdaptLiveRegion` makes an
  element a polite, visually hidden live region that speaks its text.
  `AdaptTableStatusAnnouncer` is that region for the table's own row changes:
  present from the first paint, polite and atomic, and without `role="status"`
  so the empty state and the other announcers can still be the status.
- `AdaptHeaderActions` renders plain text, Angular templates or components in a
  header-actions host outside the sortable caption, using the current column
  context. It is also available when constructing a custom Angular adapter.

- `formatMultiDraft(values)` serializes a multi-select editor's values with
  the neutral format consumed by `readMultiDraft`, preserving values that
  contain commas instead of rebuilding the encoding in a kit.
- Features: `provideAdaptTableFeatures(...features)` composes features
  through dependency injection into the `ADAPTTABLE_FEATURES`
  multi-provider; an `AdaptTableFeature` has any of `apply` (configuration it
  merges into the table), `setup` (registrations against the live table) and
  `renders` (the slots it fills, each drawn by a `SlotComponent`).
  `extendFeature` adds renders to a feature, which is how a kit puts its own
  controls in; `featureOptionsOf` is the merged configuration of a feature
  list.
- Built-in feature factories write the same configuration as every other
  binding's, each over its core half: `cellSpan`, `extraRows`,
  `pinnedSummaryRows`, `rowAppearance` (`RowAppearanceOptions`),
  `AdaptExtraRowContent` draws a full-width extra row's `render` — an
  `ng-template`, a standalone component, or text. A spanned cell carries
  `cellSpanMark` and `mergedCellStyle` (`MergedCellStyle`); `isMatchedCell`,
  `isCurrentMatchCell` and `isSelectedCell` read the match and selection
  marks. `EXTRA_OVER_SPAN_ROW_STYLE`, `EXTRA_OVER_SPAN_STYLE` and
  `extraHostFillStyle` lift an extra row over a continuing span.
  `resolveRowStyle` and `AssemblyFns` are the row-style and assembly helpers
  the desktop body uses. `rowActionIcon` reads a row action's `icon` as a
  `RowActionIcon` — an `ng-template` or a standalone component — so the kit
  draws an icon-only button with the label as its accessible name.
  `columnMenu`, `resizableColumns`, `columnGroups`, `collapsibleColumnGroups`,
  `multiSort`, `fitColumns`, `columnSelectionCheckbox`, `headerFilters`, `bulkActions`,
  `savedViews`, `print`, `statusBar`, `undoRedoButtons`, `dirtyIndicators`,
  `commandPalette` (`CommandPaletteOptions`), `contextMenu`
  (`ContextMenuOptions`) and `sidePanel` (`SidePanelOptions`). Commands,
  context-menu entries and panels in their options register on the live
  table. `feature(id, patch, setup)` puts a host plugin on the same surface.
  A kit extends a factory with the components that fill its slots.
- Slots: `AdaptSlot` draws what the table's features put in one named slot,
  handing each component the slot's props; `SlotFills` is the table's map of
  fills, `SlotTable` what a slot component can ask of its table, and
  `ADAPTTABLE_SLOT_TABLE` the token that provides it. `AdaptControl` draws one
  kit control with the props a structural component computed for it, and
  `AdaptIcon` draws a core glyph as SVG.
- Column groups: a table's `columns` take `ColumnInput`s — columns, and
  `ColumnGroup`s whose caption spans their `children`. `flattenColumns`
  flattens them into the columns, each carrying its group path, and the
  group records. The table's `columnGroups` are those records and its
  `headerPlan` the grouped header rows (group cells spanning their columns,
  then the columns), or `null` when nothing is grouped. With
  `collapsibleColumnGroups`, a group collapses to its `collapsedKey` column
  through the layout's `toggleColumnGroup`, and `AdaptColumnGroupToggleChrome`
  (`ColumnGroupToggleSlots`) draws its control through the kit's button.
- Column selection: `columnSelectionCheckbox` puts a checkbox in each column
  header that selects the whole column, over the keyboard grid's
  `isColumnSelected` and `toggleColumn`. `AdaptColumnSelectCheckboxChrome`
  (`ColumnSelectSlots`) holds the kit's checkbox: on a hovering pointer it
  fades in on hover or focus, and its clicks and keys never reach the header
  or the grid. `columnSelectLabel` names it for the column.
- Column layout: `DataTableOptions` takes `ColumnLayoutOptions` (controlled
  or default layout, the change callback and the rename handler), and the
  table's `layout` is a `ColumnLayout` signal — hidden, order, pins, widths
  and names with their setters. `injectColumnDrag` returns a `ColumnDrag`
  (row and grip attributes that reorder a Columns menu by drag or keyboard;
  `ColumnDragOptions` takes `announce`, which gives the place an arrow-key move
  reports),
  and `injectColumnRenameEditor` the inline column-name editor.
  `injectColumnResize` (`ColumnResizeHandleProps`) is the header's resize
  handle: pointer drag, arrow keys and a double-click that sizes to content.
  `@adapttable/angular-unstyled/resizable-columns`, `/multi-sort` and
  `/fit-columns` turn those on; the desktop header draws `resize-handle`,
  `sort-index` and `header-actions`, and a phone draws `sort-select`. A kit's
  `columnMenu()` fills `COLUMN_HEADER_RENAME` with its `AdaptColumnHeaderRename`,
  which takes `ColumnHeaderRenameSlotProps` (the caption is `children`, a
  template) and draws the `header-rename-*` parts.
- Filter widgets: `filtersWith(widgets)` publishes its widgets with
  `withFilterWidgets(feature, widgets)` (`FilterWidget`,
  `AdapterFiltersFeature`); the kits' filters form extends
  `AdaptFilterWidgetFormModel`, and their checklist widget
  `AdaptChecklistFilterFieldModel`. Every kit exports the six widgets from its
  main and filters entries.
- Filters: `filterTypes()` registers custom filter types.
  `FilterWidgetRenderProps` and `renderRegisteredFilter` are public root exports.
  `renderRegisteredFilter(def, source, labels, registry, className?)` calls
  `FilterTypeSpec.render` with the definition, `FilterFormSource`, resolved
  labels and class hook. The kits' `AdaptAutoFilterForm` and
  `AdaptFilterHeaderRow` / `AdaptFilterHeaderControl` prefer a returned
  `TemplateRef`, Angular component type (`Type<unknown>`), or truthy string
  or number over the registered widget. Templates receive `def`, `source`,
  `labels` and `className` as named context fields and the whole props object
  as `$implicit`; components receive their declared matching inputs. The
  form passes `className: undefined`; the header passes its control class.
  Empty or unsupported results, including `""`, `0`, booleans, plain objects
  and non-component functions, retain the kit widget. Live context updates
  preserve an unchanged renderer's instance; replacing or removing it runs
  Angular teardown. See [Angular custom filter types](./angular/custom-filter-types.md).
  `filterRuntimeFor` (`FilterRuntimeOptions`) derives a
  `TableFilters` runtime from the definitions — the predicates and the URL
  keys; `filterChipsFor` and `activeFilterChipsFor` the active chips and
  their count, `filterTreeChips` one chip per tree condition;
  `injectFilterOptions` a definition's choices as a `FilterOptionsState`; and
  `textFilterFor`, `rangeFilterFor` and `booleanFilterFor` the per-field
  widgets a kit's form draws. `checklistSlice` and `nextChecklistViewport`
  window a long checklist. `AdaptFilterHeaderChrome` (an element, or
  `adaptFilterHeaderChrome` on a `<tr>`) and
  `AdaptFilterHeaderControlChrome` are the compact header-filter row.
  `FilterHeaderSlots` names the kit's search, select, range and multi
  controls (`FilterHeaderSearchProps`, `FilterHeaderSelectProps`,
  `FilterHeaderRangeProps`, `FilterHeaderMultiProps`, `FilterHeaderOption`);
  `FilterHeaderClassNames` are the row's class hooks. `injectHeaderFilterOverlay`
  keeps one column's overlay open, dismisses it on an outside press, and can
  close it after a finished write. `AdaptFilterTreeChrome` (with
  `AngularFilterTreeDisclosureProps`) and `AdaptChecklistChrome` are the
  nested AND/OR builder and the checklist filter, structure only; the kit
  hands its controls in `slots`.
- Find: `findInTable()` (over `coreFindInTable`) turns the bar on.
  `injectFindInTable` (`FindInTableOptions`) is the live `FindInTableState`:
  the query, the walk and `openBar`. `AdaptFindBarChrome` lays out the bar
  (`FIND_BAR`); `FindBarSlots` names the kit's search and buttons
  (`FindSearchProps`, `FindButtonProps`, `FindButtonKind`, `FindBarProps`).
  `findMarkAttrs` paints `data-cell-match` when no grid does.
  `injectFindShortcut` opens the bar on Ctrl/Cmd+F inside the table,
  `injectFindScroll` brings the current hit into view, `injectFindFocus`
  moves grid focus onto it, and `injectFindWindowScroll` asks a virtual
  window to render that row. `ADAPTTABLE_FIND_STATE` is the token a toolbar
  button reads.
- Command palette: `commandPalette()` lists every wired action.
  `CommandPaletteOptions.open` is `boolean | Signal<boolean>`; both kit
  shells follow a supplied signal after mounting. Pass the signal itself
  and accept `onOpenChange` requests by calling its `set` method. Omitting
  `open` keeps state internal, with the callback optionally observing it.
  The signal can also open or close the palette from host controls without
  rebuilding the feature. See [Angular command palette](./angular/command-palette.md).
  `injectCommandPalette` (`CommandPaletteInjectOptions`) is the live
  `TableCommandPalette`: whether it is open, `close`, `show` and the
  commands. `AdaptCommandPaletteChrome` owns the inner listbox structure,
  search, command highlight, keyboard handling, focus trap and return focus.
  `CommandPaletteSlots` requires `Surface`, `Input`, `Item` and `Empty`;
  there is no fallback dialog in the binding. The kit's `Surface` receives
  one `props` input typed as `CommandPaletteSurfaceProps`: the localized
  `label`, `onClose`, optional `className` and `children`, a
  `TemplateRef<unknown> | undefined` containing the binding's structure.
  The surface renders that template and supplies the actual dialog, its
  accessible name, modality and dismissal channel. The native kit supplies
  the HTML dialog surface; another kit supplies its own modal component.
  `injectShortcuts` (`UseShortcutsOptions`) binds `DEFAULT_SHORTCUTS`, and
  `OPEN_PALETTE_COMMAND` is the chord that opens it.
  `ADAPTTABLE_PALETTE_OPEN` publishes a `PaletteOpenState` a toolbar button
  reads. A kit's `commandPalette()` wraps the binding's feature with
  `withCommandPaletteView`, which brings the code building the slot's props,
  so a table without the palette carries none of it.
- Context menu: `contextMenu()` arms right-click, Shift+F10, the menu key
  and a touch long press. `injectContextMenu` (`ContextMenuController`) is
  one target's open state. `injectTableContextMenu`
  (`TableContextMenuOptions`) is the table's `TableContextMenu`: the region
  handlers, the entries, where it opened and `close`.
  `AdaptContextMenuChrome` lays out the anchor; `ContextMenuSlots` names the
  kit's surface, entry and divider, and `ContextMenuRow` is one entry that
  closes the menu before it runs. `ADAPTTABLE_CONTEXT_MENU` publishes the
  `ContextMenuRegionHandlers` the table binds. `copyContextMenuSelection`
  copies or cuts the cell the menu was opened on when cell navigation is on.
  A kit's `contextMenu()` wraps the binding's feature with
  `withContextMenuView`, which brings the code building the menu's props.
- Side panel: `sidePanel()` docks one or more panels beside the body.
  `SidePanelOptions` is the strip, which panel is open and which edge it
  sits on. `SidePanelPanel` is one panel: a key, an optional label and
  optional content (a template or text). `AdaptSidePanelChrome` lays out
  the header, the tabs and the body; `SidePanelSlots` names the kit's
  frame, tab and close control. `AdaptSidePanelLayout` is the row the
  panel sits in beside the table, and `AdaptTableRegion` is that row under
  the selector the kits' tables use.
- Status bar: `statusBar()` is the strip under the table — rows showing,
  rows selected, and notices for a feature that cannot run.
  `AdaptStatusBarChrome` lays it out; `StatusBarSlots` names the kit's bar
  and the selection figures. `selectionStats()` arms the aggregates, and
  `selectionStatsOf` counts them. `AdaptSelectionStatsChrome` formats the
  figures; `SelectionStatsSlots` names the kit's strip. `SelectionStats` is
  the count, sum, average, min and max. `AdaptStatusBar` and
  `AdaptSelectionStatsBar` are both strips as text in native elements, for a
  kit whose library has no component for them. `AdaptGridFocusAnnouncer` speaks
  the focused cell; `GridFocusAnnouncement` is the focus it reads.
- Export and print: `injectExportHandler` runs one export — CSV, XLSX or PDF —
  and `injectExportCsv` is that run for a CSV file. `exportXlsx()` and
  `exportPdf()` arm the workbook and PDF writers. `AdaptExportProgressChrome`
  lays out a server export's progress; `ExportProgressSlots` names the kit's
  surface. `AdaptExportAnnouncer` says how the file ended. `print(onPrint, { button: true })`
  adds the toolbar's print button.
- Pivot: `pivot` and `pivotTableModel` (`@adapttable/angular/pivot`) turn rows
  into table props — a row-header column, one column per leaf, and the grand
  total as `summaryRow`. `AdaptPivotRowHeader` draws that row header.
  `PivotTableModelOptions.renderRowHeader` can return text, a template or a
  standalone component receiving the cell context, including the pivot row's
  key for fold controls. The unstyled kit uses the same renderer; exports and
  grand-total captions remain text. For a table of your own, `pivotLeafColumns`
  gives those leaf columns as `PivotLeafColumn`s.
  `AdaptPivotPanelChrome` lays out the three zones; `PivotPanelSlots` names
  the kit's surface, zone, field, add control and aggregation chooser.
  `injectPivotUrlState` (`PivotUrlStateOptions`) keeps the configuration and
  the folded lines in the URL and returns a `PivotUrlBinding`.
  `PIVOT_ROW_COLUMN_KEY` is the row-header column.
  `URL_WRITE_DEBOUNCE_MS` is how long a change waits before the URL
  follows.
- Grouping: `grouping` (with `GroupingExtras`) groups rows under collapsible
  headers, with per-group subtotals, optional footers and paged groups.
  `injectGrouping` (`GroupingOptions`) is its live model, a `TableGrouping`
  of headers, footers, "show more" rows and leaves with the actions that
  change them; a grouped table renders the full filtered set as one page.
  `injectGroupCollapse` (`GroupCollapseOptions`) holds which groups are
  closed, controlled or not, and `injectGroupPaging` (`GroupPagingOptions`)
  how many more groups or rows are showing. `AdaptGroupMoreButtonChrome`
  words the "show more" offer and `AdaptGroupToggleSpacer` keeps a footer's
  indent where a toggle would be. `RuntimeGrouping` is the grouped entries
  the runtime view reads. `groupingPanel` (with `GroupingPanelExtras`) adds
  the interactive strip, which owns the group-by state;
  `injectGroupingPanelState` (`GroupingPanelStateOptions`) publishes its
  props for the `GROUPING_PANEL` slot, and `AdaptGroupingPanelChrome` lays it
  out — chips, insertion carets, aggregations and the ungroup target — with
  `GroupingPanelSlots`, `AngularGroupingPanelSurfaceProps` and
  `AngularGroupingPanelAggregationItemProps`. A column header drags into the
  strip to group by it.
- Row reorder: `rowReorder` / `injectRowReorder` (`RowReorderStateOptions`)
  publish the drag and keyboard model: Space lifts and drops, arrows move,
  Escape cancels, and a grouped table offers a move menu and, under a
  `confirm` policy, a confirmation before the host is asked.
  `AdaptRowReorderHandleChrome`, `AdaptRowReorderButtonsChrome` and
  `AdaptRowReorderAnnouncer` are the grip, the phone up/down pair and the
  live region, with `RowReorderHandleSlots` / `RowReorderButtonsSlots`; kits
  fill `ROW_REORDER_HANDLE`, `ROW_REORDER_BUTTONS` and
  `ROW_REORDER_ANNOUNCER`.
- Virtualization: `virtualize` (`VirtualizeOptions`) windows the body
  through `@tanstack/angular-virtual`. `injectTableVirtualization` /
  `injectKeyedVirtualization` (with `TableVirtualizationOptions` /
  `KeyedVirtualizationOptions`) and the `injectTableVirtualizer` /
  `injectKeyedVirtualizer` scroll helpers window rows and keyed entries.
  `@adapttable/angular/window` serves these injectors alone, for a kit or shell
  that loads its window on demand.
  `ensureWindowMath()` installs the row-window arithmetic those helpers read;
  `virtualize()` calls it, so a table that never windows does not download
  the arithmetic. A virtualized row or card hands itself to the window's `measureElement`, so
  rows taller than their estimate keep the true scroll height;
  `injectRowPairMeasurer` (`RowPairMeasurerOptions`, with
  `ResizableVirtualizer` and `RowPairMeasurer`) measures a row together with
  its open detail panel. `injectMeasuredWindowScrollMargin`
  (`MeasuredWindowScrollMarginOptions`) keeps a page-scrolled window's margin
  equal to where the list starts, so a table down the page windows the rows
  in view. `injectColumnWindow` (`ColumnWindowOptions`, returning
  `ColumnWindow`) windows a wide table's columns — pinned ones always
  rendered — and `AdaptColumnSpacer` holds the skipped width open on either
  side.
- Tree: `tree` (`TreeFeatureOptions`) renders rows as an expandable tree,
  nested (`getChildren`) or flat (`getParentId`), with lazy children
  (`hasChildren`, `onLoadChildren`) and a controlled open set.
  `TreeFeatureOptions.expandedIds` accepts `MaybeSignal<readonly string[]>`:
  a fixed array or a live Angular signal followed by both kit shells.
  Pair the signal with `onExpandedIdsChange: ids => expandedIds.set(ids)`;
  host writes update the mounted tree, and `expandedIds.set([])` closes all
  nodes. Omit `expandedIds` for internal state. Tree expansion is separate
  from row detail and is not automatically persisted to URL or saved views.
  See [Angular tree data](./angular/tree-data.md). `injectTree`
  (`TreeOptions`) is its live model, a `TableTree`: its `drawing`
  (`TreeDrawing`) gives the rows' semantics and the chevron cell's props (from
  a `TreeCellRequest`), and
  it holds the walked entries, every
  loaded node for export, the open set, which nodes are loading or failed,
  and the chevron's column. Opening a node fetches its children while it
  shows loading; a failed fetch closes the node, so the next click retries.
  `injectTreeExpansion` (`TreeExpansionOptions`) holds the open nodes,
  controlled or not, and `injectLazyChildren` (`LazyChildrenInjectOptions`)
  the fetches. `AdaptTreeCellChrome` wraps the tree column's cell with its
  chevron and indent and passes every other cell through;
  `AdaptTreeToggleChrome` draws the chevron through the kit's `Button`
  (`TreeToggleSlots`) or a leaf's spacer. Kits fill `TREE_CELL` and
  `TREE_TOGGLE`.
- Row detail: `rowDetail` renders a panel under an expanded row from an
  `ng-template` or component handed a `RowDetailContext`; `nestedTable`
  renders a `NestedTable` per row (`NestedTableFor`) — the kit's own table,
  mounted from a template handed a `NestedTableContext` of core's
  `NestedTableDefaults` (no search box, the parent's density
  and labels, an accessible name). Both take core's `RowDetailOptions` (`defaultExpandedRowIds`). `injectRowDetail` (`RowDetailInjectOptions`) is
  their live model, a `TableRowDetail`, and `injectRowExpansion`
  (`RowExpansionOptions`) the open rows, several at once, keyed by id.
  `AdaptRowDetail` draws a row's detail: its nested table inside a region
  named for assistive technology, else the host's panel. Kits fill
  `EXPAND_TOGGLE`.
- Row pinning: `rowPinning` (`RowPinningFeatureOptions`) lets rows be
  pinned to the top or bottom from their actions menu; the table holds the
  lists and keeps them in the URL unless the host passes `pinnedRowIds`, and
  grouping or a tree refuses it. `RowPinningFeatureOptions.pinnedRowIds`
  accepts `MaybeSignal<RowPinState>`: a state object or a live signal of
  `{ top, bottom }` lists. Both kit shells follow host signal writes after
  mounting; pair it with `onPinnedRowIdsChange: next => pinnedRowIds.set(next)`.
  Set both lists to `[]` to clear all pins. Controlled state disables the
  feature's automatic URL writes; a host can supply the signal and callback
  from `injectRowPinningUrlState` when it owns that persistence.
  See [Angular row pinning](./angular/row-pinning.md). `injectTableRowPinning`
  (`TableRowPinningOptions`) is its live state, and `injectRowPinning`
  (`RowPinningOptions`, returning `RowPinningState`) the lists, which side a
  row is on, `pin`, `unpin` and the pin entries for the actions menu.
- Summaries: `aggregate` builds a `SummaryRowFn` from an `AggregateSpec` —
  what a table's summary row and a grouping's subtotals take — and
  `AdaptFooter` draws a column's footer cell, its `footer` renderer handed a
  `FooterContext` with the summary value, or the value as text.
- Cell navigation: `cellNavigation` (`CellNavigationOptions`) makes the
  table one tab stop whose cells the arrow keys move between, and tells
  `onRangeChange` the selected rectangle. `injectGridFocus(options)`
  (`GridFocusOptions` and `GridFocusInjectOptions`, returning `GridFocus`) is the grid itself: the active
  cell and range as signals, the announcement, and attribute getters that
  wrap the table's own with the grid's roles, indices, roving tab stop and
  handlers. Off, they are the table's attributes unchanged.
- Editing: `editing` / `injectCellEditing` (`CellEditHandler`,
  `CellEditingOptions`, `CellEditingInjectOptions`, `EditingOptions`) edit one cell in place;
  `injectEditValidation` (`EditValidationInjectOptions`) and
  `injectCellSaveState` (`CellSaveStateInjectOptions`) track validators and
  rejected saves. `AdaptEditableCellGate` draws the activate control and the
  editor (`EDITABLE_CELL`, `EditableCellSlotProps`, `EditableCellSlots`,
  `CustomEditorMoves` — how a column's own editor ends its edit: `commit`,
  `cancel` and the `conflict` it may wait on —
  `LabeledEditableCellEditorCtrl` — core's `EditableCellEditorCtrl` with the
  field's label — `EditableCellActivateProps`,
  `EditableCellButtonProps`): Enter or F2 opens a cell, the editor takes
  focus, and focus returns to the cell after a commit or cancel.
  `AdaptCellConflictNotice` (`CellConflictNoticeProps`) is the keep/take
  question when a live row moves under the editor. `rowEditing` /
  `injectRowEditing` (`RowEditHandler`, `RowEditingInjectOptions`) and
  `batchEditing` / `injectBatchEditing` (`BatchEditHandler`,
  `BatchEditingInjectOptions`) edit whole rows and batches. `AdaptRowEditCell`
  binds a row's fields to its draft (Enter saves the row, Escape cancels it,
  the first field takes focus) and `AdaptRowEditActionsChrome` draws its
  edit, save and cancel controls for the `ROW_EDIT_ACTIONS` slot;
  `AdaptBatchEditCell` turns every editable cell into a field marked
  `data-changed` once edited, and `AdaptBatchEditBarChrome` fills
  `BATCH_EDIT_BAR` with the unsaved-row count, Save all and Cancel all.
- Actions: `injectBulkActionRunner` runs bulk actions and returns a
  `BulkActionRunnerState`; `rowActionsFor` (`RowActionsOptions`) is the
  actions column's list, with Duplicate and Delete appended for the host's
  handlers.
- Toolbar: `injectDensity` (`DensityOptions`, returning `DensityState`) is
  row density kept in the URL, `injectFullscreen` the fullscreen toggle,
  `injectExportCsv` (`ExportCsvHandlerOptions`) the Export button's state,
  and `injectSavedViews` (`SavedViewsOptions`, returning `SavedViewsState`)
  the saved views over the table's URL. `AdaptSavedViewsPanelChrome`
  (`SavedViewsPanelSlots`) is the management panel for that list — rename,
  reorder, choose the default and delete, with one line under the views while
  its `error` is set — and `AdaptSavedViewGlyph` draws
  each row's control. `urlAdapterFor` resolves the one URL
  adapter a table and its features share.
- `fromStore(store, options)` turns any core store, an `ExternalStore`, into a
  read-only signal that ends with its injector (`FromStoreOptions`).
  `MaybeSignal` and `MaybeSignalOptional` are the option types that take a
  value or a signal of one, and `readMaybe` reads either. The secondary
  entry `./sparkline` exports
  `AdaptSparkline`, `sparklineColumn` (`SparklineProps`,
  `SparklineColumnSpec`, `SparklineKind`), `finiteSparklineValues`,
  `sparklineSummary` and `sparklineExportValue`: a cell draws a bar, line or
  area from the series, and sort and export read the numbers.
  `./formula` exports `buildFormulaColumns`
  (`AngularFormulaColumnsResult`, `FormulaColumnSpec`) and
  `injectFormulaUrlState` (`FormulaUrlState`, `FormulaUrlStateOptions`,
  `URL_WRITE_DEBOUNCE_MS`), so a typed column is a `ColumnDef` and
  survives in the URL.
- `injectHighlight(enabled)` marks a row (`flashRow`) or a cell
  (`flashCell`) for a moment over core's highlight store and returns a
  `Highlight`: `isRowHighlighted` and `isCellHighlighted`, tracked where they
  are read, `clear`, and `animated`, false when the reader prefers reduced
  motion, when the mark is shorter and still. `injectChangedCellFlash`
  (`ChangedCellFlashOptions`) marks the cells a live patch changed — `mark`
  takes the patch events — and returns a `ChangedCellFlash` with
  `isFlashing`, `isRowFlashing` and `flashAttrs`, the `data-flash` attribute
  for `[adaptAttrs]`; it lights nothing for a reader who prefers reduced
  motion and drops what is lit when turned off. `injectMediaQuery` and
  `injectPrefersReducedMotion` are the media queries they read, as signals
  that are false on the server.
- `@adapttable/angular/stream` binds a WebSocket or server-sent-events
  endpoint to rows the host owns: `injectRowPatchStream`
  (`RowPatchStreamOptions`, returning a `RowPatchStream` with `status` and
  `error` signals and `close`) opens while its URL is set and `enabled`,
  applies each frame's patches through `onPatch` — hand it
  `(update) => rows.update(update)` — reopens when the URL changes, closes
  when its injection context is destroyed, and reconnects as `reconnect`
  says. The entry also carries `injectChangedCellFlash` and core's
  `openRowPatchStream`, `parseRowPatchFrame`, `isStreamLive`,
  `isStreamSettled` and the patch and socket types; `RowPatchUpdater` is the
  type of the updater `onPatch` receives.

## The Angular native kit

`@adapttable/angular-unstyled` is the Angular table drawn with native HTML.
It is a public npm package and participates in the native-kit contracts.
See [Angular getting started](./angular/getting-started.md) for installation.
`AdaptDataTable` (`<adapt-data-table>`)
takes the rows, columns and row key as inputs — or a prebuilt `source`,
`injectServerData`'s for a server, the tier chosen by `injectTableData` —
and renders search, sorting,
paging, the phone card layout, row selection and keyboard cell navigation
with the `data-adapttable-part` names every kit shares. `AdaptDesktopTable`
and `AdaptMobileCards` are the internal desktop body and phone card list;
`AdaptSortChoice`, `AdaptSelectionCheckbox`, `AdaptRowActions`, `AdaptSearchField` and `AdaptFiltersControl` are what the kit's `cards()`, `selection()`, `rowActions()`, `search()` and `filters()` draw: the toolbar's sort choice, the row checkbox, the action buttons, the search box and the Filters button. `AdaptPaginationFooter` is the kit's pager, fed by `[pagination]` (the table's `paging()` or `injectPagination(link).control()`), `[labels]` and `[dir]`. `injectSelection` (`SelectionInjectOptions`) is row selection outside a table, and `computedColumn` (`AngularComputedColumnSpec`) a derived column. Every `inject*` that runs outside an injection context takes `InjectorOptions`, naming the injector to run in. `AdaptTableSkeleton` is the first-load
placeholder (table or cards), `AdaptErrorState` is a failed load with its
retry, and `AdaptTableRegion` sits a projected side panel beside the body.
A `#tableFooter` template renders between the rows and the pager; `#loading`,
`#error` (`TableErrorContext`: the error, `retry` and `retrying`) and `#empty`
(`TableEmptyContext`) replace the table's own states, and `#toolbarStart`,
`#toolbar` and `#toolbarEnd` templates fill the toolbar's start, middle and
end. `AdaptDataTable`'s `features` input composes
factories from secondary entries, each drawing the kit's own native
controls — `columnMenu` (`AdaptColumnMenu`), `AdaptColumnHeaderRename`
(the inline header rename form), `filters` (`AdaptFiltersForm`,
`AdaptFilterDrawer`, `AdaptFilterPopover`, `AdaptFilterChips`,
`AdaptAutoFilterForm`), `headerFilters`, `AdaptFilterHeaderRow` (an element,
or `adaptFilterHeaderRow` on a `<thead>` you write),
`AdaptFilterHeaderControl`, `bulkActions` (`AdaptBulkBar`),
`rowActions` (`RowActionsFeatureOptions`), `densityChooser`
(`AdaptDensityButton`), `fullscreen` (`AdaptFullscreenButton`), `exportCsv`
(`AdaptExportButton`), `savedViews` (`AdaptSavedViewsMenu`, `AdaptSavedViewsPanel`), `grouping`
(`AdaptGroupHeaderRow` on desktop and `AdaptGroupHeaderCard` on phones draw
group headers, footers and "show more" rows, the last with `AdaptGroupMore`),
`groupingPanel`
(`AdaptGroupingPanel`), `columnGroups` and `collapsibleColumnGroups`
(`/column-groups`; `AdaptColumnGroupToggle` with `AdaptColumnGroupButton`
fills `COLUMN_GROUP_TOGGLE`, and the desktop header draws each `ColumnGroup`
as a spanning group row), `columnSelectionCheckbox` (`/column-selection`;
`AdaptColumnSelectCheckbox` with the native `AdaptColumnSelectBox` fills
`COLUMN_SELECT`), `tree` (`TreeFeatureOptions`; `AdaptTreeCell` fills
`TREE_CELL` with `TreeCellSlotProps`, the cell's content as a template,
`AdaptTreeToggle` leads each phone card, and `AdaptTreeButton` is the native
chevron), `rowDetail` and `nestedTable` (`@adapttable/angular-unstyled/row-detail`
and `/nested-table`; `AdaptExpandToggle` fills `EXPAND_TOGGLE` in each row's
leading cell and on each card, and the panel opens beneath the row or inside
the card), `virtualize`, `cellNavigation`, `findInTable` (`AdaptFindBar`,
`AdaptFindToolbarButton`), `commandPalette` (`AdaptCommandPaletteLive`,
`AdaptCommandPaletteButton`), `contextMenu` (`AdaptContextMenuLive`,
`AdaptContextMenuSurface`, `AdaptContextMenuItem`,
`AdaptContextMenuSeparator`), `sidePanel` (`AdaptSidePanelLive`,
`AdaptSidePanelFrame`, `AdaptSidePanelTab`, `AdaptSidePanelClose`), `statusBar` (`AdaptStatusBarLive`,
`AdaptStatusBar`, `AdaptSelectionStatsBar`), `selectionStats`,
`exportXlsx`, `exportPdf`, `print` (`AdaptPrintButton`),
`AdaptPivotPanel` and `pivotTableModel` (`@adapttable/angular-unstyled/pivot`;
`AdaptPivotRowHeader` fills the row-header cell),
`rowReorder`,
`editing` / `rowEditing` (`AdaptEditableCell` fills `EDITABLE_CELL` and
opens `AdaptNativeCellEditor`,
`AdaptRowEditActions` fills `ROW_EDIT_ACTIONS`), `dirtyIndicators`,
`editHistory` / `undoRedoButtons` and `batchEditing`
(`AdaptBatchEditBar` fills `BATCH_EDIT_BAR`), `cellSpan`
(`@adapttable/angular-unstyled/cell-span`; each drawn cell is a
`BodyCellView`, and its `mark` is the `data-cell-span` attribute), `extraRows` (`/extra-rows`;
separator and full-width rows on the desktop body and the phone cards) and
`rowAppearance` (`/row-appearance`; a class, style and height on each row
and card) — each importable from its own
subpath. `standardFeatures`
(`@adapttable/angular-unstyled/preset`, `StandardFeatureOptions`) assembles
the zero-configuration set from core's `standardFeatureList`. The families are
`editingFamily` on `/editing`, `filteringFamily` on `/filtering` and
`columnLayoutFamily` on `/column-layout`; the Angular adapter entry
re-exports `editingFamilyList`, `filteringFamilyList`,
`columnLayoutFamilyList`, `standardFeatureList`, `flattenFeatures` and
`FeatureListEntry`. Overlay helpers `menuPopover` / `MenuPopover`,
`OVERLAY_Z` and `placeOverlayBelowTrigger` position kit menus, and
`FiltersMode` names the anchored popover or the drawer that
`filters(defs, { mode })` picks.
`searchable` draws the search box (on by default; a nested table turns it
off). `summaryRow` adds a summary row under the body (a `summary` table
footer, and a `summary-card` on phones). `rowPinning`
(`@adapttable/angular-unstyled/row-pinning`, `RowPinningFeatureOptions`) keeps
a pinned row above or below the scrolling rows, stuck there inside a scroll
box, and `pinnedSummaryRows` (`/pinned-summary-rows`) draws host summary rows
above and below without a data row's controls. `paginationMode` arms infinite lists, and `maxHeight` caps the desktop body
or the phone card list, which then scrolls itself and is what a composed
`virtualize` windows. `TableView` is what the table renders from once its
inputs have arrived: its body as `BodySlot` entries in reading order, each
data row a `BodyRow`, and each row's `RowActionsCell` — the row-edit
controls and host actions its actions cell draws. `FiltersView` is the
filters on that view: the button, the open panel, and the form, overlay,
chips and header funnels.

The root exports `DataTableClassNames` for the `classNames` input. Card hooks
are `cards`, `card`, `cardRow`, `cardLabel`, `cardValue`, `cardActions`,
`cardDetail` and `summaryCard`; selection, tree and reorder hooks are
`checkbox`, `treeToggle`, `treeSpacer`, `rowReorderButtons`, `rowReorderUp`
and `rowReorderDown`. `actionButton`, `rowActionsMenu`, `rowActionsList` and
`rowActionsTrigger` style the native actions on desktop and phones.
`separatorRow`, `separatorCell`, `fullWidthRow`, `fullWidthCell` and
`virtualSpacer` cover structural rows. Classes supplement the shared
`data-adapttable-part` names and state attributes; `rowAppearance` supplies
per-row classes, styles and heights alongside them.

`renderCard` accepts a `MobileCardRenderer`. It replaces only each data
card's field layout: the native shell still owns selection, tree/detail
expansion, reorder controls, row editing/actions and the expanded detail.
Pinned and trailing summary cards stay read-only and use their summary
layout. For example, import `NgTemplateOutlet` from `@angular/common` into
the host component and render the supplied field templates:

```html
<ng-template #cardBody let-row let-fields="fields" let-selected="selected">
  <section [attr.data-selected]="selected ? '' : null">
    @for (field of fields; track field.column.key) {
    <div>
      @if (field.label) {
      <span>{{ field.label }}</span>
      }
      <ng-container
        [ngTemplateOutlet]="field.value"
        [ngTemplateOutletContext]="field.context"
      />
    </div>
    }
  </section>
</ng-template>
<adapt-data-table
  [data]="people"
  [columns]="columns"
  [rowKey]="rowKey"
  [features]="features"
  [renderCard]="cardBody"
/>
```

A standalone component passed as `renderCard` receives the same context
fields as its declared inputs. `renderRowActions` accepts a
`RowActionsRenderer` on desktop and cards. Custom action renderers own
rendering and running the supplied actions; use the supplied confirmation
gate and labels to preserve each action's behavior.

`onRowClick` is a host callback input, used by both desktop rows and cards.
The shared `rowClickProps` guard prevents selection checkboxes, action
buttons, links and editors from also activating the row. Enter/Space
activate only when the row itself has focus; ArrowUp/ArrowDown move among
sibling data rows with a roving Tab stop. Summary rows and summary cards are
not activatable.

`isCellFlashing(rowId, columnKey)` is an optional live callback input,
for example `[isCellFlashing]="flash.isFlashing"` when `flash` comes from
`injectChangedCellFlash`. It supplies `data-flash` on desktop cells and the
built-in mobile `card-value` wrappers. A custom card body owns its wrappers
and can apply the same callback there. Dirty tracking is independent:
`editing(commit, { onDirtyChange })` reports unsaved counts even when no
`dirtyIndicators()` feature is composed; adding that feature draws the
cell and row/card marks without changing who owns the data or confirms it.

## The Angular NG-ZORRO kit

`@adapttable/ng-zorro` is the themed Angular table built with
`ng-zorro-antd` controls over `@adapttable/angular`. It targets Angular 22
and NG-ZORRO 22.1.1. It participates in the shell-kit parts, feature and
conformance contracts and is a public npm package.
See [Angular getting started](./angular/getting-started.md) for installation
guidance. The host loads NG-ZORRO's global theme,
for example `@import "ng-zorro-antd/ng-zorro-antd.min.css";` in its global
stylesheet. The kit does not import the native kit or a second framework's
binding.

Import `AdaptDataTable` from the root and compose features from this kit's
own secondary entries. Its `<adapt-data-table>` uses the same Angular
`ColumnDef`, cell/header/footer templates and data tiers: `data`, or a
prebuilt `source` such as `injectServerData`'s. The binding
owns filtering, sorting, pagination and virtualization; NG-ZORRO's visual
table does not introduce a second state controller. Every write still calls
the host. `renderCard`, `renderRowActions`, `onRowClick`, `rowAppearance`,
`isCellFlashing`, `classNames` (`DataTableClassNames`) and the live labels
keep their Angular contracts on desktop and on the NG-ZORRO card layout.

The matching feature entries are:

- `/filters`: `filters`, `filterTypes`; `/header-filters`: `headerFilters`,
  `AdaptFilterHeaderRow`, `AdaptFilterHeaderControl`; `/saved-views`:
  `savedViews`, `AdaptSavedViewsPanel`
- `/column-menu`: `columnMenu`; `/column-groups`: `columnGroups`, `collapsibleColumnGroups`,
  `ColumnGroup`, `ColumnInput`; `/column-selection`:
  `columnSelectionCheckbox`; `/resizable-columns`: `resizableColumns`;
  `/multi-sort`: `multiSort`; `/fit-columns`: `fitColumns`
- `/bulk-actions`: `bulkActions`; `/row-actions`: `rowActions`,
  `RowActionsFeatureOptions`; `/row-reorder`: `rowReorder`; `/row-pinning`:
  `rowPinning`, `RowPinningFeatureOptions`; `/pinned-summary-rows`:
  `pinnedSummaryRows`; `/row-appearance`: `rowAppearance`,
  `RowAppearanceOptions`; `/extra-rows`: `extraRows`; `/cell-span`: `cellSpan`
- `/grouping`: `grouping`, `GroupingExtras`, `GroupSort`;
  `/grouping-panel`: `groupingPanel`; `/tree`: `tree`, `TreeFeatureOptions`;
  `/row-detail`: `rowDetail`, `RowDetailContext`, `nestedTable` and its
  `NestedTable`, `NestedTableContext`, `NestedTableDefaults`, `NestedTableFor`
  types; `/nested-table` also forwards that nested-table surface;
  `/virtualize`: `virtualize`
- `/editing`: `editing`, `rowEditing`, `AdaptRowEditActions`,
  `dirtyIndicators`, `editHistory`, `EditHistoryHandle`, `EditHistoryOptions`,
  `undoRedoButtons`; `/batch-editing`: `batchEditing`, `AdaptBatchEditBar`;
  `/cell-navigation`: `cellNavigation`
- `/find-in-table`: `findInTable`, `AdaptFindBar`, `AdaptFindToolbarButton`;
  `/command-palette`: `commandPalette`, `AdaptCommandPaletteLive`,
  `AdaptCommandPaletteButton`; `/context-menu`: `contextMenu`,
  `AdaptContextMenuLive`, `AdaptContextMenuSurface`, `AdaptContextMenuItem`,
  `AdaptContextMenuSeparator`
- `/side-panel`: `sidePanel`, `AdaptSidePanelLive`, `AdaptSidePanelFrame`,
  `AdaptSidePanelTab`, `AdaptSidePanelClose`; `/status-bar`: `statusBar`,
  `AdaptStatusBarLive`, `AdaptStatusBar`, `AdaptSelectionStatsBar`;
  `/selection-stats`: `selectionStats`
- `/density`: `densityChooser`; `/fullscreen`: `fullscreen`; `/export`:
  `exportCsv`, `exportXlsx`, `exportPdf`; `/print`: `print`

`/pivot` exports this kit's `AdaptPivotPanel`, `AdaptPivotRowHeader` and
`pivotTableModel`, together with the Angular pivot contracts described
above: `AdaptPivotPanelChrome`, `PivotPanelSlots`, `PivotConfig`, `PivotField`,
`PivotResult`, `PivotRow`, `PivotTableModel`, `PivotTableModelOptions`,
`PivotUrlBinding`, `PivotUrlStateOptions`, `injectPivotUrlState`, `pivot`,
`EMPTY_PIVOT_CONFIG`, `PIVOT_ROW_COLUMN_KEY` and
`URL_WRITE_DEBOUNCE_MS`.

`/features` gathers the feature factories and `RowActionsFeatureOptions`.
`/preset` exports `standardFeatures` and `StandardFeatureOptions`: its
default set is the columns menu, resizing, fitting, density, CSV export,
keyboard Find, fullscreen, multi-sort, header filters and status bar;
`findButton: true` draws the toolbar Find control, and grouping, bulk
actions, filters and saved views join when their options are supplied. An omitted feature renders no controls.

The root also exposes the kit's reusable table components:
`AdaptAutoFilterForm`, `AdaptColumnMenu`, `AdaptColumnHeaderRename`,
`AdaptColumnGroupToggle`, `AdaptColumnGroupButton`,
`AdaptColumnSelectCheckbox`, `AdaptColumnSelectBox`, `AdaptEditableCell`,
`AdaptNativeCellEditor`, `AdaptCheckboxCellEditor`, `AdaptFillHandle`,
`AdaptFillHandleControl`, `AdaptExpandToggle`, `AdaptGroupHeaderRow`,
`AdaptGroupHeaderCard`, `AdaptGroupMore`, `AdaptGroupingPanel`,
`AdaptPivotPanel`, `AdaptPivotRowHeader`, `AdaptSavedViewsPanel`,
`AdaptErrorState`, `AdaptTableSkeleton`, `AdaptTableRegion`, `AdaptTreeCell`,
`AdaptTreeToggle` and `AdaptTreeButton`. `AdaptNativeCellEditor` retains the
Angular component name but renders this kit's NG-ZORRO inputs, selects and
checkboxes. `BodyCellView`, `BodyRow`, `BodySlot`, `RowActionsCell`,
`TableView`, `TreeCellSlotProps`, `FiltersView` and `FiltersMode` describe the
same Angular view and slot inputs. `menuPopover` / `MenuPopover` manage
disclosure and dismissal; NG-ZORRO positions the actual portal.

The filter popover has no backdrop, sets the trigger's `aria-expanded`,
closes on an outside interaction or Escape, and restores trigger focus on
Escape. A nested select keeps the parent open while choosing an option and
consumes Escape before the parent. The filter drawer uses NG-ZORRO's real
backdrop. The command palette supplies the required
`CommandPaletteSlots.Surface` with an NG-ZORRO modal. `AdaptAttrs` forwards
whole prop records to the generated semantic table and inner controls using
its target bridge, so labels, validation, focus refs and event behavior land
on the real element.

The exported `AdaptDesktopTable`, `AdaptMobileCards`, `AdaptPaginationFooter`,
`AdaptFiltersForm`, `AdaptFilterDrawer`, `AdaptFilterPopover`,
`AdaptFilterChips`, `AdaptBulkBar`, `AdaptSavedViewsMenu`,
`AdaptDensityButton`, `AdaptFullscreenButton`, `AdaptExportButton`,
`AdaptPrintButton` and `AdaptUndoRedoButtons` remain internal composition
controls. `AdaptOverlayOrigin`, `registerOverlayOrigin`, `overlayContains`,
`overlayEscapeHandled` and `OVERLAY_Z` are internal portal-ownership and
dismissal bridges, not additional public feature APIs.

`@adapttable/ng-zorro/assistant` is opt-in. `tableAssistant` and
`agentApproval` compose `AdaptTableAssistant` and `AdaptAgentApproval`.
`TABLE_ASSISTANT_SLOTS` contains `AdaptAssistantPanel`,
`AdaptAssistantSheet`, `AdaptAssistantWindow`, `AdaptAssistantButton`,
`AdaptAssistantInput`, `AdaptAssistantBadge`, `AdaptAssistantMenu` and
`AdaptAssistantLanguageChip`. `AGENT_APPROVAL_SLOTS` contains
`AdaptApprovalButton`, `AdaptApprovalAction` and `AdaptApprovalList`.
These controls use NG-ZORRO cards, drawer, buttons, input, tags, menu and
select; AI sessions and transports remain in the separate AI packages.
Importing the root table does not import the assistant or AI runtime.

## Additional Angular kits

Seven more Angular kits are published on npm. They use
the same `AdaptDataTable` inputs, public parts,
and feature-factory contracts described above, with kit-owned controls:

- [Angular Material](./angular/material.md): `@adapttable/angular-material`.
- [Taiga UI](./angular/taiga-ui.md): `@adapttable/taiga-ui`.
- [ng-bootstrap](./angular/ng-bootstrap.md): `@adapttable/ng-bootstrap`.
- [Spartan](./angular/spartan.md): `@adapttable/spartan`.
- [ngx-bootstrap](./angular/ngx-bootstrap.md): `@adapttable/ngx-bootstrap`.
- [Angular Aria](./angular/aria.md): `@adapttable/angular-aria`.
- [Angular CDK](./angular/angular-cdk.md): `@adapttable/angular-cdk`.

Aria and CDK combine their behavior primitives with adapter-owned native controls;
they are not a styled component kit. Follow each guide's peer dependencies,
styles and provider setup. Built workspace packages can be used before the
registry release completes.

Material exports `AdaptMaterialCellEditor`, the kit's editable-cell surface,
and the overlay surfaces `AdaptMaterialDialog` and `AdaptMaterialPopover`.
The CDK overlay surface is `AdaptCdkPopover`; `CdkPopoverTriggerContext` describes
its trigger template context. Taiga's `provideAdaptTaiga` installs its integration
providers, and `AdaptTaigaRoot` supplies the required root/content environment.

The following `ɵ` exports are internal cross-entry implementation bridges, not
application extension points or a stable API: Taiga's `ɵTAIGA_CONTROLS` and
`ɵAdaptTaigaLabels`, `ɵAdaptTaigaDropdownLabel` and `ɵAdaptTopLayer`; the
`ɵAdaptRowActionHint` of Material, Spartan, Taiga UI and both Bootstrap kits; ng-bootstrap's `ɵbootstrapModal` and
`ɵbootstrapPopperOptions`; ngx-bootstrap's `ɵbootstrapModal` and
`ɵinjectBootstrapOverlayContainer`, `ɵAdaptDialogToggle`; and Spartan's `ɵHlmButton`, `ɵHlmInput`,
`ɵHlmCheckbox`, `ɵHlmNativeSelect`, `ɵHlmNativeOption`, `ɵHlmPopover`, `ɵHlmPopoverLabel`,
`ɵprovideTablePanels`, `ɵprovideTableDialogs` and `ɵSpartanSelection`.
Applications should use the documented table, feature and provider APIs instead.

## Other packages

- `@adapttable/i18n` — `getDirection(locale)`, `isRtlLocale(locale)`,
  `hasLocale(locale)`, `primarySubtag(locale)`, `RTL_LANGUAGES`, `LocaleKey`
  and `loadLabels(locale)`, which fetches one preset on demand;
  `@adapttable/i18n/table-labels` serves `loadTableLabels(locale)`, that
  language without the assistant's strings (`TableLocaleLabels`), and
  `@adapttable/i18n/assistant-labels` serves `loadAssistantLabels(locale)`,
  those strings alone (`AssistantLocaleLabels`);
  `@adapttable/i18n/catalog` serves `getLabels(locale)` and `locales`, and
  `@adapttable/i18n/locales/<tag>` one preset each (`en`, `ar`, … `zhTW`) —
  see [i18n & RTL](./i18n-rtl.md).
- `@adapttable/cli` — binary `adapttable init [--kit <kit>] [--force]`; programmatic
  `detectFramework`, `detectKit`, `choosePackageManager`, `installCommand`,
  `scaffoldFiles`, `runInit` plus the pieces they compose: `KITS` / `KitInfo` / `SHADCN`
  describe the detectable kits, `packagesFor` and `mergeDependencies`
  compute what to install, `starterComponent` / `ScaffoldFile` /
  `STARTER_PATH` describe the scaffold, `PackageManager` names the
  supported managers, `InitError` is the typed failure, and
  `InitOptions` / `InitResult` / `InitIO` parameterize `runInit` for
  testing. `Framework` is `"react" | "angular" | "vue"`; `detectFramework` requires both
  an `@angular/core` dependency and `hasAngularJson: true` to select Angular.
  `detectKit` accepts `framework` alongside the existing shadcn context, and
  `InitResult.framework` reports the choice. Angular scaffolds a standalone
  `PeopleTable` in `src/app/peopleTable.ts`; React keeps `src/PeopleTable.tsx`.
  A declared Vue dependency selects Vue, which scaffolds `src/PeopleTable.vue`
  and native kit setup for plain Vue/Vite applications. Nuxt projects receive
  module setup guidance instead of generated Vite files. All nine Angular and
  thirteen Vue kits are published. `KitInfo.privatePreview` is optional metadata
  for unpublished kits; none of the supported kits currently needs it.
  Init writes starter files and prints install guidance; it does not
  install packages or query registry availability.
- **React adapter packages** — each exports its `DataTable` with `DataTableProps`,
  `DataTablePropsBase`, `DataTableSlots` and `SavedViewsMenuProps` (plus the
  shared core re-exports). `DataTableProps` is `DataTablePropsBase`.
  `@adapttable/unstyled` also exports `IconProps`, the props its
  exported icons take, so a caller supplying one has a name for the argument; Radix and Base UI export their accent unions
  (`RadixAccentColor`, `BaseUiAccentColor`); Mantine also exports its
  chrome as reusable components (`ActiveFilterChips`, `AutoFilterForm`,
  `EmptyState`, `ErrorState`, `FilterDrawer`, `PaginationFooter`,
  `TableSkeleton`, each with a `…Props` companion:
  `ActiveFilterChipsProps`, `AutoFilterFormProps`, `EmptyStateProps`,
  `ErrorStateProps`, `FilterDrawerProps`, `PaginationFooterProps`,
  `TableSkeletonProps`); unstyled and shadcn export their building blocks
  (`FilterPanel` / `FilterPanelProps`,
  `FilterPopover` / `FilterPopoverProps`, `AutoFilterForm`, the `cx`
  class joiner) and shadcn additionally ships `shadcnClassNames`, the
  preset map behind its default look.

## Vue binding and kits

`@adapttable/vue`, `@adapttable/vue-unstyled` and the twelve Vue UI kits below are
published on npm, requiring Vue
`^3.5.0` or a kit's newer floor. The
[Vue getting-started guide](./vue/getting-started.md) and
[Vue API reference](./vue/api.md) describe the source, rendering, lifecycle
and native-control surface; the [Vue feature guide](./vue/features.md) covers
optional feature composition. The React prop tables above do not define Vue's
API. The optional `@adapttable/ai-vue` package and native assistant surfaces are
covered by the [Vue assistant guide](./vue/assistant.md).

`rowDetail` and `nestedTable` from `@adapttable/vue/features` take
`RowDetailFeatureOptions`: the rows whose panel starts open
(`defaultExpandedRowIds`), or `expandedRowIds` with `onExpandedRowIdsChange` to
control expansion.

`cards()`, on `@adapttable/vue/features` and each kit's `/cards` entry, draws the
rows as cards on a phone, with the sort choice in the toolbar. Without it the
table scrolls sideways there.

`search()`, on each kit's `/search` entry, draws the search field in the toolbar.
Without it the table draws no field; its source can still be searched, and a set
`defaults.search` still applies.

`urlState()` (`UrlStateFeatureOptions`), on `@adapttable/vue/features` and each
kit's `/url-state` entry, keeps the view in the address. `key` is the table's
namespace there and `adapter` the address to use; each may be a ref or a getter.
Without it the view lives in memory.

### Vue UI kits

Each kit renders the same Vue `DataTable` props, public parts and feature-factory
contracts with its own controls. The cell editors, row actions and batch bar
named below are on each kit's `/editing` entry, the filter field on `/filters`
and the header filter on `/header-filters`. Follow each guide's peers, styles and setup:

- [Ant Design Vue](./vue/ant-design-vue.md): `@adapttable/ant-design-vue` — `AntdEditableCell`, `AntdRowEditActions`, `AntdBatchEditBar`, `FilterField`, `AntdHeaderFilter`.
- [Element Plus](./vue/element-plus.md): `@adapttable/element-plus` — `ElementEditableCell`, `ElementRowEditActions`, `ElementBatchEditBar`, `FilterField`, `ElementHeaderFilter`.
- [Naive UI](./vue/naive-ui.md): `@adapttable/naive-ui` — `NaiveEditableCell`, `NaiveRowEditActions`, `NaiveBatchEditBar`, `NaiveFilterField`, `NaiveHeaderFilter`, and the `/renderers` entry's `NaiveDesktopTable`, `NaiveMobileCards` and `naiveTableControls`.
- [Nuxt UI](./vue/nuxt-ui.md): `@adapttable/nuxt-ui` — `NuxtEditableCell`, `NuxtRowEditActions`, `NuxtBatchEditBar`, `NuxtFilterField`, `NuxtHeaderFilter`.
- [Quasar](./vue/quasar.md): `@adapttable/quasar` — `QuasarEditableCell`, `QuasarRowEditActions`, `QuasarBatchEditBar`, `QuasarFilterField`, `QuasarHeaderFilter`.
- [Reka UI](./vue/reka-ui.md): `@adapttable/reka-ui` — `FilterField`, `HeaderFilter`.
- [Headless UI](./vue/headless-ui.md): `@adapttable/vue-headless-ui` — `FilterField`, `HeaderFilter`.
- [Ark UI](./vue/ark-ui.md): `@adapttable/vue-ark-ui` — `EditableCell`, `RowEditActions`, `BatchEditBar`, `FilterField`, `HeaderFilter`.
- [BootstrapVue Next](./vue/bootstrap-vue-next.md): `@adapttable/bootstrap-vue-next` — `BvnEditableCell`, `BvnRowEditActions`, `BvnBatchEditBar`, `FilterField`, `BvnHeaderFilter`.
- [Vuestic UI](./vue/vuestic-ui.md): `@adapttable/vuestic-ui` — `VuesticEditableCell`, `VuesticRowEditActions`, `VuesticBatchEditBar`, `FilterField`, `VuesticHeaderFilter`.
- [shadcn-vue](./vue/shadcn-vue.md): `@adapttable/shadcn-vue` — `FilterField`, `BasicFilterField`, `FilterTree`, `FilterChips`, `HeaderFilter`, with `BasicFilterFieldProps`, `FilterChipsProps` and `HeaderFilterProps`.
- [Vuetify](./vue/vuetify.md): `@adapttable/vuetify` — `VuetifyEditableCell`, `VuetifyRowEditActions`, `VuetifyBatchEditBar`, `VuetifyFilterField`, `VuetifyHeaderFilter`.

### Sources, rendering and controllers

| Vue export                                                                    | Signature or role                                                                                                                                            |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `MaybeRefOrGetterOptional<T>`                                                 | A value, readonly optional-value ref or getter. Domain callbacks remain ordinary callbacks.                                                                  |
| `FrontendDataState`, `ServerDataState`, `QuerySourceState`                    | Readonly shallow `TableSource<TRow>` refs from `useFrontendData`, `useServerData` and `useQuerySource`.                                                      |
| `SourceViewportOptions`                                                       | Reactive pagination mode, forced mobile layout and breakpoint inputs shared by sources.                                                                      |
| `TableQueryInfo`                                                              | Server request `signal` and canonical `key`; hosts must reject aborted results before publishing.                                                            |
| `InfiniteQueryState<TPage>`                                                   | Query-library result with reactive data/status and ordinary fetch/refetch methods. The setup-time query factory owns its lifecycle.                          |
| `TableUrlActions`                                                             | Stable view-store setters returned alongside the readonly snapshot by `useTableUrlState`.                                                                    |
| `RenderFunction<TContext>`                                                    | A context-to-`VNodeChild` function; never interpreted as a getter.                                                                                           |
| `ComponentProps<TComponent>`                                                  | Public props inferred from an SFC, Vue component or functional component.                                                                                    |
| `ComponentRenderer<TContext>`, `componentRenderer`                            | Explicit component-plus-props-mapper descriptor and its required-prop-checking factory.                                                                      |
| `renderContent`, `renderCell`, `renderHeader`, `renderFooter`                 | Render a typed context. Column renderers win over table slots; text fallback is last.                                                                        |
| `columnPathText(value)`                                                       | Primitive/path-value text fallback, returning a string or null for unsupported structured values.                                                            |
| `useSelection(options)`                                                       | Controlled or local selected IDs, header state, all-matching scope, selection actions and native-control attribute records.                                  |
| `DataTableHandle<TRow>`                                                       | `runtime`, `getView()` and `focus()`; the native kit exposes this through its component ref.                                                                 |
| `useDataTableBase`                                                            | The table `useDataTable` and a kit's table build on, exported as a type alone: `UseDataTableResult` is its return type.                                      |
| `UseDataTableShellOptions`, `ResolvedTableOptions`, `UseDataTableShellResult` | Shell input, merged feature/explicit options and composed source/table/model/runtime result types. Runtime `useDataTableShell` comes from the adapter entry. |

### Vue adapter structure and lifecycle

These runtime helpers come from `@adapttable/vue/adapter`.

| Export                                                                                                                                                  | Role                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `renderPaginationFooter`, `PaginationFooterControls`, `createPaginationFooter`                                                                          | The footer pager drawn from the kit's select and button (`PaginationFooterControls`), and the `PaginationFooter` component an app places itself, fed by `usePagination(link)` from `@adapttable/vue/features`.                                                                    |
| `DesktopTableChrome`, `MobileCardsChrome`                                                                                                               | Structural Vue renderers taking a model, required control slots and optional class names. The card list also takes `card`, the kit's own card around the row's regions.                                                                                                           |
| `createAdapterCardsFeature`, `CARDS_BODY`, `CardsBodyProps`, `CardsBodyDraw`                                                                            | Turns a kit's card list into its `cards()`: the function given draws the list from its model, the table's controls and the class names, most simply `MobileCardsChrome` with the kit's `card`. Without a function each row is a plain `article`.                                  |
| `createAdapterSearchFeature`, `SEARCH_FIELD`, `SearchFieldProps`                                                                                        | Turns a kit's input into its `search()`: the function given draws the field from its attributes, label, value and change callback.                                                                                                                                                |
| `createAdapterCollapsibleColumnGroupsFeature`, `ColumnGroupToggleDraw`                                                                                  | Turns a kit's toggle into its `collapsibleColumnGroups()`.                                                                                                                                                                                                                        |
| `tableHeaderRows`, `HeaderRowParts`, `columnGroupHeaders`, `HeaderGroupsDraw`                                                                           | The rows of a table's header in a kit's own elements, and the rows over column groups that the column-group features draw.                                                                                                                                                        |
| `tableRowView`, `TableRowViewContext`, `desktopRowContext`                                                                                              | Draws one body row or card in a component of its own, so it redraws for its own changes: a new row model, table model, controls or class names, or state it read. `desktopRowContext(controls, model)` is the table model as a desktop row reads it, kept while those values are. |
| `tableCellProps`                                                                                                                                        | A body cell's props: its attributes under the kit's class, its part and its key. The cells of a column share one props object; never write to it.                                                                                                                                 |
| `funnelGlyph`, `pinGlyph`, `FUNNEL_PATH`, `PIN_PATH`                                                                                                    | The filter funnel and the pin every Vue kit draws: the `svg` for a kit that draws it itself, the path for a kit icon that takes one.                                                                                                                                              |
| `trapTab`, `firstTabbable`, `finishOverlayFocus`, `focusControlRef`, `useOutsideDismiss`, `rtlScrollbarGutter`, `isElementRef`, `eventHandlers`         | Focus, dismissal and scrollbar helpers for a kit whose own overlays need them: a Tab trap for a modal panel, focus handed back to the opener, a press outside a panel, the right-to-left scrollbar gutter, and readers for a control's ref and listeners.                         |
| `CardRegions`, `FilterChipProps`, `SurfaceActionProps`, `SurfaceEmptyProps`, `SurfaceErrorProps`, `SurfaceRefreshingProps`                              | What the optional card, chip, empty, error and refreshing slots receive. See the [Vue control contract](./vue/api.md#adapter-shell-and-structural-chrome).                                                                                                                        |
| `sortGlyph`, `touchTarget`, `inOwnPopup`, `TABLE_PROP_DEFAULTS`                                                                                         | The arrow after a sortable heading, a 44 px label around a small control, whether a press landed in a popup a panel's own field opened, and what a kit's table is given for the props the app leaves out.                                                                         |
| `placeMenuAtPoint`, `floatMenu`, `FLOATING_MENU_STYLE`, `PlaceFloatingMenu`, `assistantButtonStyle`, `TableAssistantControlStyle`, `columnGroupCaption` | Menu placement, the assistant's launcher shape, and a group caption with its toggle beside it.                                                                                                                                                                                    |
| `keepTableControls`, `NO_CLASS_NAMES`                                                                                                                   | One controls object while the host's slots stay the same, and one shared empty class-name set, so rows keep their props across redraws of the table.                                                                                                                              |
| `TableChromeSlots`, `SortButtonProps`, `SelectionCheckboxProps`                                                                                         | Typed adapter-control contracts; missing controls throw rather than rendering a native fallback.                                                                                                                                                                                  |
| `SelectionCheckboxAttrs`, `SelectionCheckboxControl`, `selectionCheckboxControl`, `selectionCheckboxInputAttrs`                                         | Typed checkbox state and a single toggle action, with safe DOM attributes for widgets that own their model-value event API. See the [Vue control contract](./vue/api.md#adapter-shell-and-structural-chrome).                                                                     |
| `TableChromeClassNames`                                                                                                                                 | Semantic table, selection, group, action, resize and card class hooks.                                                                                                                                                                                                            |
| `useDesktopTableModel`, `useMobileCardsModel`                                                                                                           | Computed desktop/card projections from a headless table.                                                                                                                                                                                                                          |
| `railCellAttrs`, `TableRail`                                                                                                                            | A rail cell's attributes: sticky past the rails before it while a column is pinned to its edge.                                                                                                                                                                                   |
| `DesktopTableModel`, `MobileCardsModel`                                                                                                                 | Complete semantic attributes, rows, header/card layout and optional body-slot projections.                                                                                                                                                                                        |
| `TableHeaderModel`, `TableRowModel`, `TableCellModel`, `TableBodySlot`                                                                                  | Header controls/context, row wiring, cell context/decorations and structural row/group/extra/padding variants.                                                                                                                                                                    |
| `toVueAttrs`, `toVueStyle`, `mergeVueAttrs`, `keptAttrs`                                                                                                | Translate neutral events/styles and merge complete semantic bindings without losing listeners or class/style composition. `keptAttrs(read)` is a computed that keeps its last object while the entries stay equal.                                                                |
| `elementRef`, `composeElementRefs`, `useElementRef`                                                                                                     | Resolve semantic DOM targets from Vue refs and release old targets before publishing replacements.                                                                                                                                                                                |
| `useElementClass`                                                                                                                                       | Keeps a host's class on a native element a UI library draws inside its own wrapper.                                                                                                                                                                                               |
| `useScopeActivity()`                                                                                                                                    | Mounted/activated state; false during component SSR, deactivation and disposal.                                                                                                                                                                                                   |
| `scheduleTick(work)`                                                                                                                                    | Runs work after Vue commits the DOM and rethrows its failure instead of discarding it.                                                                                                                                                                                            |
| `mountForcedColorsStyles(features)`                                                                                                                     | Adds the table's high-contrast rules, and each composed feature's, once the table mounts; a server render never touches `document`.                                                                                                                                               |
| `useExternalStore(store)`                                                                                                                               | Readonly shallow snapshot bridge with replacement-aware subscriptions and cleanup.                                                                                                                                                                                                |
| `FeatureLifecycle`, `useFeatureLifecycle`                                                                                                               | Retained feature scopes and registrations, with reconcile/dispose operations and a reactive host snapshot.                                                                                                                                                                        |
| `TableFeatureState`, `OwnedFeatureState`, `provideFeatureState`                                                                                         | Table-local state, ownership-safe publication cleanup and descendant injection. `createFeatureState` constructs the registry; `useFeatureState` reads it.                                                                                                                         |

### Vue feature composition and model channels

`@adapttable/vue` exports `ComposedFeature`, `TableFeature` and
`StaticTableFeature`. `/features` exports `feature`; `/adapter` exports
`extendFeature`, `normalizeFeatures`, `featureOptionsOf`, `featureSlotFillsOf`,
`renderFeatureSlot`, `assertRequiredSlots` and `eraseTableRuntime`. Normalization validates stable
IDs and keeps the last duplicate before patch/slot composition. Required slots
are enforced; setup/mount resources are scoped to feature identity and
dependencies. Runtime erasure preserves identity and permits only rows from
that same table to cross the neutral boundary.

The following adapter-entry channels publish optional extension models. They
do not install UI or make the current native kit support every feature.

| Channel or projection                                                      | Meaning                                                                                                           |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `ROW_PINNING_MODEL`, `rowPinningModelKey`                                  | Typed row-pinning state used by body projection and action composition.                                           |
| `EDITING_MODEL`, `editingModelKey`, `editableCellSlotKey`                  | Editing bundle and required Vue editable-cell content slot.                                                       |
| `EDIT_HISTORY_MODEL`, `editHistoryModelKey`                                | Edit-history state used to prepare optional undo/redo toolbar props.                                              |
| `ROW_ACTIONS_MODEL`, `rowActionsModelKey`, `RowActionsModel`               | Add availability and resolved/host row actions.                                                                   |
| `COLUMN_RESIZE_MODEL`, `ColumnResizeModel`                                 | Per-header semantic resize attributes; requires an adapter resize control.                                        |
| `HEADER_FILTER_MODEL`, `headerFilterModelKey`, `HeaderFilterModel`         | Column-keyed header-filter control models.                                                                        |
| `VueHeaderFilterControlProps`, `headerFilterSlotKey`                       | Direction-aware neutral filter props and the typed Vue render slot.                                               |
| `TableBodyProjectionInput`, `TableBodyProjection`, `TableBodyProjector`    | Transform the base desktop and mobile models together, with optional pinning context.                             |
| `RowActionControlsInput`, `RowActionControl`, `RowActionControlsProjector` | Map a row and action list into labeled semantic controls using adapter confirmation and a live enabled predicate. |

See the [Vue reference](./vue/api.md) for signatures, lifecycle details, typed
examples and the exact native `DataTableProps`, `DataTableSlots` and
`DataTableClassNames` contracts.

### Vue integrated feature contracts

Use the native import map and examples in [Vue feature composition](./vue/features.md).
Binding factories provide behavior and require adapter slots; the native kit's
factories include the corresponding controls. Public entry points are listed
in the [Vue API](./vue/api.md#entry-points).

| Filter export                                                                             | Signature or role                                                                                                                                                                    |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `FiltersOptions`, `filters`, `filterTypes`                                                | `filters<TRow>(defs?, { mode?, tree? })`; `filterTypes(specs)` registers filter semantics. See [Vue filtering](./vue/features.md#filtering).                                         |
| `FILTER_VIEW`, `filterViewKey`, `FilterPanelModel`                                        | Table-owned panel state: definitions/source/registry, trigger, anchor, mode, optional tree and fullscreen container.                                                                 |
| `FilterPanelChrome`, `FilterPanelSlots`, `FilterPanelClassNames`                          | Structural form/panel using required Trigger, Button, Field, Popover and Drawer slots, plus Tree when enabled; wrapper class hooks.                                                  |
| `FilterTriggerProps`, `FilterPanelButtonProps`, `FilterPanelSurfaceProps`                 | Trigger count/ref/actions, labeled action button, and open/anchor/content/container/close contracts for kit overlays.                                                                |
| `useTextFilterWidget`, `useRangeFilterWidget`, `useBooleanFilterWidget`                   | Reactive definition and source inputs to computed widget models with guarded write actions.                                                                                          |
| `useFilterField`, `FilterFieldOptions`, `FilterFieldModel`, `FilterFieldControl`          | Definition/source/labels/registry input to an ID, label, loading/error and discriminated control list; explicit ID required outside a component.                                     |
| `useFilterFieldWith`, `FilterFieldPart`, `FilterFieldDraft`, `FILTER_FIELD_PARTS`         | A field model drawn by only the given parts (`textFieldPart`, `rangeFieldPart`, `booleanFieldPart`, `selectFieldPart`, `multiSelectFieldPart`); `FILTER_FIELD_PARTS` holds all five. |
| `FilterWidget`, `AdapterFiltersFeature`, `filterWidgetComponent`, `FilterOptionsState`    | A kit widget, a kit's `filters`/`filtersWith` result, and the component a panel draws for a definition; throws when the kind has no widget.                                          |
| `useRegisteredFilterRender`                                                               | What a filter type's registered `render` draws for a field, called through the field's action owner; `undefined` when the type registered none.                                      |
| `FilterFieldChrome`, `FilterFieldSlots`, `FilterFieldClassNames`                          | Structural field with required Input/Select/Checkbox slots and field/label/control class hooks.                                                                                      |
| `FilterInputProps`, `FilterSelectProps`, `FilterCheckboxProps`                            | Labels, current values or checked state, semantic attrs and a single value-change action for filter controls.                                                                        |
| `useChecklistWindow`, `useChecklistModel`, `ChecklistChromeModel`                         | Reactive virtual choice window and combined checklist state/labels/ref/scroll projection consumed by `ChecklistChrome`. This does not virtualize table rows.                         |
| `useFilterTree`, `FilterTreeOptions`                                                      | Definitions and a source with tree writes to refs for disclosure/tree/actions; add, replace, remove and change combinators.                                                          |
| `useFilterTreeModel`, `FilterTreeModel`, `FilterTreeChrome`                               | Resolve labels/registry and render recursive AND/OR structure through Select/Input/Button/Disclosure slots.                                                                          |
| `useHeaderFilter`, `HeaderFilterOptions`, `HeaderFilterChrome`, `HeaderFilterChromeSlots` | Computed header overlay state from neutral props plus optional ID/direction; required Trigger/Popover/Field controls.                                                                |
| `NativeFilterField`, `ChecklistFilter`, `FilterTreeBuilder`, `NativeHeaderFilter`         | Native components accepting the corresponding field, checklist, tree-builder and header-filter props; exported by native filter entries.                                             |

`FilterChipsChrome` from `@adapttable/vue/adapter` renders the active chip list
from `ActiveFilterChipsSlotProps`. Its required `FilterChipsSlots` provide Remove
and Clear controls, each receiving `FilterChipButtonProps` with semantic attrs
and a localized label; `FilterChipsClassNames` styles the list and its chips.
The native filters feature supplies these controls and keeps writes host-owned.

For a compact filter inside a header, `useFilterHeaderControl` accepts
`FilterHeaderControlOptions` and returns a computed `FilterHeaderControlModel`.
`FilterHeaderControlChrome` uses required `FilterHeaderSlots`;
`FilterHeaderChrome` combines `FilterHeaderRowProps` and `FilterHeaderRowSlots`
to align controls with the table's columns. Native `FilterHeaderControl` and
`FilterHeaderRow` are available from `@adapttable/vue-unstyled/header-filters`.
The `headerFilters()` feature keeps its header-funnel overlay behavior. See the
[compact header controls](./vue/features.md#filtering) for composition and the
native drawer's explicit stylesheet import.

| Editing export                                                                         | Signature or role                                                                                                                                                                                          |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TableEditingOptions`, `TableEditingModel`, `useTableEditing`                          | Host rows, columns, row key, write callbacks and lifecycle/validation options to computed editing bundle and history. [Vue editing example and contracts](./vue/features.md#editing-and-host-persistence). |
| `ExternalStoreOptions`                                                                 | Optional reactive `active` input shared by editing composables and `useExternalStore`; the owner scope still gates resources.                                                                              |
| `useEditValidation`                                                                    | Reactive `EditValidationStoreOptions` to validation state and async check; obsolete checks are invalidated.                                                                                                |
| `useEditableCell`, `useEditableCellModel`, `VueEditableCellProps`, `EditableCellModel` | Neutral cell-controller input or Vue slot props to guarded controller and activation/editor/focus/error presentation.                                                                                      |
| `EditableCellChrome`, `EditableCellChromeSlots`, `EditableCellClassNames`              | Structural editable cell using required Activate/Editor/Button slots; wrapper/error class hooks.                                                                                                           |
| `EditableCellEditorProps`, `editableCustomControl`                                     | Controller, label, semantic attrs, focus/change/blur/keyboard actions; `editableCustomControl(model)` maps them to `CustomCellEditorCtrl`.                                                                 |
| `EditingActionSlots`, `EditingActionButtonProps`                                       | Required Button contract used by `RowEditActionsChrome`/`BatchEditBarChrome`; label, part, optional icon, semantic attrs and click action.                                                                 |
| `EDITING_CHROME_MODEL`, `editingChromeModelKey`, `EditingChromeModel`                  | One table-owned row/batch action projection over the editing bundle.                                                                                                                                       |
| `rowEditActionsSlotKey`, `batchEditBarSlotKey`                                         | Required row-typed feature slots for row Save/Cancel actions and the batch save bar.                                                                                                                       |
| `NativeEditableCell`, `NativeRowEditActions`, `NativeBatchEditBar`                     | Native implementations of editable-cell, row-action and batch-bar prop contracts.                                                                                                                          |

| Hierarchy, rows and columns export                          | Signature or role                                                                                                                                                                                            |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `groupingModelKey`, `treeModelKey`, `rowDetailModelKey`     | Typed state keys for `TableGrouping`, `TableTree` and `TableRowDetail`. See [Vue hierarchy](./vue/features.md#grouping-trees-and-expandable-rows).                                                           |
| `GroupRowModel`, `TreeCellModel`, `RowDetailModel`          | Group controls/aggregate layout, a tree entry with semantic toggle attrs, and an expanded detail renderer with toggle attrs.                                                                                 |
| `GroupRowChrome`, `GroupRowChromeProps`                     | Desktop/mobile group structure with required Button and Checkbox slots.                                                                                                                                      |
| `mountGrouping`                                             | `mountGrouping(context: FeatureMountContext<TRow>): void` installs the scoped grouping model; ordinary consumers compose `grouping()`.                                                                       |
| `LazyChildrenVueOptions`                                    | Neutral lazy-loading options plus reactive `enabled`; `useLazyChildren` returns computed loading/failure state and `loadIfNeeded`.                                                                           |
| `TableRowInventory`                                         | Separate loaded rows for edit liveness and visible hierarchy rows for selection/runtime traversal. [Visible versus loaded rows](./vue/row-grouping.md#visible-rows-and-loaded-rows).                         |
| `HeadlessRowsOptions`, `HeadlessBodySlot`                   | Span, summary, extra-row, appearance and offset inputs for row projection; alias of the Vue structural body-slot union.                                                                                      |
| `RowMutationAction`, `rowActionControls`                    | A host mutation action preserving the persistence result, and a projection to semantic controls with guarded confirmation. [Vue row actions](./vue/features.md#columns-rows-and-actions).                    |
| `rowActionContent`, `RowActionContent`, `rowActionIconOnly` | A row action button's content: the action's `icon` (vnode, component or glyph) with the label as its accessible name, or the label alone; as a component for templates; and whether the button is icon-only. |
| `ColumnResizeHandleOptions`, `ColumnResizeHandleProps`      | Cancellation/options and semantic pointer/keyboard props for a resize handle; the binding owns its interaction lifetime.                                                                                     |
| `resolveCellSpan`                                           | `resolveCellSpan(args, getCellSpan, remainingCols, remainingRows)` resolves/clamps span geometry for a body projector.                                                                                       |
| `VueComputedColumnSpec`, `computed`                         | The Vue root's `computed(spec)` derives a `ColumnDef` with typed Vue column options; alias it on import when also using Vue's reactive `computed`. [Vue columns](./vue/api.md#columns-and-rendering).        |

| URL and view-control export                                                                  | Signature or role                                                                                                                                                               |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useUrlSlice`, `UrlSliceOptions`                                                             | Reactive URL adapter/key/sync/SSR seed plus neutral spec/config to a readonly value ref, `set` and `flush`. [Vue state persistence](./vue/saved-views.md#what-a-view-restores). |
| `URL_WRITE_DEBOUNCE_MS`                                                                      | Shared delay used by the density URL slice; call its returned `flush` to finish pending writes.                                                                                 |
| `ViewControlPresentation`, `ViewControlButtonProps`                                          | Resolved labels, direction, optional classes/container; a button receives semantic attrs and label.                                                                             |
| `DensityControlProps`, `DensityChooserSlots`, `DensityChooserChrome`, `DENSITY_CONTROL`      | Effective density/change action and required Control slot with localized options; installs through `densityChooser()`.                                                          |
| `FullscreenControlProps`, `FullscreenButtonChrome`, `FULLSCREEN_CONTROL`, `FULLSCREEN_MODEL` | Browser fullscreen state, required Button slot and table-owned model; no control renders when unsupported.                                                                      |
| `SavedViewsControlProps`, `SAVED_VIEWS_CONTROL`, `SAVED_VIEWS_MODEL`                         | Saved-view model/actions carried by the required native/kit control slot and table state channel.                                                                               |
| `SavedViewsMenuChrome`, `SavedViewsMenuChromeProps`, `SavedViewsMenuSlots`                   | Disclosure, keyboard and focus structure requiring Trigger/Button/Input/Panel controls. [Vue Saved Views](./vue/features.md#density-fullscreen-and-saved-views).                |

The Vue root exports `useColumnLayoutUrlState`,
`UseColumnLayoutUrlStateOptions` and `UseColumnLayoutUrlStateResult` for a
controlled URL layout: readonly shallow `layout`, `onLayoutChange` and `flush`.
`URL_WRITE_DEBOUNCE_MS` names its debounce interval.
`useColumnLayoutStorageState`, `UseColumnLayoutStorageStateOptions` and
`UseColumnLayoutStorageStateResult` offer the same layout/change pair for a
browser preference with reactive storage/key/defaults. Bind either owner to
the native prop/event explicitly. For URL-backed Saved Views, pass `flush`
as `UseSavedViewsOptions.flushViewState` so Save/Apply finishes pending layout
writes. See [Vue layout persistence](./vue/saved-views.md#persist-column-layout-explicitly)
for complete examples and lifecycle behavior.

The Vue table does not opt into column-layout persistence automatically.
Saved Views restore connected URL slices; controlled props stay authoritative,
and selection, tree/detail expansion, edit drafts and host data are not captured.
See [what a view restores](./vue/saved-views.md#what-a-view-restores) before choosing
which state your application persists.

### Vue actions and adapter channels

Applications import native factories from `@adapttable/vue-unstyled`; custom
kits import the corresponding binding factory and fill its required control
slot. The [Vue action adapter guide](./vue/actions.md#build-action-controls-for-another-vue-kit)
shows a complete bulk-action factory and explains the table-local state/control
pairing. The Vue root forwards shared action contracts as types; runtime keys are
available from `@adapttable/vue/adapter`.
Reading a state key does not install a feature.

| Export and owner                                                                                              | Signature or role                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ActionPresentation` (`@adapttable/vue/adapter`)                                                              | Resolved labels and direction, optional class names and table overlay container passed to action controls.                                                                                                                                                                                                                                                                      |
| `ActionButton`, `ActionButtonSlots` (`@adapttable/vue/adapter`)                                               | Button label, optional Vue icon and complete semantic attrs; the required `Button(props): VNodeChild` fill renders the kit's control.                                                                                                                                                                                                                                           |
| `BulkActionsModel`, `BULK_ACTIONS_MODEL` (`/adapter`)                                                         | Selected count, pending/error state, all-matching banner and actions; `run`, `clear` and `selectAllMatching` use the current selection. The key reads its table-local ref.                                                                                                                                                                                                      |
| `BULK_ACTIONS_CONTROL`, `BulkActionsChrome`, `BulkActionsChromeProps`, `BulkActionsSlots` (`/adapter`)        | The slot carries presentation plus model; the Chrome adds the required Button fill and renders selection actions, pending/error feedback and the scope banner.                                                                                                                                                                                                                  |
| `CommandPaletteModel`, `COMMAND_PALETTE_MODEL`, `COMMAND_PALETTE_CONTROL` (`/adapter`)                        | Model has `open`, `button`, `commands`, `show()` and `close()`; the state key publishes it and the control slot adds presentation for `CommandPaletteChrome`.                                                                                                                                                                                                                   |
| `ContextMenuModel`, `CONTEXT_MENU_MODEL`, `CONTEXT_MENU_CONTROL` (`/adapter`)                                 | Current target point `at` or null, menu items and close action; paired state/control keys connect it to `ContextMenuChrome`.                                                                                                                                                                                                                                                    |
| `ContextMenuPresentation`, `ContextMenuPresentationProps` (`/adapter`)                                        | A complete menu presentation `ContextMenuChrome` accepts instead of slots; it receives the point, anchor ref, label, container, `onClose`, `isCurrent` and guarded `{ item, onSelect }` entries.                                                                                                                                                                                |
| `SidePanelControlModel`, `SIDE_PANEL_MODEL`, `SIDE_PANEL_CONTROL` (`/adapter`)                                | Resolved open panel key, panels, logical side and host change callback; paired keys supply `SidePanelChrome` with presentation and current model.                                                                                                                                                                                                                               |
| `SidePanelLayoutChrome` (`/adapter`)                                                                          | Component taking `open`, `panel(): VNodeChild`, optional `side` and `mobile`; wraps the default table slot with a side panel or stacks it below mobile content.                                                                                                                                                                                                                 |
| `EXPORT_MODEL`, `EXPORT_CONTROL` (`/adapter`)                                                                 | Table-local `ExportHandlerState` and its presentation/control channel: current action, caption, disabled/busy state, announcement and progress.                                                                                                                                                                                                                                 |
| `ExportChrome`, `ExportChromeProps`, `ExportSlots` (`/adapter`)                                               | `ExportChrome(props): VNodeChild` consumes presentation, export model and required Button/Surface fills. See the [complete progress example](./vue/actions.md#render-export-progress-with-the-kits-controls).                                                                                                                                                                   |
| `PRINT_MODEL`, `PRINT_CONTROL` (`/adapter`)                                                                   | State key holds the guarded callback when the print button is enabled; the control receives presentation and `onPrint`.                                                                                                                                                                                                                                                         |
| `PrintChrome`, `PrintChromeProps` (`/adapter`)                                                                | `PrintChrome(props): VNodeChild` takes presentation, host print callback and `ActionButtonSlots`; it does not choose a document layout.                                                                                                                                                                                                                                         |
| `UNDO_REDO_CONTROL`, `UndoRedoControlProps`, `HistoryButtonsChrome`, `HistoryButtonsChromeProps` (`/adapter`) | The control receives `UndoRedoControlProps` (core `UndoRedoToolbarProps` plus labels and the class map); the Chrome adds Button slots and renders available undo/redo callbacks with current labels and enabled state.                                                                                                                                                          |
| `TOOLBAR_EXTRAS`, `ToolbarEntryProps`, `toolbarEntry`, `FeatureSlotDrawer` (`/adapter`)                       | Each feature with a toolbar control adds one entry with `toolbarEntry(render)`. The render receives `ToolbarEntryProps`: `presentation`, the table `density` and `onDensityChange`, `read(key)` for published feature state and `draw(slot, props)`, which draws that feature's own fill of a kit control slot. The toolbar draws the entries by feature rank, then feature id. |
| `FILTERS_PANEL` (`/adapter`)                                                                                  | The kit's filters trigger and panel; the filters feature requires it, and the toolbar draws it ahead of the entries.                                                                                                                                                                                                                                                            |

Native `/export` exposes `exportCsv`; `/export-pdf` and `/export-xlsx` expose
`exportPdf` and `exportXlsx` with fixed document writers.
`ExportPdfOptions<TRow>` and `ExportXlsxOptions<TRow>` each use
`Omit<ExportCsvOptions<TRow>, "writer">`, preserving typed export hooks, scope,
columns and filename. Their entries also retain `pdfWriter` and `xlsxWriter`
for custom `exportCsv({ writer })` compositions. Native `/preset` provides
`standardFeatures` and `StandardFeatureOptions<TRow>`; a later format factory
replaces the preset's CSV action. The families are `editingFamily` on
`/editing`, `filteringFamily` on `/filtering` and `columnLayoutFamily` on
`/column-layout`, each passed to `features` as one entry; the Vue adapter entry
lists their members through `editingFamilyList`, `filteringFamilyList` and
`columnLayoutFamilyList`, with `flattenFeatures` and `FeatureListEntry`. See [Vue export options and composition](./vue/actions.md)
and [standard native features](./vue/features.md#standard-native-features).

### Vue adapter layout

These optional construction helpers belong to `@adapttable/vue/adapter`.
Root composables remain usable with completely custom UI; see
[the optional layout contract](./vue/api.md#optional-adapter-layout).

| Export                                                        | Purpose                                                                                                                                           |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DataTableSurfaceChrome`, `DataTableSurfaceChromeProps<TRow>` | Shared outer layout over an existing shell model, with explicit application slots and real root/scroll refs.                                      |
| `DataTableSurfaceSlots<TRow>`                                 | Required kit Search, Select, Button, Loading, Desktop and Mobile renderers; no implicit native controls or table body.                            |
| `provideDataTableClassNames`, `useDataTableClassNames`        | Reactive presentation hooks shared between an adapter and its feature controls.                                                                   |
| `GROUP_ROW`, `GroupRowDraw`, `GroupRowSlotProps<TRow>`        | Lazy grouping-row contribution, independent of a specific kit renderer: a row slot key whose fill (`GroupRowDraw`) draws any row type.            |
| `withProps(component, props, options?)`                       | A functional component with its declared props (and options such as `inheritAttrs`) attached by a call, so a bundle that never draws it drops it. |

`@adapttable/vue/adapter` still re-exports `mountGrouping`, `GroupingPanelChrome`
and `RowReorderChrome` for published import paths. Kits and features that need the
isolated graph should prefer the sub-entries so a plain table's first load stays
lean:

| Sub-entry                                | Exports                                                                                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@adapttable/vue/adapter/headless-rows`  | `HeadlessBodySlot`, `HeadlessRowsOptions`, `projectHeadlessRows`, `projectedRowHeight`, `projectedRowPinned`, `projectedRowSpans`                 |
| `@adapttable/vue/adapter/grouping-panel` | `GroupingPanelChrome`, `GroupingPanelChromeProps`, `GroupingPanelProps`, `GroupingPanelSlots`, `groupingPanelControlKey`, `groupingPanelModelKey` |
| `@adapttable/vue/adapter/row-reorder`    | `RowReorderChrome`, `RowReorderControlProps`, `RowReorderControlSlots`, `VueRowReorderModel`, `rowReorderControlKey`, `rowReorderModelKey`        |
| `@adapttable/vue/adapter/grouping-mount` | `mountGrouping`                                                                                                                                   |

### Vue column menu contracts

The following binding exports belong to `@adapttable/vue/adapter` unless
another owner is shown. See the [Vue column-menu guide](./vue/column-menu.md)
for controlled state, keyboard behavior and the native composition example.

`managedOverlayPanel(render)` lets a kit own the positioning, dismissal and
focus of column and saved-view panels. `OverlayPanelSlot` and
`OverlayPanelProps` preserve ordinary callable panel renderers;
`ManagedOverlayPanelProps` adds the current anchor, open state and lifetime
check. `OverlayCloseReason` names `"escape"`, `"outside"` and `"done"` requests.

| Export                                                         | Signature or role                                                                                                                                                                         |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useColumnMenu`, `ColumnMenuModel`                             | `useColumnMenu<TRow>(MaybeRefOrGetter<ColumnMenuSlotProps<TRow>>)` returns reactive presentation/query/rows/edgeRows and guarded query, bulk visibility/pin, reset and auto-size actions. |
| `ColumnMenuDisplayRow`                                         | Key/name, visibility/pin state and permissions, semantic row/grip attrs, rename options and current submenu actions for one data or utility column.                                       |
| `ColumnMenuChrome`, `ColumnMenuSlots`, `ColumnMenuButtonProps` | Component taking model plus required Trigger/Button/Input/Choice/Panel fills; buttons receive label, semantic attrs and optional icon name.                                               |
| `ColumnHeaderRenameChrome`, `ColumnRenameSlots`                | Header-rename component taking `ColumnHeaderRenameSlotProps` and the required Button/Input subset of menu slots.                                                                          |
| `columnMenuSlotKey<TRow>()`                                    | Typed single control key carrying `ColumnMenuSlotProps<TRow>` for a shell's menu placement; also exported by `/adapter`.                                                                  |
| `ColumnMenu` (`@adapttable/vue-unstyled/column-menu`)          | Native component accepting complete `ColumnMenuSlotProps<TRow>`, creating the model in setup and filling the binding Chrome. Ordinary tables use the native `columnMenu()` factory.       |

### Vue compound presentations

`SidePanelPresentation` receives `SidePanelPresentationProps` to render a
complete kit tab interface while the binding retains controlled panel selection.
`managedCommandPaletteSurface(render)` marks a complete dialog surface that
owns focus, Tab trapping and dismissal. `CommandPaletteSurfaceSlot` and
`CommandPaletteSurfaceSlotProps` preserve ordinary callable surfaces;
`ManagedCommandPaletteSurfaceProps` additionally requires the current open
state, guarded lifetime and original-opener access. Matching, active command
selection and execution remain in the binding. See the
[Vue compound presentation contract](./vue/api.md#compound-side-panels-and-command-surfaces).

### Vue shared kit parts

`@adapttable/vue/adapter` publishes the parts the Vue kits share. They hold
behaviour and structure; a kit draws every control. See
[shared parts for a kit of your own](./vue/api.md#shared-parts-for-a-kit-of-your-own).

| Shared part                                                                                           | Role                                                                                                               |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `useManagedPanel`, `ManagedPanelOptions`, `ManagedPanel`                                              | A popover panel's element, direction, dismissal and focus.                                                         |
| `useCellEditorHost`, `CellEditorHost`, `FieldRef`                                                     | The element around a cell editor: validation state, the keys that reach the edit and the commit when focus leaves. |
| `ContextMenuOptions`, `EditingOptions`, `GroupCollapseOptions`, `UseSavedViewsOptions`                | The options of the features a kit draws, for its own factories.                                                    |
| `GroupingExtras`, `StaticGroupingExtras`, `groupingPanel` (type)                                      | The options of `grouping()` and the signature of `groupingPanel()`, for the same factories.                        |
| `useInheritedDirection`                                                                               | A popup's direction, given or read from its trigger.                                                               |
| `useFullscreenContainer`                                                                              | The table's element while it is in fullscreen, where a popup mounts to be seen.                                    |
| `fieldOnDemand`, `FieldOnDemandOptions`                                                               | A field that is the kit's plain input until its library control has loaded, with the first one drawn.              |
| `hintsOnDemand`, `ControlHint`, `ControlHintTipProps`                                                 | A control's hint: the browser's own until the kit's tooltip has loaded, with the first hinted control in use.      |
| `statesOnDemand`, `KitSurfaceStates`, `StateButton`                                                   | The load failure, refresh and empty states, plain until the kit's own have loaded with the first one shown.        |
| `onDemand`, `OnDemand`                                                                                | The step under these three: loads a module of a kit's own once, when something asks for it.                        |
| `usePopupLayer`, `PopupLayer`                                                                         | Where a list or a calendar mounts when it leaves its field.                                                        |
| `usePopupDirection`                                                                                   | The direction of its field, for a popup away from it.                                                              |
| `skeletonLoading`, `SkeletonLoadingProps`                                                             | The loading table or cards, with the kit's skeleton class.                                                         |
| `pivotSlots`, `PivotSelect`                                                                           | The pivot panel's slots around a kit's button and select, and what that select receives.                           |
| `groupingRemoveZone`, `groupingAggregationItem`                                                       | The grouping panel's drop area and aggregation caption.                                                            |
| `groupingPanelSlots`, `GroupingPanelKit`                                                              | The grouping panel's markup around a kit's card, tag, button, select and checkbox.                                 |
| `filterPanelTrigger`, `filterPanelButtonClass`                                                        | The Filters button, and the class of a button inside the panel.                                                    |
| `HEADER_ROW_PROP_DEFAULTS`                                                                            | What a kit's header filter row is given for the props a table leaves out.                                          |
| `exportMessages`                                                                                      | An export's message and error.                                                                                     |
| `shortcutsKeydown`                                                                                    | The keys of the assistant's shortcuts menu.                                                                        |
| `TABLE_ASSISTANT_ENTRY_PROPS`, `AGENT_APPROVAL_ENTRY_PROPS`                                           | The runtime props of the two assistant components.                                                                 |
| `EditingFactory`, `RowEditingFactory`, `BatchEditingFactory`, `RowReorderFactory`                     | Signatures of the editing and reorder factories a kit's feature entry exports.                                     |
| `EditingFamilyFactory`, `FilteringFamilyFactory`, `StandardFeaturesFactory`, `StandardFeatureOptions` | Signatures of the factories that return several features, and the options of the standard ones.                    |
| `RowTypedFactory`, `RowTypedListFactory`                                                              | A factory typed by its row, returning one feature or a list.                                                       |
| `kitFilteringFamily`, `kitStandardFeatures`, `createKitStandardFeatures`                              | A family's members, or the standard table's, in the order a table takes them.                                      |
| `createKitEditing`, `createKitRowEditing`, `createKitBatchEditing`, `createKitEditingFamily`          | Build a kit's editing factories from the renders of its cell, buttons and bar.                                     |
| `createKitContextMenu`, `ContextMenuFactory`, `KitContextMenuSlots`                                   | Build a kit's `contextMenu()` from its surface, entry and separator.                                               |
| `useTableSurface`, `TableSurfaceRefs`, `useHostSlots`                                                 | A table component's root and scroll elements for its shell, and the host's card and footer slots as refs.          |
| `renderRequiredSlot`                                                                                  | Draws a control that only a feature brings, or throws the message that names the feature.                          |
| `useControlledCheckbox`, `ControlledCheckbox`, `KitCheckboxProps`                                     | A library checkbox kept on the value the table holds, and what the binding gives a checkbox control.               |
| `useDensityRadios`, `DensityRadios`                                                                   | The density radios kept on the density the table holds.                                                            |
| `useControlRoot`                                                                                      | The ref for a library component, passed on to the control's own `ref`.                                             |
| `KitInputProps`                                                                                       | The props of a kit's text field.                                                                                   |
| `menuListKey`, `focusFirstMenuItem`, `focusMenuOnOpen`, `menuHost`                                    | Keys and first focus of a menu whose library brings neither, and the element behind its ref.                       |
| `returnMenuFocus`, `focusWasTaken`                                                                    | Gives a closed menu's focus back to its trigger, unless what was chosen in it holds the focus.                     |
| `useMenuTrigger`, `MenuTrigger`                                                                       | The button that opens a menu, and the return of focus to it.                                                       |
| `useContextMenuSession`, `ContextMenuSession`, `ContextMenuTicket`                                    | A context menu's open session; a late close from an earlier position does nothing.                                 |
| `useContextMenuFrame`, `ContextMenuParts`                                                             | Draws the context menu of a library that opens it around a trigger.                                                |
| `rowReorderControls`, `RowReorderKit`                                                                 | The grip, the up and down buttons and the move menu, from a kit's button and menu.                                 |
| `createAdapterSelectionFeature`, `AdapterSelectionFactory`, `selectionCheckboxDraw`                   | A kit's `selection()`, its type, and the fill its `bulkActions()` adds, that draw row checkboxes.                  |
| `SelectionCheckboxDrawProps`, `featureRowControls`                                                    | What that checkbox is drawn from, and the row controls a table takes from its features.                            |
| `rowActionsControlKey`, `rowActionsDraw`, `RowActionsControlProps`                                    | The slot of a row's actions, the feature fill that draws it with a kit's component, and what that component takes. |
| `rowActionAttrs`, `rowActionMenuContent`                                                              | The attributes of a row action's button or menu entry, and what the entry shows.                                   |
| `useRowMoveSession`, `RowMoveTicket`                                                                  | One draw of a row's move menu and its confirmation.                                                                |
| `useRowMoveFrame`, `RowMoveFrame`, `RowMoveFrameDraw`, `RowMoveParts`                                 | The move menu and its confirmation for a library that leaves their open state to the caller.                       |
| `CELL_EDITOR_PROPS`, `cellEditorFields`                                                               | A cell editor's runtime props, and the props of its checkbox, selects and value field.                             |
| `useChoiceEditor`, `ChoiceEditor`                                                                     | Keeps a cell in edit mode while its select's popup or its list has focus.                                          |
| `editableCellControls`, `EditableCellKit`                                                             | An editable cell's controls around a kit's button and editor.                                                      |
| `fillHandleDraw`                                                                                      | The feature fill that draws the fill handle with a kit's element.                                                  |
| `useFilterSurface`, `FilterSurface`, `FilterSurfacePanel`, `useAnchorKeydown`                         | A filter popover or drawer: when it is drawn, how it closes, its keys and its focus.                               |
| `useHeaderFilterPopup`, `HeaderFilterPopup`, `HeaderFilterPopupOptions`, `headerFilterTrigger`        | A header filter's popup session, and the funnel that opens it.                                                     |
| `filterTreeControls`, `FilterTreeKit`, `filterTreeDisclosure`, `CollapsibleParts`                     | The condition builder's controls from a kit's own, and its Advanced section from a library's collapsible.          |
| `fieldPartWidget`                                                                                     | A filter widget that draws one part of a kit's filter field.                                                       |
| `filterFieldset`                                                                                      | The group around a filter field of several controls, named by its label.                                           |
| `createKitGroupingPanel`                                                                              | Builds a kit's `groupingPanel()` from its `grouping()` and its panel.                                              |
| `commandDialogFrame`, `DialogParts`, `commandDialogOpener`, `CommandDialogOpener`                     | The command palette in a library's dialog, and the return of focus to what opened it.                              |
| `createKitCommandPalette`, `KitCommandPaletteParts`                                                   | Builds a kit's command palette component from its dialog, field, entry and button.                                 |
| `sidePanelParts`, `SidePanelParts`, `sidePanelContent`                                                | The side panel's frame, header and close button around a kit's tabs, and a view's content.                         |
| `assistantKitControls`, `AssistantKit`, `approvalKitControls`                                         | The assistant's and the approval review's controls, from a kit's own.                                              |
| `useAssistantSheet`, `AssistantSheet`, `useShortcutsMenu`, `ShortcutsMenu`, `composerInput`           | The assistant's sheet and shortcuts menu sessions, and its text area's input listener.                             |
| `useShortcutsList`, `ShortcutsList`, `ASSISTANT_MENU_PROPS`                                           | The shortcuts menu of a library without menu keys of its own, and the runtime props of a kit's menu.               |
| `savedViewNameKeys`                                                                                   | Enter and Escape of a saved view's name field.                                                                     |
| `savedViewsPanelSlots`, `SavedViewsPanelKit`, `SavedViewsPanelButton`                                 | The saved views panel's markup around a kit's card, button, badge and field.                                       |
| `createKitSavedViewsPanel`, `KitSavedViewsPanelProps`, `SavedViewsPanelClassNames`                    | Builds a kit's `SavedViewsPanel` component from its slots.                                                         |
| `searchGlyph`, `anchoredPanelStyle`                                                                   | The magnifier of a search field, and the width and scrollbar shift of a panel beside its control.                  |
| `ColumnMenuClassNames`                                                                                | The class names of the column menu and of the rename form.                                                         |

### Vue navigation channels

These runtime keys are available from `@adapttable/vue/adapter`. The [navigation guide](./vue/navigation.md#connect-a-custom-shell-to-navigation-state)
explains logical coordinates, mounting, clipboard ownership and kit wiring.

| Export and focused entry                                    | Signature or role                                                                                                                                                 |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GRID_FOCUS_MODEL` (`/adapter`)                             | State key for the current `GridFocusState`, shared by navigation, clipboard and range consumers.                                                                  |
| `FILL_HANDLE_CONTROL` (`/adapter`)                          | Slot for `FillHandleCellSlotProps<GridFocusState>` plus optional `firstRowIndex` and `className`; the kit renders the required Handle through `FillHandleChrome`. |
| `FIND_MODEL` (`/adapter`)                                   | State key for the current `FindInTableState`; read the ref rather than retaining a search snapshot.                                                               |
| `FIND_BUTTON`, `FindButtonControlProps` (`/adapter`)        | Single toolbar slot with label, opening action `onClick` and optional class name for the kit's find button.                                                       |
| `SELECTION_STATS_MODEL` (`/selection-stats`, `/status-bar`) | State key for `SelectionStats \| null`, consumed by the current selected-cell statistics surface.                                                                 |
| `GRID_ANNOUNCER` (`/adapter`)                               | Single structural slot carrying `GridFocusAnnouncerSlotProps<GridFocusState>` for the live announcement. The binding navigation feature already installs it.      |

### Vue specialized views and state

Use [specialized Vue data views](./vue/specialized.md) for native composition,
virtualization fallbacks and host-owned row moves. Runtime helpers and controls
below use Vue rendering contracts even when their names also exist in other
framework bindings.

| Export and owner                                                                                                                   | Signature or role                                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BodyWindowModel<TRow>`, `bodyWindowModelKey<TRow>()` (`/features`; key also `/adapter`)                                           | Model contains rendered `projection`, complete `logicalRows`, `scrollToRow(rowId)` and `scrollToColumn(columnKey)`; key reads the model owned by `virtualize`.    |
| `VueRowReorderModel<TRow>`, `rowReorderModelKey<TRow>()` (`/features`; key also `/adapter`)                                        | Current snapshot, session-bound controller actions, enabled state, semantic `rowAttrs` and `ownsPending(row)`; the key reads the feature's current model.         |
| `rowReorderControlKey<TRow>()`, `RowReorderControlProps<TRow>` (`/features`; key also `/adapter`)                                  | Single control channel with row move context, model, labels, mobile state and optional classes.                                                                   |
| `RowReorderChrome`, `RowReorderControlSlots` (`/features`)                                                                         | `RowReorderChrome(props): VNodeChild` adds required Handle/Button/Menu fills to the row control props.                                                            |
| `GroupingPanelProps<TRow>`, `groupingPanelModelKey<TRow>()`, `groupingPanelControlKey<TRow>()` (`/features`; keys also `/adapter`) | Typed grouping state, columns, labels, mobile layout and direction; paired state/control keys connect the feature-owned model to the kit's grouping panel.        |
| `PivotPanelProps` (`@adapttable/vue-unstyled/pivot`)                                                                               | Native `PivotPanel` input: required fields, config and change callback, optional labels/className; identical to Vue `PivotPanelChromeProps` without slots.        |
| `VuePivotAggProps` (`@adapttable/vue/pivot`)                                                                                       | Pivot Agg slot input extends neutral `PivotAggProps` with localized `optionLabels: Readonly<Record<AggregateName, string>>`.                                      |
| `VueFormulaColumnsResult<TRow>` (`@adapttable/vue/formula`)                                                                        | Result of `buildFormulaColumns<TRow>(specs)`, retaining neutral parser `errors` and dependency `cycles`, and replacing columns with `readonly ColumnDef<TRow>[]`. |

### Vue summary models and renderers

These runtime helpers and contracts belong to `@adapttable/vue/adapter`; the
root also exports the two summary model types. See the
[summary and footer guide](./vue/summary-row.md#building-the-summary-projection)
for data scope and how the shell aligns footer columns with its body.

| Export                                                              | Signature or role                                                                                                                        |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `SummaryCells`                                                      | `Readonly<Partial<Record<string, unknown>>>`: mapper/aggregate values indexed by column key.                                             |
| `TableSummaryCellModel<TRow>`, `TableSummaryModel<TRow>`            | One footer cell's key, attrs, label and `FooterContext`; the summary model holds a readonly array of those cells.                        |
| `useTableSummaryModel<TRow>(table, columns, values, hasFooterSlot)` | Table result plus getters for effective columns, values and footer-slot presence to `ComputedRef<TableSummaryModel<TRow> \| undefined>`. |
| `TableSummaryChromeProps<TRow>`, `TableSummaryClassNames`           | Required model, optional footer fallback renderer and summary/card class hooks shared by desktop and mobile.                             |
| `TableSummaryChrome`                                                | Structural `tfoot`; shared props plus optional leading/trailing utility-pad keys and start/end spacer renderers.                         |
| `MobileSummaryChrome`                                               | Shared summary props to a labeled mobile summary list item, omitting fields with no value or renderer.                                   |
| `TableFooterChrome`                                                 | `{ content(): VNodeChild, className? }` to the independent region below the table and above pagination.                                  |

## Optional Vue assistant contracts

`@adapttable/ai-vue` is the optional Vue 3.5 binding to neutral
AI stores. `tableAgent(options: MaybeRefOrGetter<TableAgentOptions>)` returns a
`StaticTableFeature`; `TableAgentBridge` and `TableAgentColumnPatch` describe
host notifications and column patches. `TABLE_AGENT_STATE` is the typed feature
state key and `SharedApproval` describes the shared approval configuration.

`useTableAssistant(options: MaybeRefOrGetter<TableAssistantOptions>)` returns
`TableAssistantState`: readonly computed conversation refs, a presentation `view`,
controlled or local `open`, `setOpen`, and stable actions for sending, answering,
stopping, resuming, clearing, undoing and revoking permissions.
`useSpeechInput(options: MaybeRefOrGetter<UseSpeechInputOptions>)` returns
`SpeechInputState`, with readonly speech refs, `view` and explicit start/stop
controls. Neutral AI types are forwarded as type-only exports; the binding also
forwards `AgentApprovalPending`, `AgentProgress` and `StaticTableFeature`.

`@adapttable/vue/adapter` exports `TableAssistantChrome` /
`TableAssistantChromeProps`, `AgentApprovalChrome` / `AgentApprovalChromeProps`,
and `ApprovalReviewChrome` / `ApprovalReviewChromeProps`. These structural
components require kit controls. `createKitAssistantEntry` with `KitAssistantEntryOptions` builds a `KitAssistantEntry`;
`assistantExampleIds(items)` returns one key for the current suggestion ids, so a
kit's example menu closes when the suggestions change;
`createAdapterTableAssistantFeature(render)` and
`createAdapterAgentApprovalFeature(render)` register kit surfaces;
`tableAssistantSlotKey()` returns the single assistant slot channel.

The assistant UI contracts are `TableAssistantProps`, `TableAssistantView`,
`TableAssistantSlots`, `TableAssistantAvatars`, `TableAssistantButtonProps`,
`TableAssistantBadgeProps`, `TableAssistantComposerProps`,
`TableAssistantLanguageChipProps`, `TableAssistantMenuProps`,
`TableAssistantPanelProps`, `TableAssistantSheetProps` and
`TableAssistantWindowProps`. Approval slots use `ApprovalReviewSlots`,
`AgentApprovalProps`, `AgentApprovalButtonProps` and `AgentApprovalListProps`.
`SpeechInputHandle` describes the optional speech presentation. These contracts
use Vue render nodes over neutral models and load no AI runtime.

`@adapttable/vue-unstyled/assistant` exports native `TableAssistant` and
`AgentApproval` components, the `TableAssistantProps` / `AgentApprovalProps`
types, and `tableAssistant()` / `agentApproval()` feature factories.
Every Vue kit's `/assistant` entry also exports the approval types those take:
`AgentApprovalPending`, `AgentApprovalProposal`, `AgentApprovalOperation`,
`AgentApprovalDecision`, `ApprovalPresentation` and `ActionApprovalPolicy`, with
`TableLabels`.
Pass `DataTableProps.assistant` only with a registered assistant feature;
`DataTableClassNames.agentApproval` and `.agentApprovalButton` style the native
table approval strip. The shell exposes `renderAgentApproval(classNames?)` and
`renderTableAssistant()` for adapter placement.

See [Vue assistant and approvals](./vue/assistant.md) for a complete application,
controlled-state settlement, SSR, KeepAlive, keyboard and speech behavior.

The assistant binding entry re-exports the canonical `StaticTableFeature` type
from `@adapttable/vue/features`. Its setup and mount callback contracts are
`StaticFeatureHost` and `FeatureMountContext` from that feature entry.

The [assistant adapter type guide](./vue/assistant.md#adapter-feature-types) links the canonical definitions
for the feature/context/host contract and its type-only member exports. The
complete signatures are retained in the assistant API report.
