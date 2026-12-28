# Vue API reference

This reference describes the public packages.
They require Vue `^3.5.0` and are published on npm. See
[getting started](./getting-started.md) for scope, installation and a first
native table. Identically named APIs in the React and Angular references do
not define Vue signatures.

## Updating preview imports

The Vue entry layout follows the React binding's public roles.
Move ordinary binding factories from focused paths such as `/density`,
`/editing` and `/column-menu` to `/features`; move their Chrome, slot props,
model keys and adapter helpers to `/adapter`. Table, column, source,
view-state and shared feature contracts belong to the binding root.

Consumer names align with the matching React concepts: `useSelection`,
`UseSelectionOptions`, `UseTableUrlStateResult`, `useTextFilterWidget`,
`useRangeFilterWidget`, `useBooleanFilterWidget`, `ResolvedFilterOptions`,
`UseGridFocusOptions` and `UseFindInTableOptions`. The inline header row Chrome
is `FilterHeaderChrome`; the popover `HeaderFilterChrome` remains distinct.
Native standalone filter controls are `ChecklistFilter` and `FilterTreeBuilder`.

Use individual native column/row feature entries instead of `/columns` or
`/rows`. Formula, stream and sparkline helpers come directly from their binding
entries. Native `/pivot` supplies `PivotPanel`; pivot data and URL state come
from binding `/pivot`. Optional binding writer factories moved from
`/export-pdf` and `/export-xlsx` to `/pdf` and `/xlsx`; the native writer entries
retain their existing names and control contributions.

Framework-neutral contracts retain their original `@adapttable/core` or
`@adapttable/core/binding` names. The Vue binding forwards the contracts its
consumer and adapter APIs expose; it no longer forwards every neutral export
through every focused entry. Vue renderer contracts keep their Vue member and
generic types. In particular, Vue's `Aggregator` returns `VNodeChild` and is a
different contract from the neutral writer's `Aggregator`.

## Entry points

Shared contracts have a documented owner: import table, column, source and
view-state types and feature composition, host and mount types from
`@adapttable/vue`; structural Chrome and slot types from
`@adapttable/vue/adapter`; and factories plus feature-specific options from
`@adapttable/vue/features`. In particular, `StaticTableFeature`,
`FeatureMountContext<TRow>` and `StaticFeatureHost` belong to the root,
while `DensityControlProps`, `DensityChooserSlots`,
`FullscreenControlProps` and `ViewControlButtonProps` belong to `/adapter`.

Import `densityChooser` and `fullscreen` from `@adapttable/vue/features`.
Their Chrome and control keys are available from `/adapter`. Native kit
factory imports remain `@adapttable/vue-unstyled/density` and
`@adapttable/vue-unstyled/fullscreen`.

| Import                     | Purpose                                                                                                                                                                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@adapttable/vue`          | Source composables, `useDataTable`, column renderers, layout, selection and URL state. Also re-exports framework-neutral types.                                                                                                                                     |
| `@adapttable/vue/adapter`  | `useDataTableShell`, structural Chrome, attribute bridges, feature lifecycle/state/model helpers and neutral binding utilities. Adapter code imports its engine contracts here rather than importing core directly.                                                 |
| `@adapttable/vue/features` | Binding factories for columns, rows, grouping/tree/details and view controls, and custom feature declarations. Shared composition contracts belong to the root; patch/slot construction helpers belong to `/adapter`. Factories that need UI require adapter slots. |
| `@adapttable/vue-unstyled` | Native `DataTable`, `DataTableProps`, `DataTableSlots`, `DataTableClassNames` and its documented column, context, handle and source type re-exports.                                                                                                                |

The native kit supplies controls through its feature entries. Binding models,
Chrome and slots use the canonical owners above. Start with the
[feature import map](./features.md#choose-an-entry-point) for filters, editing,
columns, hierarchy and view controls, then use these contract guides for:

- [Actions and exports](./actions.md): bulk actions, command palette, context
  menu, side panels, history buttons, CSV exports, optional writers and print.
- [Column menu](./column-menu.md): controlled layout and rename models, menu
  controls and their required slots.
- [Navigation, find and status](./navigation.md): grid focus, clipboard/fill,
  column selection, find state, statistics and adapter channels.
- [Specialized views](./specialized.md): virtual windows, row reordering,
  grouping controls, pivot, formulas, streams and sparklines.
- [Summaries and footers](./summary-row.md): reactive summary values, desktop
  and mobile projections, footer renderers and structural helpers.

The [root API index](/react/api/#vue-actions-and-adapter-channels) also maps these
Vue exports to their owning entries. Separate formula, pivot, sparkline and
stream helpers are not loaded by a kit's root entry.

The native `/preset` entry exports `standardFeatures` and
`StandardFeatureOptions<TRow>`. Native `/export` is the CSV entry. Binding
`/pdf` and `/xlsx`, and native `/export-pdf` and
`/export-xlsx`, expose `exportPdf` / `exportXlsx`,
`ExportPdfOptions<TRow>` / `ExportXlsxOptions<TRow>` and writer utilities.
Composing more than one export factory yields one button, the last one's
format; see [actions](./actions.md).
See [export scope and lifecycle](./actions.md) and
[standard native composition](./features.md#standard-native-features).

Type-only re-exports do not imply matching runtime exports. In particular,
structural/model helpers and feature functions belong to their entries above;
importing the binding root never installs controls, optional features or AI.

## Styled adapter entry points

`@adapttable/ant-design-vue`, `@adapttable/element-plus`, `@adapttable/vuetify`, `@adapttable/naive-ui`,
`@adapttable/reka-ui`, `@adapttable/vue-headless-ui`, `@adapttable/vue-ark-ui`,
`@adapttable/bootstrap-vue-next`, `@adapttable/vuestic-ui`, `@adapttable/shadcn-vue`, `@adapttable/nuxt-ui` and
`@adapttable/quasar` export their own `DataTable` and the same feature
factories through focused entries. All are current packages on npm.
Their controls consume the shared Vue model and Chrome contracts; they do not
import another framework binding or replace the table engine.

The binding's root, `/features` and `/adapter` remain the canonical owners for
shared contracts. A kit's factory adds that kit's required control slots; a
binding factory alone does not do so. Use `/column-selection` for
`columnSelectionCheckbox` and `/nested-table` for `nestedTable` on every kit.
Older aliases remain available where they were already exported.

Every Vue kit exports `/preset`, `/assistant`, a controlled `/pivot` panel,
`/export-pdf` and `/export-xlsx`. Pass `pdfWriter` or `xlsxWriter` from binding
`/pdf` or `/xlsx` to `/export` when you need writer options.

Shared pivot data, formulas, streams and sparkline helpers remain available from
`@adapttable/vue/pivot`, `/formula`, `/stream` and `/sparkline` regardless of the
chosen kit. A callable feature inventory does not imply every kit exports the
same convenience components. See the [full entry map](./features.md#styled-adapter-feature-entries)
and [host setup](./getting-started.md#choose-a-ui-kit) before selecting optional
surfaces or an SSR pipeline.

## Optional adapter layout

`DataTableSurfaceChrome` from `@adapttable/vue/adapter` renders a shared outer
layout over an existing `useDataTableShell` result. It does not create another
source or own table state. `DataTableSurfaceChromeProps<TRow>` connects that
model, presentation options, application content slots, and the actual root and
scroll element refs.

Every `DataTableSurfaceSlots<TRow>` renderer is required: `Search`, `Select`,
`Button`, `Loading`, `Desktop`, and `Mobile`. The kit owns its controls, styling,
and table/card rendering. `Desktop` and `Mobile` receive the prepared binding
models and class names; they can use the structural Chrome or their own
renderer. No native control or table renderer is selected implicitly. `Loading`
receives `underHeader` while the table's own header stands above it, for the
filters in it: draw placeholder rows without a header row then.

`Search` receives both native attributes and explicit `value` / `onChange`
properties. Native inputs can use the attributes. A kit with model-value events
uses the explicit request callback and consumes the native input handler, so
one edit sends one request. The binding retains its existing debounced search
draft behavior. `Select` uses the same value/request boundary.

The shared layout is optional. Build a custom UI with root composables such as
`useFrontendData` and `useDataTable`, or render an existing `useDataTableShell`
result directly. Neither path requires the shared layout's renderers. Named
headless imports do not retain `DataTableSurfaceChrome` unless it is selected.
The framework-neutral core remains independent of rendered UI.

`DataTableProps<TRow>`, `DataTableSlots<TRow>`, and `DataTableClassNames` are
canonical adapter contracts. `provideDataTableClassNames` and
`useDataTableClassNames` share reactive presentation hooks with feature controls.
`GROUP_ROW` and `GroupRowSlotProps<TRow>` let a grouping
feature supply its row renderer lazily; importing the table surface does not
install a grouping renderer or another optional feature.

## Reactive input and lifecycle rules

`MaybeRefOrGetterOptional<T>` means `T`, a readonly `Ref<T | undefined>`, or a
getter returning `T | undefined`. Required reactive fields use Vue's
`MaybeRefOrGetter<T>`. Function-valued domain callbacks remain ordinary
callbacks, including zero-argument `refetch` functions. A whole-options getter
is the supported way to replace callback identities.

Resource-owning composables require component setup or an active effect scope.
`useScopeActivity(): Readonly<ShallowRef<boolean>>` becomes active after
component mount, pauses on `KeepAlive` deactivation and becomes false on disposal.
An explicit non-component effect scope starts active immediately and must be
stopped by its owner. Browser subscriptions and effects remain inactive during server rendering.

`ExternalStore<T>` contains `getSnapshot(): T` and
`subscribe(listener: () => void): () => void`.
`useExternalStore(input: MaybeRefOrGetter<ExternalStore<T>>, options?: ExternalStoreOptions)` returns a readonly
shallow snapshot ref. It rereads after subscribing, follows store replacement,
releases inactive subscriptions and ignores notifications from replaced or
disposed subscriptions. Snapshots and their row/engine objects are not deep-proxied.
`ExternalStoreOptions.active` optionally adds an activity ref/getter to the
owning scope's lifecycle. These helpers come from `@adapttable/vue/adapter`.

A kit reads its UI library's direction, locale and density into a
`KitEnvironment` and merges it under the table's props with
`withKitEnvironment`; `useLocaleLabels` fills that environment's labels for
the library locale, loading one language on demand, and `useKitLocaleLabels`
does the same for a table's `features`: the language without the assistant's
strings, plus the strings of each composed feature that brings its own. A kit
that follows its library's language wraps its assistant and approval features
in `withAssistantLocaleLabels`, which gives them that loader. `mountForcedColorsStyles`
adds the table's high-contrast rules, and those of its composed features, from
setup.

## Data sources

Each source returns `Readonly<ShallowRef<TableSource<TRow>>>`; the respective
aliases are `FrontendDataState<TRow>`, `ServerDataState<TRow>` and
`QuerySourceState<TRow>`. Read the latest `.value` instead of caching one source
snapshot. `TableSource` carries rows, total, loading/error state, query state
and stable mutation actions. The host owns row persistence.

All three options contracts extend `UseTableUrlStateOptions` and
`SourceViewportOptions`. The latter accepts reactive optional `paginationMode`,
`forceMobile` and `mobileBreakpoint`: the defaults are `"auto"`, viewport-based
layout and 768px. Auto pagination is paged on desktop and infinite on mobile.

### Client rows

```ts
useFrontendData<TRow>(
  options: MaybeRefOrGetter<UseFrontendDataOptions<TRow>>,
): FrontendDataState<TRow>;
```

`UseFrontendDataOptions` requires reactive `data`. Optional reactive `columns`
provide column metadata. Ordinary callbacks are `getRowId`, `getSearchText`,
`getSortValue(row, columnKey)`, `filterFn(row, extra)`,
`filterTreeFn(row, tree)` and `refetch`. Reactive `filterKey` invalidates custom
filter derivations when their external inputs change. `locale`, `error`,
`isFetching` and `isLoading` can also be reactive. The neutral engine derives
searching, filtering, sorting and paging without modifying the input array.

### Host-controlled server rows

```ts
useServerData<TRow>(
  options: MaybeRefOrGetter<UseServerDataOptions<TRow>>,
): ServerDataState<TRow>;

type TableQueryHandler = (
  query: TableQuery,
  info: TableQueryInfo,
) => void | Promise<void>;
```

`UseServerDataOptions` requires reactive `rows` and `total`. It accepts reactive
`loading`, `error`, `nextCursor`, `supports`, `aggregates`, `columns`,
`responseKey`, `expandedIds`, `facetKeys` and `facets`, plus an ordinary
`onQueryChange: TableQueryHandler` callback. `TableQueryInfo` contains the
request's `signal: AbortSignal` and canonical query `key: string`.

Requests commit only while the owning scope is active. Query changes and scope
suspension abort obsolete work. The host must check `info.signal.aborted`
before publishing rows, totals, errors or loading state. `responseKey` attributes
aggregate metadata to the query answered; it is not a request-generation token
and does not prevent an obsolete same-query response from overwriting host state.
`serializeTableQuery(query, { urlKey })` writes the query as a query string, which
`parseTableQuery` of `@adapttable/server` reads back.

The examples on this page import from `@adapttable/vue`. A kit installs the
binding with it, and an application that imports the binding by name lists it
as well: `pnpm add @adapttable/vue`.

```ts
import { shallowRef } from "vue";
import { useServerData } from "@adapttable/vue";
import type { TableQuery } from "@adapttable/vue";

interface Person {
  id: string;
  name: string;
}
// An application-supplied request function with cancellation support.
declare function fetchPeople(
  query: TableQuery,
  signal: AbortSignal
): Promise<{ rows: Person[]; total: number }>;

const rows = shallowRef<readonly Person[]>([]);
const total = shallowRef(0);
const loading = shallowRef(false);
const error = shallowRef<Error | null>(null);
const responseKey = shallowRef<string>();
const source = useServerData<Person>({
  rows,
  total,
  loading,
  error,
  responseKey,
  urlSync: false,
  async onQueryChange(query, info) {
    loading.value = true;
    error.value = null;
    try {
      const result = await fetchPeople(query, info.signal);
      if (info.signal.aborted) return;
      rows.value = result.rows;
      total.value = result.total;
      responseKey.value = info.key;
    } catch (cause) {
      if (!info.signal.aborted)
        error.value = cause instanceof Error ? cause : new Error(String(cause));
    } finally {
      if (!info.signal.aborted) loading.value = false;
    }
  },
});
```

### Query-library integration

```ts
useQuerySource<TRow, TParams extends TableQueryParams, TPage>(
  options: MaybeRefOrGetter<UseQuerySourceOptions<TRow, TParams, TPage>>,
): QuerySourceState<TRow>;
```

`TParams` defaults to `TableQueryParams`; `TPage` defaults to
`PaginatedResponse<TRow>`. The required `query(params)` factory is invoked once
in setup with a live `Readonly<ShallowRef<Partial<TParams>>>`. It must return an
`InfiniteQueryState<TPage>`: reactive `data`, `isLoading`, `isFetching`,
`isFetchingNextPage`, `hasNextPage`, `error`, optional `dataUpdatedAt`, and
ordinary `fetchNextPage()`/`refetch()` methods. Keep the parameter ref reactive
inside the host query composable. Replacing options does not call a new factory.

`UseQuerySourceOptions` also accepts `selectPage`, reactive `selectorKey` and
`baseParams`, `sanitizeParams`, reactive `supports`, `aggregates`, `columns`,
`expandedIds`, `facetKeys`, and a `nextCursor(page)` callback. Use `selectPage`
for a custom response shape and change `selectorKey` when its external
interpretation changes. No query library is imported by AdaptTable; that
library owns its requests, cancellation, SSR and deactivation policy.

For TanStack Vue Query v5, install `VueQueryPlugin` with a request-local
`QueryClient` in the host app, then return the actual `useInfiniteQuery`
result from `query(params)`. Use a computed key such as
`computed(() => ["people", params.value])`; copying `params.value` once
outside that computation loses paging, sorting and filter updates. Supply
`initialPageParam` and `getNextPageParam`, and pass the query function's
`signal` to your fetch. Paged requests read `params.value.page`; infinite
requests use `pageParam`. AdaptTable shows the final page in paged mode and
appends loaded pages in infinite mode. The integration tests mount a native
table with TanStack Vue Query 5.104.2 and Vue 3.5.43, covering paging, sorting,
search, column filters, loading, rejection/refetch, late responses and unmount
cancellation. TanStack's Vue peer range includes Vue 3.3+; AdaptTable requires
Vue 3.5+. TanStack remains a host dependency, not a runtime dependency of
`@adapttable/vue`. See the [TanStack infinite-query guide](https://tanstack.com/query/latest/docs/framework/vue/guides/infinite-queries).

## URL state

`useTableUrlState(options?: MaybeRefOrGetter<UseTableUrlStateOptions>)` returns
`UseTableUrlStateResult`: a readonly shallow `state` ref plus `TableUrlActions`.

`UseTableUrlStateOptions` contains reactive optional `urlAdapter`, `urlSync`,
`urlKey`, `numberExtraKeys`, `arrayExtraKeys`, and reactive `defaults`.
`urlSync` defaults to true when the environment can supply a URL adapter; false
uses local state. A namespace is claimed only while active, and switching
adapter/namespace retains that namespace's state. For SSR, seed a request-local
memory adapter from the request and supply matching state during hydration.

`TableUrlActions` exposes `setPage`, `setLimit`, `setSortLevels`, `toggleSortLevel`,
`setSearch`, `setExtra`, `setExtras`, `setFilterTree`, `clearExtras`, `clearAll`,
`setGroupBy`, `initializeGroupBy` and `setGroupAggregateOverrides`, preserving
the neutral store signatures. It omits subscription/configuration methods.
Actions remain stable when the options or namespace changes; after scope
disposal they no longer mutate state. Install the native filter/grouping features to add their controls.
`useLocalFrontendData(input: MaybeRefOrGetter<UseLocalFrontendDataOptions<TRow>>)`
is `useFrontendData` with its view state in the table's store and no URL code:
`UseLocalFrontendDataOptions` omits `urlAdapter`, `urlSync` and `urlKey`.
`useLocalTableViewState(input?: MaybeRefOrGetter<UseLocalTableViewStateOptions>)`
returns the same `UseTableUrlStateResult` from memory; its options are
`defaults`, `numberExtraKeys`, `arrayExtraKeys` and `store`.

[Additional slices and Saved Views](./saved-views.md#what-a-view-restores) document
density, pins, explicit group collapse and the state that is not captured.

## Columns and rendering

`ColumnDef<TRow, TValue = unknown>` extends neutral `ColumnMetadata` with a
string `header`, a typed `accessor(row): TValue`, and Vue `cell`, `headerCell`,
`headerActions` and `footer` renderers. `ColumnGroup<TRow>` contains nested
`children: readonly ColumnInput<TRow>[]`; `ColumnInput` is a leaf or group.
`resolveColumns(columns, locale?)` supplies metadata/accessor defaults.
`flattenColumns(inputs)` returns `leaves` and a `ReadonlyMap` of group records.

| Type/helper                                 | Contract                                                                                                                   |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `CellContext<TRow, TValue>`                 | `row`, `rowIndex`, `column`, and typed `value`.                                                                            |
| `HeaderContext<TRow, TValue>`               | `column`, text `label`, `sortDir`, `sortIndex`, and `toggleSort(event?)`, including shift-key multi-sort.                  |
| `FooterContext<TRow, TValue>`               | `column` and optional aggregate `value`, shared by desktop summary cells and mobile summary fields.                        |
| `RenderFunction<TContext>`                  | `(context: TContext) => VNodeChild`. A function is a renderer, never a getter-normalized component.                        |
| `ComponentRenderer<TContext>`               | Explicit `{ component, props(context) }` descriptor.                                                                       |
| `ComponentProps<TComponent>`                | Infers public props from an SFC, `defineComponent` result or functional component.                                         |
| `Renderer<TContext>`                        | Union of `RenderFunction` and `ComponentRenderer`.                                                                         |
| `componentRenderer(component, propsMapper)` | Creates a component descriptor and checks required component props against `ComponentProps`.                               |
| `renderContent(renderer, context)`          | Calls a render function or creates the component VNode using mapped props.                                                 |
| `columnPathText(value): string \| null`     | Formats supported primitive/path values for display; unsupported structured values do not get stringified as cell content. |
| `renderCell(context, slot?)`                | Column `cell`, then table slot, then `formatValue(row)`, then primitive text.                                              |
| `renderHeader(context, slot?)`              | Column `headerCell`, then table slot, then the text label.                                                                 |
| `renderFooter(context, slot?)`              | Column `footer`, then supplied slot, then Vue nodes or primitive aggregate text.                                           |

```ts
import { defineComponent, h } from "vue";
import { componentRenderer } from "@adapttable/vue";
import type { CellContext, ColumnDef } from "@adapttable/vue";

interface Person {
  id: string;
  score: number;
}
const Score = defineComponent({
  props: { amount: { type: Number, required: true } },
  setup: (props) => () => h("strong", String(props.amount)),
});
const score: ColumnDef<Person, number> = {
  key: "score",
  accessor: (row) => row.score,
  cell: componentRenderer(Score, (context: CellContext<Person, number>) => ({
    amount: context.value,
  })),
};
```

`computedColumn<TRow extends object, TValue>(spec: VueComputedColumnSpec<TRow, TValue>)`
from the binding root creates a derived `ColumnDef`. The spec supplies key,
header, dependency projection, value calculation, formatting and optional Vue
column options.
It delegates caching/value semantics to the [computed-column contract](../columns.md).

## Headless table, layout and selection

`useDataTable(input: MaybeRefOrGetter<UseDataTableOptions<TRow>>)` returns
`UseDataTableResult<TRow>`, the return type of `useDataTableBase`, which is
exported as a type alone. Required options are reactive `source`, reactive
`columns` and ordinary `rowKey(row)`. Optional values include `tableLabel`,
`labels`, `dir`, `forceMobile`, `mobileBreakpoint`, `locale`, `multiSort`,
`fitColumns`, `columnWidths`, `collapsibleColumnGroups`, `activeFilterCount`,
`selection`, `searchDebounceMs`, `onClearFilters` and the layout options below.

The result's destructurable refs include `source`, `rows`, `columns`,
`allColumns`, `arrangedColumns`, `columnGroups`, `columnWidths`, `layout`, `labels`, `dir`, `isMobile`, `headerPlan`,
`pagination`, `pagerSlots`, `pageSizeOptions`, `sortLevels`,
`sortByOptions`, `search`, `searchValue`, `bodyRegion`, `emptyVariant`,
`showFooter`, `canLoadMore`, `isEmpty`, `isRefreshing`, `errorState`,
`statusAnnouncement`, `canRenameColumns` and `windowStart`.

Stable actions include `toggleSort(key, event?)`, `setSearch(value)` for an
immediate commit, `setSearchValue(value)` for debounced input, `setPage`,
`setLimit`, `clearFilters`, `clearSearchAndFilters`, `loadMore`, `rowKey`,
`cellValue`, `autoSizeColumn(root, key)` and `autoSizeColumns(root)`.
`tableAttrs`, `headerRowAttrs`, `headerCellAttrs`, `sortButtonAttrs`, `rowAttrs`,
`cellAttrs`, `cardAttrs`, `searchInputAttrs`, `loadMoreAttrs` and
`loadMoreButtonAttrs` return complete Vue-ready semantic bindings. Bind them to
the actual table, row, cell, input or button rather than a decorative wrapper.
The load-more observer is mounted only while active and available.
Rendered widths, sticky offsets and table minimum width share one effective
column projection. Responsive hiding does not discard persistent column order,
widths or visibility settings. Explicit `columnWidths` override the stored
widths for that projection.

`useColumnLayout(() => ({ columns, ...options, columnGroups?, collapsibleColumnGroups? }))` returns
`ComputedRef<ColumnLayout<TRow>>`. `ColumnLayoutOptions` accepts controlled
`columnLayout`, initial `defaultColumnLayout`, `onColumnLayoutChange(next)`
and `onColumnRename(key, name)`. `ColumnLayout` includes `state`, resolved
`visibleColumns`, `isHidden`, `pinOffset`, `setHidden`, `toggleVisible`,
`setPinned`, `setWidth`, `setName`, `resetName`, `move`, `setOrder`, `reset` and
`toggleColumnGroup`. A controlled mutation requests a host update; it cannot
silently replace the supplied layout.

For persistence, the root exports `useColumnLayoutUrlState` with
`UseColumnLayoutUrlStateOptions`/`UseColumnLayoutUrlStateResult`, and
`useColumnLayoutStorageState` with
`UseColumnLayoutStorageStateOptions`/`UseColumnLayoutStorageStateResult`.
Bind their `layout` ref and `onLayoutChange` to the native prop/event explicitly.
The URL result also has `flush`; pass it as `UseSavedViewsOptions.flushViewState`
when using Saved Views. [Layout-persistence examples](./saved-views.md#persist-column-layout-explicitly)
cover the full options, SSR seed, debounce and storage boundaries.

`useSelection(options: MaybeRefOrGetter<UseSelectionOptions<TRow>>)` returns
`RowSelection`. Its options require reactive `rows` and a `rowKey`; optional
inputs are `enabled` (default true), controlled `selectedIds`, `defaultSelectedIds`,
`onSelectionChange(ids)`, `labels` and `acrossPages`. The result exposes refs
`selectedIds` (a readonly set), `selectedCount`, `headerState`, `allMatching`
and `state`, plus `isSelected`, `toggle`, `toggleAll`, `clear`, `replace`,
`toggleGroupLeaves`, `selectAllMatching`, `rowCheckboxAttrs` and
`headerCheckboxAttrs`. `toggleAll` acts on visible row IDs. `selectAllMatching`
marks a broader matching scope when permitted; it does not fetch missing rows
or enumerate every remote ID. Checkbox attributes include indeterminate state
and localized labels. Disabling selection retains its value and blocks requests.
Component actions start on mount, suspend during KeepAlive and stop on disposal.
Published actions and checkbox callbacks retire when their ordered row objects
or IDs change, or their active lifetime ends. Equivalent row-array wrappers
preserve ownership, and accepted requests use the current host callback. IDs
outside the visible row scope remain selected until the host or a live action
changes them.

### Headless data, window and helpers

`useTableData(input: MaybeRefOrGetter<UseTableDataOptions<TRow>>)` returns
`UseTableDataResult<TRow>`: a computed `source` and the declarative-filter
`runtime`. Pass `source` for a tier that serves its own rows (`useServerData`,
`useQuerySource`, any `TableSource`), or `data` for rows the frontend tier
pages, sorts, searches and filters. Required: reactive `columns`. Optional:
`filters` and `filterTypes` for declarative filters, which the frontend tier
applies to `data`, `engine` to replace the built-in filter engine, `filterFn`,
`onViewChange`, `getRowId`, `getSearchText`, `getSortValue`, `locale`,
`loading`, `error`, the URL options and the viewport options. While a source
serves the table, the frontend tier is handed no rows and no URL.

`useTableVirtualization(options: UseTableVirtualizationOptions<TRow>)` returns
a computed `TableVirtualization<TRow>` over the virtualizers the table body
uses: the visible `rows` with `paddingTop` and `paddingBottom`,
`measureElement`, and `measureRowPair` when `expandable` is set. Options:
reactive `rows`, `rowKey`, `enabled` (default `false`), `estimateSize`,
`overscan`, `scrollMargin`, `getScrollElement` for a scroll box (omit to follow
the page) and `onEndReached`.

`useHighlight(enabled)` returns a `Highlight`: `flashRow`, `flashCell`,
`clear`, `isRowHighlighted`, `isCellHighlighted` and an `animated` ref that is
false under reduced motion. `useEditConflict<TRow>()` returns a computed
`EditConflictState<TRow>`, inert until `reconcile` sees a live row that
disagrees with the open editor. `useBulkActionRunner(options)` returns a
`BulkActionRunner` with `pending` and `error` refs and `run(action, ids,
context?)`; `UseBulkActionRunnerOptions` takes `confirm`, `cancelLabel` and
`onComplete`. `useMediaQuery(query, defaultValue?)`, `useIsMobile(px?)` and
`usePrefersReducedMotion()` return read-only refs that follow the viewport
once the owning scope is live, and hold their default on the server.

## Native table

`DataTable<TRow>` from `@adapttable/vue-unstyled` uses `DataTableProps<TRow>`:

| Prop group          | Props and behavior                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Required            | `columns: readonly ColumnInput<TRow>[]`, `rowKey: (row: TRow) => string`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Data                | `data?: readonly TRow[]` or `source?: TableSource<TRow>`; source takes precedence. `getSearchText` customizes local search.                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Server tier         | A `useServerData` source as `source`; `onViewChange` tells a table over `data` what the reader changed, never the mount. See [data tiers](./data-tiers.md#server-rows-through-a-server-source).                                                                                                                                                                                                                                                                                                                                                                   |
| Query               | `defaults` and `paginationMode` configure the table's own frontend source; `urlState({ key, adapter })` from `/url-state` keeps its view in the address. `paginationMode` also reaches a supplied `useServerData` or `useQuerySource` source that has none of its own.                                                                                                                                                                                                                                                                                            |
| Search and sorting  | `pager` defaults to true, and `false` leaves the built-in pager out while the table keeps paging; `search()` from `/search` draws the search field: `searchable` defaults to true; `searchDebounceMs` defaults to the engine's 300ms interval; `searchPlaceholder` overrides the placeholder label. Compose `multiSort()` from `/multi-sort` for shift-key sort levels.                                                                                                                                                                                           |
| Layout              | `forceMobile`, `mobileBreakpoint` and `sortByOptions` configure `cards()` from `/cards`; `columnLayout`, `defaultColumnLayout`, `columnWidths`. A passed layout's hidden columns, order, pins, widths and names apply with a layout feature: `columnLayout()` from `/column-layout`, or the columns menu, resizing, fitting, collapsible groups, context menu or Saved Views. Compose `columnGroups()` or `collapsibleColumnGroups()` from `/column-groups` to draw group headings; cards honor the resulting visibility. Renaming is `columnMenu({ onRename })`. |
| Selection           | Compose `selection()` from `/selection`. `selectedIds` controls it; `defaultSelectedIds` starts the table's own selection.                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Rows                | `onRowClick` activates a row or card; `isCellFlashing` marks changed cells with `data-flash`; `onRowsChange(rows)` hears the rows the table holds whenever they change, first load included; `prefetch(row)` runs when the pointer enters a desktop row, to warm what a click would load; `animate` animates rows and cards as they mount, off by default and skipped under reduced motion.                                                                                                                                                                       |
| Scrolling           | `maxHeight` bounds the scroll body and keeps the toolbar and pager outside it; `stickyHeader` keeps the header in view, at `stickyTop` pixels from the top of the page or at 0 inside `maxHeight`; `scrollToTopOnChange` (default true) scrolls the page back to the table's top when the search, sort, filters or page change while that top is out of view, `scrollTopGap` pixels (default 8) above it.                                                                                                                                                         |
| Labels and styling  | `tableLabel`, `labels`, `dir`, `locale`, `classNames`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Local source status | `isLoading`, `isFetching`, `error`, `refetch`; a supplied source owns its status.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Extensions          | `features?: readonly ComposedFeature<NoInfer<TRow>>[]`. Compose factories from the native feature entries; the row type is inferred from the data/columns contract.                                                                                                                                                                                                                                                                                                                                                                                               |

`summaryRow?: SummaryRowFn<TRow>` builds a column-aligned footer from the current
source row scope. A visible column `footer` or the table `footer` slot also
creates the summary surface without a mapper. See [summaries and footers](./summary-row.md)
for page, grouped, server and mobile behavior.

`density?: TableDensity`, `defaultDensity?: TableDensity`,
`onDensityChange?: (density: TableDensity) => void` and
`confirm?: ConfirmHandler` also belong to `DataTableProps`. Density is
`"comfortable" | "compact"`; `confirm` supplies adapter-owned row-action confirmation.

Column layout and density are `v-model:column-layout` and `v-model:density`.
Row selection is `selection()` from the kit's `/selection` entry: pass
`selectedIds` when the host holds the ids, and accept or ignore the ids from
`onSelectionChange`. Replacing a prop does not itself emit another request.
The host may accept a request by updating its value or reject it by keeping
the current value. `onDensityChange` observes the density request once; it is
separate from the model event. A template ref exposes
`DataTableHandle<TRow>`: `focus()` focuses the scroll surface, `runtime` is the
table runtime, and `getView()` returns the current `TableRuntimeView` or
`undefined` after disposal.

`DataTableSlots<TRow>` provides `cell(CellContext)`, `header(HeaderContext)`,
`headerActions(HeaderContext)`, `footer(FooterContext)`, `card({ row, index, selected, expanded, fields })`, `tableFooter()`, `toolbarStart()`, `toolbar()`, `toolbarEnd()`, `loading()`, `empty({ noResults, clear })` and
`error(TableErrorState)`. An error slot receives the real error, optional retry
and retrying state. `toolbarStart` comes before the search field, `toolbar` after the
search field and the sort select, before the built-in buttons, and `toolbarEnd` after the last of them. Loading,
empty and error slots replace status content. A source without `refetch` has no retry action. Custom
headers own their sorting controls; per-column renderers take precedence.

`DataTableClassNames` keys are applied to the corresponding semantic elements:

- Container/toolbar: `root`, `toolbar`, `searchWrapper`, `searchInput`,
  `sortSelect`, `sortDirectionButton`, `scroll`.
- Table: `table`, `thead`, `tbody`, `tr`, `th`, `td`, `sortButton`,
  `selectionHeader`, `selectionCell`, `selectionCheckbox`, `columnGroup`, `columnGroupToggle`.
- Summary: `summary`, `summaryRow`, `summaryCell`, `summaryCard`; custom content uses `tableFooter`.
- Cards: `cards`, `card`, `cardFields`, `cardRow`, `cardLabel`, `cardValue`.
- Paging: `footer`, `rowsPerPage`, `pager`, `pagePrev`, `pageNext`, `pageNumber`,
  `pageEllipsis`, `loadMore`, `loadMoreButton`.
- Status: `loading`, `empty`, `emptyClear`, `error`, `retry`, `refreshing`.

Optional feature controls use these additional semantic class hooks:

- Filters: `filtersButton`, `filtersClear`, `filtersDone`, `filtersForm`,
  `filtersPanel`, `filtersActions`, `filtersToolbar`, `filtersPopover`,
  `filtersDrawer`, `filterField`, `filterLabel`, `filterControl`, `filterInput`,
  `filterSelect`, `filterCheckbox`, `filterHeaderInput`, `filterHeaderButton`,
  `filterChecklist`,
  `filterChecklistSearch`, `filterChecklistActions`, `filterChecklistList`,
  `filterChecklistCount`, `filterTree`, `filterTreeGroup`, `filterTreeCondition`,
  `filterTreeActions`, `filterTreeRemove`, `filterTreeSummary`.
- Editing: `editableCell`, `editCellActivate`, `editCellEditor`, `editCellError`,
  `editCellSaveError`, `editCellRollback`, `editCellConflictButton`,
  `rowEditActions`, `rowEditButton`, `batchEditBar`, `batchEditButton`,
  `editHistory`, `undoButton`, `redoButton`.
- Hierarchy/actions: `groupRow`, `groupLabel`, `groupToggle`, `groupCount`,
  `groupAggregate`, `groupMore`, `groupCheckbox`, `treeCell`, `treeToggle`,
  `treeSpacer`, `expandToggle`, `detailRow`, `detailCell`, `actionsHeader`,
  `actionsCell`, `cardActions`, `addRow`, `resizeHandle`.
- View controls: `densitySelect`, `fullscreenButton`, `viewsMenu`, `viewsButton`,
  `viewsPanel`, `viewsRow`, `viewsItem`, `viewsDelete`, `viewsDivider`,
  `viewsSaveRow`, `viewsInput`, `viewsSave`, `viewsError`.

The standalone `SavedViewsPanel` accepts the same `DataTableClassNames` contract
through its `classNames` prop. `SavedViewsPanelProps` and `DataTableClassNames` are available from
`@adapttable/vue-unstyled/saved-views`; for example,
`const classes: DataTableClassNames = { viewsPanel: "saved-view-panel" }`
styles the panel without importing the table component.

`filterOperator` styles native operator selects, and `filterCheckboxGroup`
styles the multi-select group wrapper. `filterCheckbox` applies to each option's
label; its input retains its own accessible name. `filterOptionsError` styles
the line a filter shows when its choices did not load; it reads
`labels.errorMessage` and carries the `filter-options-error` part. `undoButton` and `redoButton`
style the history controls.

The table is unthemed. Attribute fallthrough applies ordinary host attributes
and listeners to the root; binding attributes stay on their semantic targets.
The desktop header sort buttons and selection checkboxes are native controls,
and responsive cards use native mobile sort controls. The public
`data-adapttable-part` names can also be used as CSS selectors.

### Native table surfaces

`rowActionsLayout?: "buttons" | "menu"` applies to desktop rows and mobile
cards. Omit it for inline native buttons. The menu uses a native `details` /
`summary` disclosure; Enter or Space opens it, Escape closes it and restores
focus to its trigger, and choosing an enabled action closes it. Both layouts
use the binding's current hidden/disabled/confirmation rules. Pending host
confirmation never grants an obsolete row action permission to run after its
source, row or feature has retired.

`ColumnDef.headerActions?: Renderer<HeaderContext<TRow, TValue>>` renders host
content after the caption and before the resize handle. The table's
`headerActions(context)` slot is its fallback. These additions preserve the
default sort button; replacing `headerCell` or the `header` slot still means
owning that caption's sort controls. Default multi-sort buttons expose their
one-based priority in a `sort-index` span. Header actions use Vue child
semantics: `false`, `null` and empty comment/fragment results render no wrapper;
`0` remains visible, and live renderer/slot changes update the same header.

`filters()` renders a removable list of the active field and tree conditions.
Removing an array chip retains its other current entries; removing a tree
chip asks the current source to remove that condition. Clear all clears field
and tree filters while keeping the search query. These are source requests,
so a controlled host can reject them. Retained controls are inactive after
source replacement, feature disposal or suspension. Custom sources use their
stable `tableEngine` or, without an engine, their stable `setPage` mutator as
the source identity, matching the bounded built-in export lifecycle contract.
If neither signal exists, the authored source object is the fallback. Fresh
wrappers preserving a built-in signal keep current actions usable. Arbitrary
custom sources sharing the same engine or page callback cannot be distinguished
by that signal; this is not a universal source-identity protocol.

For another kit, the existing `ACTIVE_FILTER_CHIPS` feature slot is required
by the binding's `filters()` feature alongside `TOOLBAR_EXTRAS`.
`FilterChipsChrome` from `@adapttable/vue/adapter` accepts
`ActiveFilterChipsSlotProps` plus `slots: FilterChipsSlots` and optional
`classNames: FilterChipsClassNames`. `Remove` and `Clear` are required slots;
each receives `FilterChipButtonProps` with `attrs` and a localized `label`.
The binding renders the real `ul`/`li` list and supplies event attributes; the
kit renders every button. No fallback controls are installed by the binding.

`skeletonRows?: number` sets the number of initial-loading desktop rows or
mobile cards; its default is the current page size. The skeleton appears only
when the existing body policy selects initial loading with no rows. A
background refresh keeps available rows visible. The `loading` slot replaces
the default skeleton. The shapes are hidden from assistive technology, and a
single localized status reports loading. Search and a busy export also expose
native SVG affordances.

A desktop `rowDetail()` feature reserves the first utility column for its
expand controls. `expand-header` is a real `th`; `expand-cell` is a real `td`,
including an empty placeholder on summary rows. Grouped headers, summary
footers, extra rows, data-cell spans, pinned rows and virtual windows account
for that column. A phone card has one detail toggle, on its first line.
The keyboard grid continues to address data columns; utility columns are not
added to its data-cell coordinates.
The shell supplies this geometry. A hand-authored `DesktopTableModel` can opt in
with `expandLabel` and the matching `columnCount`; `expandCellAttrs` carries
row-specific layout such as pin styles. `useDesktopTableModel` also accepts an
optional fourth `expandLabel: () => string | undefined` callback. Existing
hand-authored `row.detail` models without that label keep their inline toggle.

Additional class hooks land on their corresponding functional elements:

- Chips: `chips`, `chip`, `chipRemove`.
- Actions and headers: `actionButton`, `rowActionsMenu`, `rowActionsList` (both land on
  the open list in Naive UI, Quasar and Vuetify), `rowActionsTrigger`,
  `headerCaptionControl`, `sortIndex`, `headerActions`, `expandHeader`,
  `expandCell`.
- Loading: `loadingTable`, `loadingHeaderRow`, `loadingHeaderCell`, `loadingRow`,
  `loadingCell`, `loadingCards`, `loadingCard`, `loadingLine`.
- Affordances and announcements: `searchIcon`, `exportSpinner`,
  `gridAnnouncer`, `rowReorderAnnouncer`, `tableStatusAnnouncer`.
- Filter panel: `filtersAnchor`, `filtersHeader`, `filtersTitle`, `filtersIcon`, `filtersBody`, `filtersFooter`, `filtersClose`, `filtersCount`, `filtersBackdrop`, `filterOptionsLoading`, `filterHeaderTrigger`, `filterHeaderRow`, `filterHeaderCell`, `filterHeaderMenu`.
- Column menu: `columnMenu`, `columnMenuButton`, `columnMenuPanel`, `columnMenuHeader`, `columnMenuTitle`, `columnMenuSearch`, `columnMenuBulk`, `columnMenuBulkButton`, `columnMenuItem`, `columnMenuGrip`, `columnMenuVisibility`, `columnMenuLabel`, `columnMenuPin`, `columnMenuMore`, `columnMenuSubmenu`, `columnMenuAction`, `columnMenuChoice`, `columnMenuChoiceLabel`, `columnMenuChoiceSelect`, `columnMenuSeparator`, `columnMenuAutoSize`, `columnMenuReset`.
- Renaming a column: `columnRenameForm`, `columnRenameLabel`, `columnRenameInput`, `columnRenameError`, `columnRenameSave`, `columnRenameCancel`, `columnRenameAnnouncer`, `headerRenameButton`, `headerRenameForm`, `headerRenameLabel`, `headerRenameInput`, `headerRenameError`, `headerRenameSave`, `headerRenameCancel`, `headerRenameAnnouncer`.
- Bulk actions and selection: `bulkBar`, `bulkCount`, `bulkButton`, `bulkClear`, `bulkError`, `selectAllBanner`, `selectAllText`, `selectAllButton`, `columnSelect`.
- Commands, context menu and side panel: `commandPalette`, `commandPaletteButton`, `commandInput`, `commandItem`, `commandEmpty`, `contextMenu`, `contextMenuItem`, `contextMenuSeparator`, `sidePanel`, `sidePanelHeader`, `sidePanelTabs`, `sidePanelTab`, `sidePanelBody`, `sidePanelClose`.
- Export and print: `exportCsvButton`, `exportProgress`, `exportProgressBar`, `exportProgressMessage`, `exportProgressButton`, `exportProgressDownload`, `printButton`.
- Navigation and status: `fillHandle`, `findBar`, `findInput`, `findButton`, `statusBar`, `statusItem`, `selectionStats`, `densityToggle`, `fullscreenToggle`.
- Groups and details: `groupCell`, `groupCard`, `groupSelect`, `groupFooterRow`, `groupFooterCell`, `groupMoreRow`, `groupMoreCell`, `expandButton`, `cardDetail`.
- Grouping panel: `groupingPanel`, `groupingDropZone`, `groupingItem`, `groupingChip`, `groupingChipHandle`, `groupingChipRemove`, `groupingAdd`, `groupingAggregations`, `groupingAggregationItem`, `groupingAggregationOperation`, `groupingAggregationRemove`, `groupingAggregationAdd`, `groupingAggregationsRestore`, `groupingRemoveZone`.
- Moving rows and virtual windows: `reorderHeader`, `reorderCell`, `rowReorderHandle`, `rowReorderButtons`, `rowReorderUp`, `rowReorderDown`, `virtualSpacer`.
- Assistant approvals: `agentApproval`, `agentApprovalButton`.

## Adapter shell and structural Chrome

The following runtime APIs come from `@adapttable/vue/adapter`.

`useDataTableShell(input: MaybeRefOrGetter<UseDataTableShellOptions<TRow>>)`
returns `UseDataTableShellResult<TRow>`. It composes a supplied source or local
frontend source, controlled selection/layout, feature state/lifecycle, runtime
publication and desktop/card models. `UseDataTableShellOptions` extends the
headless/source options with `data`, optional `source`, `features`, `confirm`,
controlled/default `density`, `onDensityChange`, selection inputs and optional
`runtimeChannels`. `ResolvedTableOptions` includes merged feature patches such
as `bodyModel`, `filterEngine`, filter definitions/types, `rowActionControls`,
`rowActions`, `bulkActions` and `undoRedoButtons`. Explicit defined options
win over feature patches.

The result includes `table`, `source`, `selection`, `desktop`, `mobile`,
`state`, `active`, normalized `features`, `featureHost`, model refs,
`filterRuntime`, `featureOptions`, `density`, `setDensity`,
`renderToolbarExtras`, `renderBatchEditBar`, `slotFills`, `runtime`, `handle`,
`reconcile`, `setSurface`, `rowInventory`, `grouping`, `tree`, `detail`,
`urlAdapter` and `flushViewState`. Pass a `DataTableSurface` with
`scrollElement(): HTMLElement | null` to `setSurface` for the exposed focus
handle. The shell's `confirm` callback must be supplied by the adapter when a
row action requests confirmation; the binding does not draw a dialog.

| Model API                                              | Meaning                                                                                                                                        |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `useDesktopTableModel(table, selection?, fitColumns?)` | Returns `ComputedRef<DesktopTableModel<TRow>>` from a headless table and optional selection/fit getters.                                       |
| `useMobileCardsModel(table, desktop)`                  | Returns `ComputedRef<MobileCardsModel<TRow>>` with card-list semantics from the same rows.                                                     |
| `DesktopTableModel`                                    | Table/header attributes, headers, rows, optional body slots, selection header, group-header plan/toggle props, action label and column count.  |
| `MobileCardsModel`                                     | List attributes, rows and optional body slots.                                                                                                 |
| `TableHeaderModel`                                     | Column/context and attributes, with optional sorting, resize and filter render controls.                                                       |
| `TableRowModel`                                        | Stable key, source row/index, attributes, cells, optional selection attributes, summary flag and action controls.                              |
| `TableCellModel`                                       | Stable key, attributes, typed context and optional display decoration function.                                                                |
| `TableBodySlot`                                        | Neutral row/group/extra/virtual-padding projection specialized to Vue content and row wiring; extra entries may identify covered column slots. |

`DesktopTableChrome({ model, slots, classNames? })` and
`MobileCardsChrome({ model, slots, classNames? })` return structural Vue content.
`TableChromeSlots<TRow>` requires `SortButton` and `SelectionCheckbox`.
`SortButtonProps` contains `attrs`, `HeaderContext` as `context` and rendered
`content`. `sortGlyph(context.sortDir)` is the arrow the kits draw after the
content: up or down for a sorted column, both ways and faint for the others.
`SelectionCheckboxProps` includes a `header` flag and the
`SelectionCheckboxControl` contract: `attrs`, `checked`, `indeterminate` and
`onToggle(): void`. Native controls forward the complete `attrs`, including
labels, event handlers, refs and indeterminate state, to their checkbox.

A kit with its own model-value API instead forwards
`selectionCheckboxInputAttrs(control.attrs)`, binds `control.checked` and
`control.indeterminate` to its state props, and connects exactly one
user-interaction event to `control.onToggle`. The projection removes only
native `checked`, `indeterminate` and `onChange` wiring; ARIA, refs, disabled,
keyboard and form attributes remain intact. Do not also forward the native
change listener to a widget that emits a separate model update: that would
request two toggles for one interaction. `onToggle` requests an interaction,
not a checked-value assignment; repeated interactions remain distinct even
when a widget repeats the same event payload.

`selectionCheckboxControl(attrs: SelectionCheckboxAttrs)` creates this
semantic projection for a custom structural model. `SelectionCheckboxAttrs`
extends `Attrs` with a boolean `checked`, optional boolean `indeterminate`
and `onChange(): void`. The model remains the state owner, so a controlled
host can accept or reject the requested selection without a kit maintaining
a second selection store.

A kit's checkbox comes with its selection features. `createAdapterSelectionFeature(draw)`
returns the kit's `selection()`, and `selectionCheckboxDraw(draw)` is the fill its
`bulkActions()` adds with `extendFeature`. `draw` takes
`SelectionCheckboxDrawProps`: the control's props and `mobile`, which is true on
a card.

A kit's row actions come with its `rowActions()` and `rowPinning()`, which each add
`rowActionsDraw(RowActions)` with `extendFeature`. `RowActions` takes
`RowActionsControlProps`.

The kit's table spreads `featureRowControls(shell, look)` into its controls to
draw what those features bring. `look()` returns the `layout` and `classNames`
the row actions are drawn with, and `dir` for a kit that places its menu itself.

Slots `RowActions`, `ResizeHandle`, `GroupRow`,
`TreeToggle` and `RowDetailToggle` are
optional in the type because their features are optional. When a model needs
one, it becomes required at render time: missing controls throw rather than
silently rendering native HTML. Optional `cell` and `header` content slots do
not replace these interactive control contracts.

A kit draws a phone card with its library's own card through the optional
`Card` slot. It receives `CardRegions`: the card element's attributes and the
title, controls, fields, reorder buttons, actions and detail as rendered
content. The surface takes optional `Chip` (`FilterChipProps`), `Empty`
(`SurfaceEmptyProps`), `Error` (`SurfaceErrorProps`) and `Refreshing`
(`SurfaceRefreshingProps`) slots; `SurfaceActionProps` is the button inside an
empty or error state, and the error's `detail` is the message it was thrown with. Without a slot, Chrome draws the part itself. The list
and its cards take `cardListStyle`, `CARD_GRID_STYLE`, `CARD_GRID_COLUMNS`,
`CARD_MIN_WIDTH_REM`, `CARD_CELL_STYLE`, `FULL_LINE_STYLE`, `LINE_START_STYLE`
and `CARD_LINE_ATTRIBUTE` from the same entry.

`TableChromeClassNames` covers table/selection/card keys plus
`columnGroupToggle`, `resizeHandle`, `filterHeaderInput`, `actionsHeader`,
`actionsCell` and `cardActions`. Chrome supplies structure and semantic parts;
an adapter supplies every visible control and its appearance.
`ColumnGroupToggleChrome` accepts `ColumnGroupToggleChromeProps`, extending
`ColumnGroupToggleProps` with `ColumnGroupToggleSlots`. Its `Button` slot
receives `ColumnGroupToggleButtonProps`: the localized label, expanded state,
class name and click action. No button fallback is provided.

`createAdapterCollapsibleColumnGroupsFeature(toggle)` makes a kit's
`collapsibleColumnGroups()` with the kit's toggle, a `ColumnGroupToggleDraw`.
Without one the toggle is a plain button.

A kit that draws a table of its own hands its header to
`tableHeaderRows(parts)`. `HeaderRowParts` holds the model, the class names, the
cells before and after the columns (`leading`, `trailing`), one column's header
(`column`) and the kit's row and header cell (`draw`). The rows over column groups
come with the column-group features, which draw them with `columnGroupHeaders`, a
`HeaderGroupsDraw`.

### Compound side panels and command surfaces

`SidePanelChrome` accepts either its required `SidePanelSlots` or a complete
`SidePanelPresentation`. The presentation receives `SidePanelPresentationProps`:
the existing panel view, logical side, labels, direction and container, plus
`onSelect`, `onClose`, `onBodyKeyDown` and `isCurrent` callbacks. It owns the tab
structure and tab navigation. The binding retains controlled panel selection and
rejects callbacks from replaced or disposed presentations.

`managedCommandPaletteSurface(render)` marks a complete command surface whose
kit owns dialog focus, Tab trapping, Escape and outside dismissal. Its renderer
receives `ManagedCommandPaletteSurfaceProps`, including `open`, `isCurrent` and
`getOpener`; use the guarded lifetime when restoring the opener after dismissal.
`CommandPaletteSurfaceSlot` remains compatible with ordinary generic surfaces,
and `CommandPaletteSurfaceSlotProps` describes their common input. The binding
continues to own matching, active command selection and execution, including
Arrow/Home/End/Enter handling and disabled-command behavior. Switching the
surface retires the previous focus owner and stale callbacks. Ordinary surfaces
keep the existing generic behavior.

### Compound context menus

`ContextMenuChrome` accepts either the required `ContextMenuSlots` or a complete
`ContextMenuPresentation`. These options are mutually exclusive. A complete
presentation receives `ContextMenuPresentationProps`: the viewport point,
invisible anchor ref, localized label, fullscreen container and class name,
plus `onClose`, `isCurrent` and an ordered list of `{ item, onSelect }` entries.
Use each entry's guarded `onSelect`, rather than calling `item.onSelect`
directly. The binding closes first and dispatches a current enabled action once;
replaced menus, presentation owners and inactive component scopes retire stale
callbacks. Native menu components own their keyboard navigation, positioning
and dismissal presentation without copying table interaction state.

### Flat-menu keyboard navigation

`createMenuNavigation()` from `@adapttable/vue/adapter` creates a
`MenuNavigationController` for an adapter-owned flat menu. Its `key()` method
reads `MenuNavigationKey`, the current `MenuNavigationItem` list and focused
index, then returns a `MenuNavigationAction` or `undefined`. It skips disabled
items, wraps arrow navigation, supports Home/End and incremental typeahead,
and requests closure for Escape or Tab. Apply focus to the real semantic menu
item, keep Enter/Space activation native, and let Tab continue normal focus
traversal. Reset the controller when its owning menu session retires.

### Native editor input types

`editorInputType(editor)` re-exports the core's canonical input-type mapping from
`@adapttable/vue/adapter`. It accepts a `CellEditor` or `null` and returns `"text"`,
`"number"`, `"date"`, `"datetime-local"` or `"time"`. Boolean and structured editors
use their own checkbox, select or custom controls; the text-input fallback is
`"text"`.

### Attribute and element-ref helpers

`managedOverlayPanel(render)` lets `ColumnMenuChrome` and
`SavedViewsMenuChrome` use an adapter's own overlay positioning, dismissal and
focus behavior. `OverlayPanelSlot` remains callable for ordinary inline
panels. Its `OverlayPanelProps` include the panel attributes, content, container
and close request. The managed renderer receives `ManagedOverlayPanelProps`,
which additionally requires the current anchor, open state and `isCurrent()`
lifetime check. `OverlayCloseReason` is `"escape" | "outside" | "done"`.
See the [managed panel contract](./column-menu.md#building-a-vue-kit).

- `Attrs` is a readonly string-keyed attribute record.
  `toVueAttrs(attrs, { changeEvent? })` maps neutral class/for/event names to Vue
  DOM conventions. Neutral text `onChange` becomes `onInput`; checkboxes/radios
  use `onChange`. For a select, pass `{ changeEvent: "change" }` explicitly.
- `toVueStyle(style)` handles nested style arrays and adds `px` to nonzero numeric
  dimensional values; unitless properties and custom properties are preserved.
- `mergeVueAttrs(binding, host)` uses Vue's prop merging, retaining classes,
  styles and listeners with binding listeners first. Do not replace a binding
  event handler by spreading an unrelated attribute object over it.
- `keptAttrs(read)` is a computed that keeps its last object while every entry of
  the next one is equal. A kit builds the class names it hands its rows with it,
  so a host that writes them inline does not redraw the rows on each render.
- `ElementRef<TElement>` is `(element: TElement | null) => void`.
  `elementRef(set, target?)` adapts it to a Vue VNode ref. A component instance
  requires an explicit resolver for its actual semantic DOM target; no `$el`
  guessing is performed.
- `composeElementRefs(...refs)` returns one `ElementRef` and releases the previous
  target with `null` before publishing a replacement to all refs.
- `inOwnPopup(panel, target, popup?)` tells whether a press landed in a list or
  a calendar that a field inside `panel` opened, for a panel that closes on a
  press outside it. The field names its popup with `aria-controls`.
- `isDangerColor(color)` tells whether an action's `color` names a destructive
  one (`"red"`, `"danger"` or `"error"`), for the button that draws it.
- `touchTarget(control)` draws a control smaller than a finger, such as a
  checkbox, in a 44 px label: a press anywhere in it reaches the control.
- `useElementClass(target, className)` is a setup composable that keeps a
  host's class on a native element a UI library draws inside its own wrapper.
  Supply getters for the element and the class; the class leaves the element
  when either goes. It is applied after mount, so server markup does not carry
  it.
- `useElementRef(target, owner)` is a setup composable for a kit component whose
  native target or callback may change. Supply getters for the actual element
  and its `ElementRef` callback; either getter may return `null` or `undefined`.
  The previous callback receives `null` before a replacement receives the current
  element. Removing the callback or ending the setup scope releases the target.
  Unchanged renders do not repeat notifications. The kit still resolves its
  native element through its own public component API.

### Shared parts for a kit of your own

These come from `@adapttable/vue/adapter`. They hold behaviour and structure;
your kit draws every control.

- `useManagedPanel(control, options)` runs a popover panel: its element, its
  direction, Escape and focus. It takes `ManagedPanelOptions` and returns a
  `ManagedPanel`.
- `useCellEditorHost(props, isField?)` runs the element around a cell editor and
  returns a `CellEditorHost`: the field's validation state, the keys that reach
  the edit and the commit when focus leaves. Its `fieldRef` makes a `FieldRef`,
  which takes the native field.
- `useInheritedDirection(trigger, dir)` returns a popup's direction, given or
  read from its trigger.
- The factories below take the options of the features they draw:
  `ContextMenuOptions`, `EditingOptions`, `GroupingExtras`,
  `StaticGroupingExtras`, `GroupCollapseOptions` and `UseSavedViewsOptions`, and
  the type of `groupingPanel`. `/adapter` exports these types too.
- `useFullscreenContainer()` reads the table's element while the table is in
  fullscreen, where a popup has to mount to be seen. `usePopupLayer()` reads the
  same as a `PopupLayer`, for a list or a calendar that leaves its field, and
  `usePopupDirection(field, away)` gives such a popup its field's direction.
- `skeletonLoading(props, skeletonClass, lineClass)` draws the loading table or
  cards for `SkeletonLoadingProps`. With `underHeader` it draws rows alone.
- `pivotSlots(button, select, surfaceClass)` builds the pivot panel's slots
  around your button and select; `PivotSelect` is what the select receives.
- `groupingRemoveZone(names)` and `groupingAggregationItem(names)` are the
  grouping panel's drop area and aggregation caption.
- `filterPanelTrigger(control, names, button)` and
  `filterPanelButtonClass(part, names)` draw the Filters button and name the
  panel's own buttons.
- `exportMessages(props, className)` draws an export's message and error.
- `isComposingKey(event)` tells a key that belongs to an input method, in Safari
  too. A field leaves Enter and Escape to it.
- `shortcutsKeydown(event, navigation, close, itemSelector?)` gives the
  assistant's shortcuts menu its keys.
- `TABLE_ASSISTANT_ENTRY_PROPS` and `AGENT_APPROVAL_ENTRY_PROPS` are the runtime
  props of the two assistant components.

The table component:

- `TABLE_PROP_DEFAULTS` is what a kit's table is given for each prop the app
  leaves out. Vue reads a missing boolean as `false`; one that means "not said"
  is `undefined` in it.
- `useTableSurface()` holds the table's root and scroll elements. It returns
  `TableSurfaceRefs`: a ref function for each element, and `attach(shell)`, which
  hands both to the shell until the component unmounts.
- `useHostSlots(slots)` returns the host's `card` and `footer` slots as refs, so
  what draws them is drawn again when the host passes new ones.
- `renderRequiredSlot(slot, fills, props, missing)` draws a control that only a
  feature brings. It throws `missing` when no feature fills the slot, so let that
  text name the feature to add.

Checkboxes, radios and refs of library components:

- `useControlledCheckbox(input, state, change)` keeps the native input of a
  library checkbox on the value the table holds, also when the table turns a
  change down. It returns a `ControlledCheckbox`: `requestChange` for the
  library's change event and `reconcile` to paint the held value again.
  `KitCheckboxProps` is what the binding gives a checkbox control.
- `useDensityRadios(kit, control)` does the same for the two density radios and
  returns `DensityRadios`. `kit` is the name used in the error for a radio that
  has no native input.
- `useControlRoot(attrs, isRoot?)` returns the ref to put on a library component,
  and passes the element it draws to the `ref` in the control's attributes.

Menus:

- `menuListKey(event, activates?)` gives a menu the arrows, Home, End and Space,
  and returns whether it handled the key. Pass `activates` when Enter should
  press the focused entry too.
- `focusFirstMenuItem(menu)` focuses the first enabled entry, unless the reader
  has moved focus elsewhere. `focusMenuOnOpen(schedule, isCurrent?, whenDrawn?)`
  is a template ref that does so once, when the list appears. `menuHost(instance)`
  is the element behind such a ref.
- `useContextMenuSession(props)` ties a library's context menu to the table's
  open session. Its `ContextMenuSession` starts a `ContextMenuTicket` for each
  draw, so a late close from an earlier position does nothing.
- `useContextMenuFrame(parts, props, content)` returns the render function of a
  context menu whose library opens around a trigger. `ContextMenuParts` names the
  library's root, trigger and portal.

Moving rows:

- `rowReorderControls(kit)` returns the grip, the up and down buttons and the
  move menu, drawn with your `RowReorderKit`: a button, which holds a caption or
  the six-dot icon, and a menu.
- `useRowMoveSession(props)` returns a function that starts a `RowMoveTicket` for
  each draw of a move menu. An answer given to an earlier confirmation moves
  nothing.
- `useRowMoveFrame(parts, props)` opens and closes the move menu and its
  confirmation for a library that leaves both to you. `RowMoveParts` names the
  library's menu and dialog; the returned `RowMoveFrame` has the trigger's ref and
  `draw`, which hands your content a `RowMoveFrameDraw`.

Cell editors:

- `CELL_EDITOR_PROPS` are the runtime props of a cell editor component.
- `cellEditorFields(props, inputRef, selectRef, popup)` returns the props of your
  checkbox, select, multi-select and value field for the cell being edited. Call
  the one you draw.
- `useChoiceEditor(control)` keeps a cell in edit mode while its select's popup or
  its list has focus, and returns a `ChoiceEditor` with the listeners to bind.
- `fillHandleDraw(handle, className)` is the feature fill that draws the fill
  handle with your element.

Filters and grouping:

- `useFilterSurface(props, panel)` runs a filter popover or drawer: when it is
  drawn, how it closes, its keys and where focus goes. You describe your panel as
  a `FilterSurfacePanel` and get a `FilterSurface`.
- `useAnchorKeydown(open, anchor, keydown)` passes a panel the keys pressed while
  focus is still on the control that opened it.
- `useHeaderFilterPopup(props, options?)` holds a header filter's popup: its open
  state, trigger, direction and Escape. It takes `HeaderFilterPopupOptions` and
  returns a `HeaderFilterPopup`. `headerFilterTrigger(control, names, button)`
  draws the funnel that opens it with your button.
- `filterTreeControls(kit)` returns the condition builder's controls from your
  `FilterTreeKit`: a label, input, select, button and disclosure.
  `filterTreeDisclosure(parts, triggerClass)` is that disclosure for a library
  with a collapsible, whose components `CollapsibleParts` names.
- `fieldPartWidget(field, part)` makes a filter widget that draws one part of
  your filter field.
- `createKitGroupingPanel(grouping, panel)` builds your `groupingPanel()` from
  your `grouping()` and your panel component.

Command palette, side panel and assistant:

- `commandDialogFrame(parts, props, opener, look)` draws a library's dialog around
  the command palette; `DialogParts` names the library's components.
  `commandDialogOpener(props)` returns the `CommandDialogOpener` it takes, which
  gives focus back to the control that opened the palette.
- `sidePanelParts(props, classPrefix, button)` returns `SidePanelParts`: the side
  panel's frame, its header with the close button, and the whole panel when it
  holds one view. `sidePanelContent(panel)` is a view's content, whether given as
  a node or as a function.
- `assistantKitControls(kit)` returns the assistant's controls from your
  `AssistantKit`: a button, a select, a composer, a menu and a sheet.
  `approvalKitControls(button, listClass)` returns the approval review's controls
  from the same button.
- `useAssistantSheet(props)` returns an `AssistantSheet`: one request to close,
  for Escape and for a press on the backdrop. `useShortcutsMenu(props)` returns a
  `ShortcutsMenu`: its open state, trigger and Escape. `composerInput(props)` is
  the text area's input listener.

Small pieces:

- `savedViewNameKeys(control)` is the key listener of a saved view's name field:
  Enter keeps the name, and Escape leaves the field without closing what is around
  it.
- `savedViewsPanelSlots(names, kit)` is the markup of the saved views panel around
  a `SavedViewsPanelKit`: your card, your badge, your field and a button, which
  gets a `SavedViewsPanelButton`.
- `searchGlyph(className)` is the magnifier of a search field.
- `anchoredPanelStyle(dir, anchor)` is the width of a panel opened beside its
  control, with the shift that clears a scrollbar on the left of a right-to-left
  page.
- `ColumnMenuClassNames` are the class names of the column menu and of the rename
  form.

A feature entry that adds your controls to a binding factory takes its signature
from `EditingFactory`, `RowEditingFactory`, `BatchEditingFactory`,
`RowReorderFactory`, `EditingFamilyFactory`, `FilteringFamilyFactory` or
`StandardFeaturesFactory`. `RowTypedListFactory<TFactory>` is
`RowTypedFactory<TFactory>` for a factory that returns a list.
`kitFilteringFamily` and `kitStandardFeatures` put a family's members, or the
standard table's, in the order a table takes them; `StandardFeatureOptions<TRow>`
are the options of the last. `createKitStandardFeatures(factories)` builds your
`standardFeatures()` from your own feature entries.

`createKitEditing`, `createKitRowEditing` and `createKitBatchEditing` build your
editing entries from the renders of your cell, your row buttons and your bar, and
`createKitEditingFamily(editing, undoRedoButtons)` the entry that holds them all.
`createKitContextMenu(slotsOf)` builds a `ContextMenuFactory` from your
`KitContextMenuSlots`: a function of the table's class names and direction that
returns the surface, the entry and the separator.

## Custom features and scoped state

`TableFeature<TRow>` has a stable nonempty `id`, optional `dependencies`,
`apply(input): FeaturePatch`, `setup(host)` and `mount(context)` functions,
plus optional `renders` and `requiredSlots`. `ComposedFeature<TRow>` is the
row-specific composition type. `StaticTableFeature` provides row-independent
composition; `StaticFeatureHost` omits row-sensitive menu registrations from
`TableFeatureHost`, which aliases `LiveFeatureHost<TRow>`.

`RowTypedFactory<TFactory>` is a row-aware factory whose callbacks take their
row from the table the feature is written in. It adds one form that no call
matches: it takes `NoCall` and returns `RowTypedFeature<TRow>`, or
`RowTypedFeatureList<TRow>` for a factory that returns several features. The
three exist for the type checker alone.

`FeatureMountContext<TRow>` supplies `runtime`, `table`, reactive `featureHost`,
`filterRuntime` and resolved `options`, owned `state`, the feature's `scope`,
`active`, `reconcile()`, `flushAdmission()` and `flush(run)`. It also exposes
`root`, `urlAdapter`, `source`, optional `density`/`rowInventory`,
`flushViewState()` and `registerViewStateFlush(flush)` for state writers that
need to finish before Saved Views capture/apply. In a component `drawNow()`
brings the page up to date before it returns, for a `beforeprint` listener.
Setup/mount may return cleanup callbacks. Guard external effects using `active`: mount runs
while composing the feature, including server setup, rather than being an alias
for Vue's `onMounted`.

`feature(id, patch?, setup?)` creates a declaration, with the code the patch's
options run on: `feature("mine", { selectable: true })` selects rows. The kit's
checkbox comes with its `selection()` or `bulkActions()`. An object
written by hand brings no code, so compose `selection()` with it; a
development warning says so. `extendFeature(base, renders)` appends typed render fills. `normalizeFeatures(features)` validates
IDs/callbacks and resolves duplicates before application: the last declaration
wins, with a development warning. `featureOptionsOf(features)` merges patches;
call it after normalization. `featureSlotFillsOf(features)` returns slot fills
by ID; `renderFeatureSlot(key, fills, props)` returns the drawn Vue children.
`assertRequiredSlots(features, fills)` throws when a declared required control
has no fill. Use `featureSlotKey`, `featureStateKey` and `slotRender` from
`@adapttable/vue/adapter` to create typed neutral keys and fills.

```ts
import { watch } from "vue";
import { featureStateKey } from "@adapttable/vue/adapter";
import type { TableFeature } from "@adapttable/vue";

interface Person {
  id: string;
}
const rowCountKey = featureStateKey<number>("example-visible-row-count");
const visibleRowCount: TableFeature<Person> = {
  id: "example-visible-row-count",
  mount({ table, state }) {
    watch(table.rows, (rows) => state.set(rowCountKey, rows.length), {
      immediate: true,
    });
  },
};
// Pass [visibleRowCount] as features. Its watcher and owned publication
// are released when the feature is removed or the table is disposed.
```

`createFeatureState(): TableFeatureState` creates a table-local registry.
`FeatureState` exposes `get(key)` as a readonly shallow ref and
`set(key, value | undefined)`. `TableFeatureState.owner()` returns
`OwnedFeatureState`, whose `dispose()` clears only publications it still owns;
a newer owner's value survives an older owner's cleanup. `clear()` clears all
values. `provideFeatureState(state)` makes a registry available to descendants;
`useFeatureState(key)` reads it or returns an undefined ref outside a provider.
These runtime functions belong to the adapter entry.

`useFeatureLifecycle(options): FeatureLifecycle<TRow>` manages one retained
effect scope/registry per feature. It exposes a readonly `host` ref,
`reconcile(features)` and `dispose()`. A feature is retained while its ID,
setup/mount callbacks and dependencies are unchanged; changing only render fills
or option patches does not restart its resources. Removal and disposal release
state ownership, cleanup callbacks, registered resources and the effect scope.
The shell normally owns this lifecycle; adapter authors rarely need to create
it directly.

`eraseTableRuntime(runtime)` keeps the runtime identity while presenting the
neutral opaque-row boundary as `TableRuntime<unknown>`. Controllers using this
bridge must only pass rows obtained from that same runtime.

## Optional model channels

These adapter-entry contracts let custom features supply models to the shell.
The implemented feature factories publish these channels; custom features
can use the same typed contracts. A channel export alone does not install a
feature or provide its required controls.
Typed key functions specialize stable channels to the current row type.

| Channel/helper                                        | Published value and integration                                                                                                                                                                                             |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ROW_PINNING_MODEL`, `rowPinningModelKey<TRow>()`     | `RowPinningState<TRow>` used by body projection and optional pin actions.                                                                                                                                                   |
| `EDITING_MODEL`, `editingModelKey<TRow>()`            | `EditingBundle<TRow>`; `editableCellSlotKey<TRow>()` specializes the required editable-cell render slot to Vue columns and content.                                                                                         |
| `EDIT_HISTORY_MODEL`, `editHistoryModelKey<TRow>()`   | `EditHistoryState<TRow>` used for undo/redo toolbar props when requested.                                                                                                                                                   |
| `ROW_ACTIONS_MODEL`, `rowActionsModelKey<TRow>()`     | `RowActionsModel<TRow>` with add availability/action, resolved action lists, `hasRowActions` and optional host action metadata.                                                                                             |
| `COLUMN_RESIZE_MODEL`                                 | `ColumnResizeModel`, exposing `attrs(columnKey, label): Attrs \| undefined`. Resize-enabled headers require a kit `ResizeHandle`.                                                                                           |
| `HEADER_FILTER_MODEL`, `headerFilterModelKey<TRow>()` | `HeaderFilterModel<TRow>` maps column keys to `VueHeaderFilterControlProps<TRow>`, extending neutral filter-control props with optional direction. `headerFilterSlotKey<TRow>()` specializes the filter-header render slot. |

`TableBodyProjector<TRow>` maps `TableBodyProjectionInput<TRow>` to
`TableBodyProjection<TRow>`. The input includes `table`, resolved `options`,
base `desktop`/`mobile` models and optional `pinning`; the result must supply
both models so custom row structure remains coherent on desktop and mobile. The input also
includes optional grouping, tree, detail, selection and `TableRowInventory`;
its `loadedRows` preserve editing liveness while `visibleRows` define rendered
hierarchy traversal and selection. See [hierarchy row semantics](./row-grouping.md#visible-rows-and-loaded-rows).

`RowActionControlsProjector<TRow>` maps `RowActionControlsInput<TRow>` to readonly
`RowActionControl<TRow>[]`. Inputs are `row`, `actions`, the adapter `confirm`
handler, `cancelLabel` and a live `enabled()` predicate. Each control has a
`key`, `label`, original `action` and semantic `attrs`. Respect `enabled()`
before starting or completing delayed action work; the projector or its table
may have been replaced or deactivated. Render these controls through the kit's
`RowActions` slot rather than adding binding-owned buttons.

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
components require kit controls. `createKitAssistantEntry` with `KitAssistantEntryOptions` builds a `KitAssistantEntry` from its slots; `createAdapterTableAssistantFeature(render)` and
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
types, and `tableAssistant()` / `agentApproval()` feature factories. These
factories and components are also forwarded by the native kit entries.
Pass `DataTableProps.assistant` only with a registered assistant feature;
`DataTableClassNames.agentApproval` and `.agentApprovalButton` style the native
table approval strip. The shell exposes `renderAgentApproval(classNames?)` and
`renderTableAssistant()` for adapter placement.

See [Vue assistant and approvals](./assistant.md) for a complete application,
controlled-state settlement, SSR, KeepAlive, keyboard and speech behavior.

The assistant binding entry re-exports the canonical `StaticTableFeature` type
from `@adapttable/vue/features`. Its setup and mount callback contracts are
`StaticFeatureHost` and `FeatureMountContext` from that feature entry.

The [assistant adapter type guide](./assistant.md#adapter-feature-types) links the canonical definitions
for the feature/context/host contract and its type-only member exports. The
complete signatures are retained in the assistant API report.
