# Build a React table adapter for any UI kit

An adapter is a kit's `DataTable` plus one entry per feature, each drawn with
that kit's own components. Every built-in adapter is built from
`@adapttable/react/adapter` — the same public entry a new one uses, with the
same semver promise as the main entry. The shell behind it resolves the data
tier, runs filters, sorting, paging, selection and keyboard wiring, and hands
back state; the adapter renders it.

**Related:** [Concepts](./concepts.md) · [Feature composition](./features.md) ·
[Customization](./customization.md) ·
[The adapter contract](./api.md#the-adapter-contract)

## Two ways to reach a kit

| Your kit                                                                    | Build                                                                          | Reference                                                                                           |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| A class-based design system (utility classes, tokens, no component library) | A class map over `@adapttable/unstyled`, which renders native elements         | [`@adapttable/shadcn`](../packages/react/adapter-shadcn/src/DataTable.tsx)                          |
| A component library (buttons, inputs, menus, drawers as components)         | A full adapter on `TableComposition`, every control drawn with a kit component | [`@adapttable/unstyled`](../packages/react/adapter-unstyled/src/DataTable.tsx), and each themed kit |

The shadcn adapter is the whole of the first pattern: its `DataTable` passes
`shadcnClassNames` to the unstyled `DataTable`, merging a caller's
`classNames` over the preset per part, and each feature subpath re-exports the
unstyled one (`export * from "@adapttable/unstyled/density"`). The rest of this
page covers the second pattern.

## Example — the root table

`@acme/ui` stands for your kit. `DesktopTable`, `Toolbar` and
`Pager` are the adapter's own files (see
[the worked reference](#the-worked-reference--adapttableunstyled)).

```ts
// src/types.ts
import type {
  BaseDataTableProps,
  TableSource,
  UrlStateAdapter,
} from "@adapttable/react";
import type { ReactNode } from "react";

/** The five wrapper hooks every themed kit honours. */
export interface DataTableClassNames {
  root?: string;
  toolbar?: string;
  table?: string;
  card?: string;
  footer?: string;
}

export interface DataTableSlots {
  empty?: ReactNode;
  noResults?: ReactNode;
  skeleton?: ReactNode;
}

export interface DataTablePropsBase<TRow> extends Omit<
  BaseDataTableProps<TRow>,
  "source"
> {
  source?: TableSource<TRow>;
  data?: readonly TRow[];
  loading?: boolean;
  error?: Error | null;
  classNames?: DataTableClassNames;
  slots?: DataTableSlots;
}

export type DataTableProps<TRow> = DataTablePropsBase<TRow>;
```

The root hands the binding a `KitTable`: the kit's frame, toolbar, body,
first-load placeholder, empty and error views, and pager. `TableComposition`
builds the shell, mounts the live gates and places every region and slot.

```tsx
// src/DataTable.tsx
import { Alert, Button, Spinner } from "@acme/ui";
import {
  FeatureProviders,
  type KitTable,
  type KitTableFrameProps,
  TableComposition,
  useTableFeatures,
} from "@adapttable/react/adapter";

import { DesktopTable } from "./components/DesktopTable";
import { footer } from "./components/Pager";
import { Toolbar } from "./components/Toolbar";
import type { DataTableProps } from "./types";

/** The finished regions in reading order, on the kit's surface. */
function Frame({
  rootProps,
  rootRef,
  announcers,
  toolbarRef,
  toolbarClassName,
  toolbarStyle,
  toolbar,
  bars,
  main,
  loadMore,
  footers,
  overlays,
  labels,
  mobile,
  density,
}: Readonly<KitTableFrameProps>) {
  return (
    <div
      ref={rootRef}
      {...rootProps}
      data-adapttable-part="root"
      data-mobile={mobile || undefined}
      data-density={density}
    >
      {announcers}
      <div
        ref={toolbarRef}
        data-adapttable-part="toolbar"
        className={toolbarClassName}
        style={toolbarStyle}
      >
        {toolbar}
      </div>
      {bars}
      {main}
      {loadMore && (
        <div ref={loadMore.ref} data-adapttable-part="load-more">
          <Button disabled={loadMore.busy} onClick={loadMore.onClick}>
            {labels.loadMore}
          </Button>
        </div>
      )}
      {footers}
      {overlays}
    </div>
  );
}

const kit: KitTable = {
  windowsLongLists: true,
  Frame,
  toolbar: (props) => <Toolbar {...props} />,
  body: (view) => <DesktopTable {...view.tableProps} />,
  skeleton: (_rows, _columns, labels) => <Spinner label={labels.loading} />,
  empty: (labels, onClear) => (
    <p data-adapttable-part="empty">
      {onClear ? labels.noResults : labels.noData}
      {onClear && <Button onClick={onClear}>{labels.clearAll}</Button>}
    </p>
  ),
  error: (state, labels) => (
    <Alert tone="danger" data-adapttable-part="error">
      {state.error.message}
      {state.retry && <Button onClick={state.retry}>{labels.retry}</Button>}
    </Alert>
  ),
  footer,
};

/** Mount the providers the composed features contribute, then the table. */
export function DataTable<TRow>(incoming: Readonly<DataTableProps<TRow>>) {
  const props = useTableFeatures(incoming);
  return (
    <FeatureProviders props={props}>
      <TableComposition<TRow> props={props} kit={kit} />
    </FeatureProviders>
  );
}
```

### The same root by hand

A table that needs a different structure builds the shell itself and places
the slots where it wants them:

```tsx
// src/DataTable.tsx
import { Alert, Button, Spinner } from "@acme/ui";
import {
  CARDS_BODY,
  DataTableShellView,
  FeatureHostProvider,
  FeatureProviders,
  FeatureSlot,
  SEARCH_FIELD,
  STATUS_BAR,
  TableStatusAnnouncer,
  TOOLBAR_EXTRAS,
  useDataTableShell,
  useTableFeatures,
} from "@adapttable/react/adapter";
import type { ReactNode } from "react";

import { DesktopTable } from "./components/DesktopTable";
import { Pager } from "./components/Pager";
import type { DataTableProps } from "./types";

function noAutoForm(): ReactNode {
  return null;
}

function DataTableContent<TRow>(incoming: Readonly<DataTableProps<TRow>>) {
  const props = useTableFeatures(incoming);
  const shell = useDataTableShell<TRow>(props, noAutoForm);

  return (
    <DataTableShellView shell={shell}>
      {(view) => {
        const { chrome, labels, source, table } = view;
        const body = {
          skeleton: props.slots?.skeleton ?? <Spinner label={labels.loading} />,
          empty: (chrome.emptyVariant === "noResults"
            ? props.slots?.noResults
            : undefined) ??
            props.slots?.empty ?? (
              <p data-adapttable-part="empty">
                {chrome.emptyVariant === "noResults"
                  ? labels.noResults
                  : labels.noData}
              </p>
            ),
          desktop: <DesktopTable {...view.tableProps} />,
          mobile: <FeatureSlot slot={CARDS_BODY} props={{ view, props }} />,
        }[chrome.body];

        return (
          <FeatureHostProvider host={view.featureHost}>
            <div
              ref={view.rootRef}
              dir={props.dir}
              data-adapttable-part="root"
              data-mobile={chrome.isMobile || undefined}
              aria-busy={chrome.isRefreshing || undefined}
              className={props.classNames?.root}
            >
              <TableStatusAnnouncer announcement={view.statusAnnouncement} />
              <div
                data-adapttable-part="toolbar"
                className={props.classNames?.toolbar}
              >
                {props.searchable !== false && (
                  <FeatureSlot
                    slot={SEARCH_FIELD}
                    props={{
                      table,
                      placeholder: props.searchPlaceholder,
                      debounceMs: props.searchDebounceMs,
                    }}
                  />
                )}
                <FeatureSlot
                  slot={TOOLBAR_EXTRAS}
                  props={{ ...view.toolbarProps, labels }}
                />
              </div>
              {chrome.errorState ? (
                <Alert tone="danger" data-adapttable-part="error">
                  {chrome.errorState.error.message}
                  {chrome.errorState.retry && (
                    <Button onClick={chrome.errorState.retry}>
                      {labels.retry}
                    </Button>
                  )}
                </Alert>
              ) : (
                body
              )}
              {chrome.showFooter && (
                <Pager
                  pagination={table.pagination}
                  source={source}
                  labels={labels}
                />
              )}
              <FeatureSlot
                slot={STATUS_BAR}
                props={{
                  enabled: props.statusBar === true,
                  notices: chrome.featureNotices,
                  shown: source.rows.length,
                  page: source.page,
                  limit: source.limit,
                  total: source.total,
                  selected: table.selection?.selectedCount ?? 0,
                  stats: view.selectionStats,
                  labels,
                  locale: props.locale,
                }}
              />
            </div>
          </FeatureHostProvider>
        );
      }}
    </DataTableShellView>
  );
}

/** Mount the providers the composed features contribute, then the table. */
export function DataTable<TRow>(incoming: Readonly<DataTableProps<TRow>>) {
  const props = useTableFeatures(incoming);
  return (
    <FeatureProviders props={props}>
      <DataTableContent<TRow> {...props} />
    </FeatureProviders>
  );
}
```

`chrome.featureNotices` is filled by the features a notice is about, such as
`virtualize()` or `editing()`. With `statusBar()` alone it is empty, and the strip
reads its notices through its own feature.

The skeleton leaves out the filters, saved views, column menu, bulk bar and
the other root slots; [where the table places slots](#where-the-table-places-slots)
lists each one and where the unstyled adapter puts it.

## Example — a feature entry

A feature that draws a control keeps the headless factory's behaviour and adds
the kit's component to a slot. This is the whole of a kit's
`/fullscreen` entry (`@acme/adapttable/fullscreen` in the package below):

```tsx
// src/fullscreen.tsx
import { IconButton } from "@acme/ui";
import {
  extendFeature,
  FULLSCREEN_STATE,
  slotRender,
  type StaticTableFeature,
  TABLE_PROPS_STATE,
  TOOLBAR_EXTRAS,
  type ToolbarEntrySlotProps,
  useFeatureState,
} from "@adapttable/react/adapter";
import { fullscreen as core } from "@adapttable/react/features";

function FullscreenButton({ labels }: Readonly<ToolbarEntrySlotProps>) {
  // The control reads the state its feature publishes, not the toolbar's.
  const fullscreen = useFeatureState(FULLSCREEN_STATE);
  const props = useFeatureState(TABLE_PROPS_STATE);
  if (!fullscreen?.supported || props?.fullscreen !== true) return null;
  return (
    <IconButton
      aria-label={
        fullscreen.active ? labels.exitFullscreen : labels.enterFullscreen
      }
      data-adapttable-part="fullscreen-toggle"
      onClick={fullscreen.toggle}
    >
      {fullscreen.active ? "✕" : "⛶"}
    </IconButton>
  );
}

/** Take the table fullscreen, with this kit's own toolbar toggle. */
export function fullscreen(): StaticTableFeature {
  return extendFeature(core(), [
    slotRender(TOOLBAR_EXTRAS, (props) => <FullscreenButton {...props} />),
  ]);
}
```

## Example — a Chrome and its required slot

A `*Chrome` component owns structure, labels and wiring; the visible control
is a slot the adapter must fill. `ColumnGroupToggleChrome` takes one:

```tsx
// src/column-groups.tsx
import { IconButton } from "@acme/ui";
import {
  COLUMN_GROUP_TOGGLE,
  type ColumnGroupToggleButtonProps,
  ColumnGroupToggleChrome,
  type ColumnGroupToggleProps,
  extendFeature,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import { collapsibleColumnGroups as core } from "@adapttable/react/features";

/** The one visible control the chrome needs — drawn with this kit. */
function ToggleButton({
  label,
  expanded,
  className,
  onClick,
}: Readonly<ColumnGroupToggleButtonProps>) {
  return (
    <IconButton
      type="button"
      data-adapttable-part="column-group-toggle"
      aria-expanded={expanded}
      aria-label={label}
      className={className}
      onClick={onClick}
    >
      {expanded ? "▼" : "▶"}
    </IconButton>
  );
}

export function ColumnGroupToggle(props: Readonly<ColumnGroupToggleProps>) {
  return (
    <ColumnGroupToggleChrome {...props} slots={{ Button: ToggleButton }} />
  );
}

/** Collapse a header group, with this kit's chevron. */
export function collapsibleColumnGroups(): StaticTableFeature {
  return extendFeature(core(), [
    slotRender(COLUMN_GROUP_TOGGLE, (props) => (
      <ColumnGroupToggle {...props} />
    )),
  ]);
}
```

The unstyled adapter fills the same slot with a `<button>` and Mantine with an
`ActionIcon`, both carrying `data-adapttable-part="column-group-toggle"` —
same model, each kit's pixels.

## How it works

- **`DataTable`** resolves `features` with `useTableFeatures` and mounts
  `FeatureProviders` above the body, because a feature that owns hooks owns a
  provider, and its state has to exist before the body reads it.
- **`TableComposition`** takes the resolved props and the `KitTable`. It calls
  `kit.body`, `kit.skeleton`, `kit.empty` or `kit.error` for the region the
  table is in, and hands `kit.Frame` the finished regions as
  `KitTableFrameProps`: `announcers`, `toolbar`, `bars`, `main`, `loadMore`,
  `footers` and `overlays`, in reading order.
- **A header that stays without rows** (`view.chrome.emptyUnderHeader`, which
  `headerFilters()` sets on the view `kit.body` is handed): a header
  filter matches no row, or its rows are on their way. `TableComposition` calls
  `kit.body` without rows and draws `kit.empty` below it. While rows load, a kit
  with `loadingLine: (width) => …`, one placeholder line for a cell, has
  placeholder rows in its own table, drawn by `createDesktopTable` in the
  table's columns; without `loadingLine`, and for a skeleton of the host's own,
  the skeleton stands below the header.
- **A kit whose library shows an empty table itself** sets `emptyInTable: true`
  and draws the empty view inside its table. While rows load under the header,
  its `kit.skeleton` is called with `shape.inTable` and drawn as that view: rows
  alone, with no header row.
- **`windowsLongLists: true`** says the kit's table and cards can draw some of
  the rows: the ones in `tableProps.rowEntries`, with `paddingTop` and
  `paddingBottom` around them and the scroll and measuring refs attached. What
  `createDesktopTable` and `createMobileCards` build does. A long plain list
  then [windows without `virtualize()`](./virtualization.md#how-it-works).
  Without it, a table draws every row until it composes that feature.
- **By hand, two components.** `DataTableContent` does the rendering inside
  the providers. `DataTableShellView` takes `windowsLongLists` as a prop.
- **`useDataTableShell(props, renderAutoForm)`** resolves the tier
  (`source`, else `data`), builds the declarative-filter
  runtime, wires the chrome, and returns the `tableProps` and `toolbarProps`
  bundles. `renderAutoForm(defs, source, registry)` runs only when there are
  declarative filter definitions, and returns the kit's filter form.
- **`DataTableShellView`** mounts the live gates — edit history, the chrome
  extras, the chrome body, find, grid focus, export and fullscreen — and
  calls its child with the finished view. The hook alone holds inert
  stand-ins for those, so read `toolbarProps`, `gridFocus`, `find` and
  `fullscreen` from `view`, not from the hook's return value.
- **`chrome.body`** names the region to draw: `"skeleton"`, `"empty"`,
  `"desktop"` or `"mobile"`. `chrome.errorState` is set while the source
  reports an error, and carries `retry` only when the source can refetch.
- **`FeatureSlot`** draws whatever the composed features put in that slot, and
  nothing when none did. A three-prop table therefore renders no fullscreen
  button, and pays nothing for one, until a caller composes `fullscreen()`.

## The Chrome + slots contract

AdaptTable unifies the model, never the pixels:

- The `*Chrome` components on `@adapttable/react/adapter` own structure only —
  layout, recursion over groups, keyboard wiring, localized labels and
  `data-adapttable-part` names. The state machines behind them live in
  `@adapttable/core`; the binding's hooks adapt them to React.
- Every visible control — input, select, checkbox, button, anything a reader
  clicks — is a **required slot** the adapter fills with its own kit's
  component. Slot members are required in the types, so a missing one fails
  to compile:

  ```text
  Property 'Button' is missing in type '{}' but required in type 'ColumnGroupToggleSlots'.
  ```

- Slots have no native fallback. `@adapttable/unstyled` renders native
  controls because native HTML is its kit; the shadcn adapter builds on it.
- Invisible chrome — live regions, announcers, layout structure — ships with
  the binding and is used as is: `TableStatusAnnouncer`, `GridFocusAnnouncer`,
  `RowReorderAnnouncer`.
- React passes the events of a portal on to the cell, row or header it was
  rendered in. The binding's own handlers leave them to the popup; a handler of
  your own on such an element asks `isFromPopup(event.currentTarget,
event.target)` first.
- When a kit's overlay or portal misbehaves inside the filter popover, the fix
  belongs in that adapter — `disablePortal`, `getPopupContainer`, or the kit's
  native select — never in the slot contract.

## Feature entries

Each feature ships as its own subpath, named after the feature id in kebab
case. [Kit subpaths](./features.md#kit-subpaths) lists every one and whether it
draws kit UI. Headless factories that a kit does not wrap live on
`@adapttable/react/features`, and `/preset` builds `standardFeatures`. An
adapter fills each one in one of three ways.

### Factory helpers

For features with several kit surfaces, a helper takes the components and
returns the finished factory.

| Helper                               | Returns                                                                                      | Components you supply                                                                                                                                                                                                              |
| ------------------------------------ | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createAdapterCardsFeature`          | `cards`                                                                                      | `Cards`, `SortChoice`                                                                                                                                                                                                              |
| `createAdapterSearchFeature`         | `search`                                                                                     | one search field, given the input's attributes                                                                                                                                                                                     |
| `createAdapterSelectionFeature`      | `selection`                                                                                  | the row checkbox                                                                                                                                                                                                                   |
| `createAdapterBulkActionsFeature`    | `bulkActions`                                                                                | `Checkbox`, `BulkBar`                                                                                                                                                                                                              |
| `createAdapterRowActionsFeature`     | `rowActions`                                                                                 | the buttons `createRowActionButtons` returns                                                                                                                                                                                       |
| `createAdapterRowPinningFeature`     | `rowPinning`                                                                                 | the same buttons                                                                                                                                                                                                                   |
| `createAdapterFiltersFeature`        | `filters`                                                                                    | `FiltersForm`, `FiltersControl`, `ActiveFilterChips`, `FilterDrawer`, `FilterPopover`                                                                                                                                              |
| `createAdapterGroupingFeature`       | `grouping`                                                                                   | `GroupHeaderRow`, `GroupHeaderCard`                                                                                                                                                                                                |
| `createAdapterGroupingPanelFeature`  | `groupingPanel`                                                                              | `GroupHeaderRow`, `GroupHeaderCard`, `GroupingPanel`                                                                                                                                                                               |
| `createAdapterEditingFeatures`       | `editing`, `rowEditing`, `batchEditing`, `dirtyIndicators`, `editHistory`, `undoRedoButtons` | `EditableCell`, `RowEditActions`, `BatchEditBar`, `UndoRedoButtons`; optional `historyIncludesControls`                                                                                                                            |
| `createAdapterRowDetailFeatures`     | `rowDetail`, `nestedTable`                                                                   | `ExpandToggle`                                                                                                                                                                                                                     |
| `createAdapterRowReorderFeature`     | `rowReorder`                                                                                 | `RowReorderHandle`, `RowReorderButtons`                                                                                                                                                                                            |
| `createAdapterCommandPaletteFeature` | `commandPalette`                                                                             | one `CommandPalette` component; optional `Trigger` (`AdapterCommandPaletteTriggerProps`), drawn in the toolbar for `commandPalette({ button: true })`                                                                              |
| `createAdapterContextMenuFeature`    | `contextMenu`                                                                                | one `ContextMenu` component                                                                                                                                                                                                        |
| `createAdapterTableAssistantFeature` | a `StaticTableFeature` — the kit wraps it as `tableAssistant()`                              | one `TableAssistant` component                                                                                                                                                                                                     |
| `createAdapterAgentApprovalFeature`  | a `StaticTableFeature` — the kit wraps it as `agentApproval()`                               | one `AgentApproval` component                                                                                                                                                                                                      |
| `createAdapterStandardFeatures`      | `standardFeatures`                                                                           | the kit's own factories: `columnMenu`, `densityChooser`, `exportCsv`, `findInTable`, `fitColumns`, `fullscreen`, `headerFilters`, `multiSort`, `resizableColumns`, `statusBar`, `grouping`, `bulkActions`, `filters`, `savedViews` |
| `createAdapterEditingFamily`         | `editingFamily`                                                                              | the kit's `editing`, `dirtyIndicators`, `editHistory`, `undoRedoButtons`                                                                                                                                                           |
| `createAdapterFilteringFamily`       | `filteringFamily`                                                                            | the kit's `filters`, `headerFilters`                                                                                                                                                                                               |
| `createAdapterColumnLayoutFamily`    | `columnLayoutFamily`                                                                         | the kit's `columnMenu`, `resizableColumns`, `fitColumns`                                                                                                                                                                           |

```tsx
// src/filters.tsx
import {
  createAdapterFiltersFeature,
  createFiltersControl,
} from "@adapttable/react/adapter";

import {
  FilterChips,
  FilterDrawer,
  FilterPopover,
  FiltersButton,
  FiltersForm,
} from "./components/filterParts";

/** The Filters button, and the popover anchored to it. */
const FiltersControl = createFiltersControl({
  FiltersButton,
  filtersPopover: "anchor",
});

/** Declarative filters, drawn with this kit's form, chips and overlays. */
export const filters = createAdapterFiltersFeature({
  FiltersForm,
  FiltersControl,
  ActiveFilterChips: FilterChips,
  FilterDrawer,
  FilterPopover,
});
```

Each component's props are exported beside the helper —
`FiltersFormSlotProps`, `ActiveFilterChipsSlotProps`, `FilterOverlaySlotProps`,
`GroupHeaderRowSlotProps`, `EditableCellRenderProps` and the rest.

### `extendFeature` + `slotRender`

For a feature with one surface, keep the headless factory and append the
kit's render, as in [the fullscreen example](#example--a-feature-entry).
`extendFeature` concatenates onto the factory's own `renders`; replacing
`renders` instead would drop the live slots the factory already fills.

| Slot                                  | Features                                             |
| ------------------------------------- | ---------------------------------------------------- |
| `TOOLBAR_EXTRAS`                      | `densityChooser`, `exportCsv`, `fullscreen`, `print` |
| `STATUS_BAR`                          | `statusBar`, `selectionStats`                        |
| `COLUMN_MENU`, `COLUMN_HEADER_RENAME` | `columnMenu`                                         |
| `COLUMN_GROUP_TOGGLE`                 | `collapsibleColumnGroups`                            |
| `COLUMN_SELECT`                       | `columnSelectionCheckbox`                            |
| `FIND_BAR`                            | `findInTable`                                        |
| `FILTER_HEADER`                       | `headerFilters`                                      |
| `FILL_HANDLE`                         | `cellNavigation`                                     |
| `SAVED_VIEWS`                         | `savedViews`                                         |
| `SIDE_PANEL`                          | `sidePanel`                                          |
| `TREE_CELL`, `TREE_TOGGLE`            | `tree`                                               |

`findInTable({ button: true })` also appends `findButtonRender(FindButton)`,
which draws the kit's Find control in `TOOLBAR_EXTRAS` with
`AdapterFindButtonProps` — the toolbar props plus `onOpenFind` and `findOpen`
— and renders nothing outside a table that composed find. Another control reads
the same state with `useFindState()`. A kit that builds its own cell props when
`cellNavigation()` is not composed passes them through
`withFindMarks(base, find, firstRowIndex)`, so matches carry the same
`data-cell-match` / `data-cell-match-current` attributes the grid writes.

### Headless pass-through

A feature that draws no control of its own is re-exported unchanged:

```ts
// src/multi-sort.ts
export { multiSort } from "@adapttable/react/features";
```

`pinnedSummaryRows`, `cellSpan`, `extraRows`, `rowAppearance`, `virtualize`, `resizableColumns`, `fitColumns` and `multiSort`
take this form. The `/pivot` entry exports the kit's `PivotPanel` and
re-exports `@adapttable/react/pivot`.

### Row actions and row pins

A row's buttons and menu are the kit's. Build them once with
`createRowActionButtons` and hand them to both features that draw them:

```ts
// src/row-actions.ts
import { createAdapterRowActionsFeature } from "@adapttable/react/adapter";

import { RowActions } from "./RowActions";

export const rowActions = createAdapterRowActionsFeature(RowActions);
```

`rowPinning` is `createAdapterRowPinningFeature(RowActions)`, on its own
`/row-pinning` entry. With both composed the buttons are drawn once.

## Where the table places slots

A feature fills a slot; the root decides where it sits. `TableComposition`
places these in
[`kit/tableComposition.tsx`](../packages/react/react/src/kit/tableComposition.tsx),
and a root built by hand places them itself:

| Region          | Slots                                                                                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Announcers      | `GRID_FOCUS_ANNOUNCER`, `ROW_REORDER_ANNOUNCER`                                                                                                                                                   |
| Toolbar         | `SEARCH_FIELD`, `SORT_CHOICE`, `FIND_BAR`, `FILTERS_CONTROL` (the Filters button), `FILTER_POPOVER` (wrapping the Filters button in popover mode), `SAVED_VIEWS`, `COLUMN_MENU`, `TOOLBAR_EXTRAS` |
| Above the body  | `FILTER_DRAWER` (drawer mode), `ACTIVE_FILTER_CHIPS`, `BATCH_EDIT_BAR`, `AGENT_APPROVAL`, `BULK_BAR`, `COMMAND_PALETTE_LIVE`, `GROUPING_PANEL`                                                    |
| Around the body | `CARDS_BODY` in place of the table while the body is cards; `SIDE_PANEL` through `OptionalSidePanel`, then `STATUS_BAR` below the footer                                                          |
| Filter form     | `FILTERS_FORM`, returned from the `renderAutoForm` callback                                                                                                                                       |

The root is wrapped in `ContextMenuLiveGate`, which spreads the context-menu
region props onto it. Inside the desktop table and mobile cards, the binding's
[`kit/featureSlots.tsx`](../packages/react/react/src/kit/featureSlots.tsx)
and the tables `createDesktopTable` and `createMobileCards` build place
`EDITABLE_CELL`, `TREE_CELL`, `TREE_TOGGLE`, `FILL_HANDLE`,
`EXPAND_TOGGLE`, `FILTER_HEADER`, `ROW_EDIT_ACTIONS`, `ROW_REORDER_HANDLE`,
`ROW_REORDER_BUTTONS`, `COLUMN_GROUP_TOGGLE`, `COLUMN_SELECT`,
`COLUMN_HEADER_RENAME`, `GROUP_HEADER_ROW` and `GROUP_HEADER_CARD`. They
reach a feature only through its slot, never through the kit's
implementation — omitting a feature omits its components.

## Parts and `classNames`

`data-adapttable-part` names and their placement are public contract: the same
part lands on the same element in every adapter. Seven are guaranteed in every
kit that renders the shell —
[the structural parts](./customization.md#the-structural-parts-every-adapter-names):

| Part                        | Element                          |
| --------------------------- | -------------------------------- |
| `table` / `thead` / `tbody` | The `<table>` and its sections.  |
| `row` / `cell`              | One body `<tr>` and one `<td>`.  |
| `header-cell`               | One header `<th>`.               |
| `toolbar`                   | The toolbar row above the table. |

Beyond those, a part a kit renders carries the name the other kits use for it
— `column-group-toggle`, `fullscreen-toggle`, `filters-button`, and so on.
Take names from the unstyled adapter, which names every node it renders.

`classNames` follows the parts. A themed kit exposes the five wrapper keys
`root`, `toolbar`, `table`, `card` and `footer`; the unstyled adapter exposes a
key for every node, and each node's part name is the kebab-case form of its
key (`searchField` → `data-adapttable-part="search-field"`). A documented
key is honoured by every adapter that renders its part. When module-scope slot components need the class map, the unstyled
adapter publishes it through context
([`components/classNamesContext.tsx`](../packages/react/adapter-unstyled/src/components/classNamesContext.tsx))
rather than defining slots inside the render: a component defined in render is
a new type on every render, and React remounts it — an input loses focus
mid-keystroke.

## Parity

Parity means every feature exists in the kit **with the kit's own
components**. A shared look is not parity: copying another adapter's
raw-HTML control is the same defect as drawing it in core. For each feature:

- every subpath the other kits publish exists in this one;
- the mobile card layout is handled, or the behaviour on cards is stated;
- RTL mirrors correctly — pass `dir` through and use logical CSS properties;
- keyboard access and screen-reader announcements match the other kits;
- the header cell spreads core's header props whole (`...leaf.headerProps`),
  or hands `getHeaderCellProps` to a kit that builds its own `<th>`, so
  attributes core adds reach every kit;
- overlays use the kit's own primitive. `filters(defs, { mode: "popover" })` is an anchored
  card with no backdrop that closes on Escape and outside click, restores
  focus and sets `aria-expanded` on its trigger; `filters(defs, { mode: "drawer" })` is the
  kit's Drawer with a real backdrop.

The root `DataTable` imports no other kit and no feature entry.
A feature reaches a table only through the `features` array, which is what
keeps a three-prop table's bundle free of every feature it did not name.

## The worked reference — `@adapttable/unstyled`

[`packages/react/adapter-unstyled/src`](../packages/react/adapter-unstyled/src) is the
complete adapter for native HTML. Its layout is the one to copy:

| File                               | Holds                                                                                                                                                         |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DataTable.tsx`                    | The root: `useTableFeatures`, `FeatureProviders`, and the `KitTable` (frame, toolbar, body, skeleton, empty, error, footer) handed to `TableComposition`.     |
| `types.ts`                         | `DataTableClassNames`, `DataTableSlots`, `DataTablePropsBase`, and `DataTableProps`.                                                                          |
| `index.ts`                         | `DataTable`, its types, and the re-exported builders and types an app needs without importing core.                                                           |
| `<feature>.tsx` / `<feature>.ts`   | One file per subpath: a helper call, an `extendFeature` wrap, or a pass-through re-export.                                                                    |
| `preset.ts`                        | The `/preset` `standardFeatures`.                                                                                                                             |
| `components/DesktopTable.tsx`      | The desktop table, built by `createDesktopTable` from the kit's elements and paint — see [desktop table assembly](./customization.md#desktop-table-assembly). |
| `components/MobileCards.tsx`       | The card layout, built by `createMobileCards`.                                                                                                                |
| `components/kitPrimitives.tsx`     | The kit's own elements: checkbox, button, input and the rest the shared table draws with.                                                                     |
| `components/kitControls.tsx`       | Chrome components with their slots filled: `ColumnGroupToggle`, `TreeCell`, `FindBar`, `RowReorderHandle`, and the rest.                                      |
| `components/classNamesContext.tsx` | The per-table class map for module-scope slots.                                                                                                               |
| `tsdown.config.ts`                 | One build entry per subpath, a `"use client"` banner, and `react`, `react-dom` and `@adapttable/core` kept external.                                          |

Each themed kit (`packages/react/adapter-mantine`, `adapter-mui`, `adapter-chakra`,
`adapter-antd`, `adapter-radix`, `adapter-base-ui`) has the same shape with
its kit's components in place of native elements. Ant Design renders the
desktop table through antd's own `<Table>` instead of `createDesktopTable`,
and keeps its slot wrappers in its own `components/featureSlots.tsx`.

## Neutral helpers the bindings share

`@adapttable/core/binding` holds the framework-neutral decisions every
binding makes the same way: `sourceViewKey` / `SourceViewKeyInput` and
`sameItems` / `retainItems` (whether a source refresh changed anything,
without walking the rows, and keeping the previous list when it did not), `cachedSnapshot` / `CachedSnapshot` (reuse the last snapshot when
those inputs match), `withFrontendRowModel` / `frontendRowModelOf` (the
evaluator a composed grouping feature carries for the plain-table source),
`virtualItemMeta` (the virtualizer fields a row keeps), and
`approvalValueText` / `approvalArgumentPairs` / `ApprovalArgumentPair` (an
approval review's values and arguments as readable text).

## Package exports and peer dependencies

The built-in adapters declare their kit (where there is one) and React as
peers, and the AdaptTable packages as dependencies pinned to exact versions:

```json
{
  "name": "@acme/adapttable",
  "type": "module",
  "sideEffects": false,
  "engines": { "node": ">=22.12.0" },
  "exports": {
    ".": {
      "import": { "types": "./dist/index.d.ts", "default": "./dist/index.js" },
      "require": {
        "types": "./dist/index.d.cts",
        "default": "./dist/index.cjs"
      }
    },
    "./fullscreen": {
      "import": {
        "types": "./dist/fullscreen.d.ts",
        "default": "./dist/fullscreen.js"
      },
      "require": {
        "types": "./dist/fullscreen.d.cts",
        "default": "./dist/fullscreen.cjs"
      }
    }
  },
  "peerDependencies": {
    "@acme/ui": "^3.0.0",
    "react": "^18.0.0 || ^19.0.0",
    "react-dom": "^18.0.0 || ^19.0.0"
  },
  "dependencies": {
    "@adapttable/react": "3.0.0"
  }
}
```

- One `exports` entry per feature subpath, each with `import` and `require`
  conditions, so a bundler loads a feature only when a table names it.
- The kit is a peer: the app owns its version and its theme provider, and the
  adapter renders inside that theme.
- An exact pin keeps `@adapttable/react` on the version the adapter was built
  against, and the binding pins `@adapttable/core`. The adapter imports the
  binding only, never core.
- Built entries start with `"use client"`, so a Next.js App Router page can
  import the table without a client wrapper of its own.
- The built-in adapters memoize by hand and ship without the React Compiler's
  output, so they need no `react-compiler-runtime`. An adapter compiled with
  it works too, and adds that dependency itself.

## Testing

`@adapttable/core/conformance` is the suite every built-in adapter passes:
the structural parts, the table's accessible name, row and cell identity,
sorting and its `aria-sort`, right-to-left, mobile cards, the empty state, row
selection, the status region's announcements after a sort or a page, the
dataset size on a partial page, the host's labels in controls and
announcements, and keyboard cell navigation — the grid role, the roving tab
stop, arrow keys and the focus announcer. It asserts against the DOM and
depends on no test runner and no framework. A driver renders the kit's table
for each scenario; the runner registers the tests the suite returns. The
suite is the one place an adapter's tests reach core, so `@adapttable/core` is
a development dependency there. The built-in kits call it through a shared
helper, `packages/react/react/test/kit/conformance.tsx`.

```tsx
// src/conformance.test.tsx
import {
  type ConformanceDriver,
  type ConformanceRow,
  type ConformanceScenario,
  tableConformanceTests,
} from "@adapttable/core/conformance";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { bulkActions } from "./bulk-actions";
import { cellNavigation } from "./cell-navigation";
import { type ColumnDef, DataTable } from "./index";

function columnsFor(
  scenario: ConformanceScenario
): ColumnDef<ConformanceRow>[] {
  return scenario.columns.map((column) => ({
    key: column.key,
    header: column.header,
    sortable: column.sortable,
    accessor: (row: ConformanceRow) => row[column.key],
  }));
}

const driver: ConformanceDriver = {
  name: "acme",
  mount: (scenario) =>
    render(
      <DataTable
        data={[...scenario.rows]}
        columns={columnsFor(scenario)}
        rowKey={(row) => row.id}
        tableLabel={scenario.tableLabel}
        dir={scenario.dir}
        forceMobile={scenario.mobile}
        defaults={
          scenario.pageSize === undefined
            ? undefined
            : { limit: scenario.pageSize }
        }
        labels={scenario.labels}
        features={[
          ...(scenario.selectable
            ? [
                bulkActions([
                  {
                    key: "archive",
                    label: "Archive",
                    onClick: () => undefined,
                  },
                ]),
              ]
            : []),
          ...(scenario.navigable ? [cellNavigation()] : []),
        ]}
      />
    ),
};

describe(`table conformance — ${driver.name}`, () => {
  for (const test of tableConformanceTests(driver, {
    expect,
    fireEvent,
    waitFor,
  })) {
    it(test.name, test.run);
  }
});
```

jsdom has no `matchMedia`; stub it with a non-matching implementation in the
test setup so the table renders its desktop layout.

A binding for another framework plugs in the same way. Its driver mounts the
binding's table component with that framework's test utilities — Vue Test
Utils' `mount` with `attachTo`, or Angular's `TestBed` — maps the scenario onto
the component's inputs, and returns the element it rendered into and a
function that unmounts it. The harness is the same: the runner's `expect` and
DOM Testing Library's `fireEvent` and `waitFor`, which dispatch real DOM events
whatever rendered the table. Nothing in the suite changes.

A queued mount can also return `ready: nextTick()` (Vue) or its framework's
render-completion promise. The suite awaits `ready` before its first DOM
assertion and always unmounts, including when readiness rejects. Synchronous
drivers can omit it. All thirteen Vue kits register the same shared cases over
their native components, plus LTR and RTL keyboard range checks.

Beyond the suite, the built-in adapters are held to parity by:

- per-package unit tests — Vitest, Testing Library and `vitest-axe` — that
  render the kit's `DataTable` (the accessibility suite, for example, over
  `useFrontendData` with `createMemoryAdapter()`) and assert behaviour and
  zero axe violations;
- `pnpm check:parts` (`scripts/check-parts-parity.mjs`), which fails when a
  part is named by some shell kits and not others, or when one of the seven
  contract parts is missing from a kit;
- `pnpm check:features`, which among its checks requires every published kit
  to expose the same feature subpaths and pass core's header props through
  whole;
- Playwright specs in the showcase — `e2e/aria-parity.spec.ts` compares the
  ARIA shape every built kit produces, and `e2e/kit-classnames.spec.ts` checks
  the computed look of the class-map kits.

## Notes

- `@adapttable/react/adapter` is aimed at adapter authors; its exports are
  listed under [the adapter contract](./api.md#the-adapter-contract) and
  [the builder tier](./api.md#the-builder-tier).
- Re-export the source builders and hooks (`useFrontendData`,
  `useServerData`, `useQuerySource`, `useTableUrlState`) and the common types
  from the kit's root, as the built-in adapters do, so an app imports from one
  package.
- Whether a feature draws kit UI, and which kit components it needs, is
  recorded once for every kit in
  [`scripts/feature-classification.json`](../scripts/feature-classification.json).
- Take visible text from the `labels` (`Required<TableLabels>`) or label
  props the chrome passes, rather than hard-coding it, so bundled locales and
  a caller's overrides reach the kit's controls.
