# React table filtering — multi-condition, chips, operators & URL-synced

▶ **Try it live:** [open a Mantine starter in StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/mantine?file=src%2FApp.tsx) — the starter's column filters are already wired in `src/App.tsx` (`filter` on each column + `filters([])`), with chips and URL state; edit it in the browser, no install. [Other UI kits →](./getting-started.md#try-it-in-stackblitz)

Declare a filter once and AdaptTable derives everything from it: the
kit-native widget, the `f_<key>` URL param, the removable chip, and (on
frontend data) the row predicate — no wiring. Nested AND/OR groups are
the [advanced filter tree](./filter-tree.md).

## Example

```tsx
// Needs your kit's provider once at the root (e.g. <MantineProvider>).
import { DataTable } from "@adapttable/mantine"; // or mui, chakra, antd, radix, shadcn, unstyled
import { filters } from "@adapttable/mantine/filters";

interface Person {
  id: string;
  name: string;
  department: { name: string };
  status: string;
  salary: number;
  hiredAt: string; // ISO date
}

const data: Person[] = [
  {
    id: "1",
    name: "Amira Haddad",
    department: { name: "Engineering" },
    status: "active",
    salary: 98000,
    hiredAt: "2021-03-15",
  },
  {
    id: "2",
    name: "Jonas Weber",
    department: { name: "Design" },
    status: "onleave",
    salary: 76000,
    hiredAt: "2019-11-02",
  },
  {
    id: "3",
    name: "Priya Nair",
    department: { name: "Engineering" },
    status: "active",
    salary: 112000,
    hiredAt: "2023-06-20",
  },
  {
    id: "4",
    name: "Sam Ortiz",
    department: { name: "Sales" },
    status: "left",
    salary: 64000,
    hiredAt: "2018-01-09",
  },
  {
    id: "5",
    name: "Lena Park",
    department: { name: "Design" },
    status: "active",
    salary: 89000,
    hiredAt: "2022-09-12",
  },
];

export function PeopleTable() {
  return (
    <DataTable
      data={data}
      rowKey={(r) => r.id}
      columns={[
        { key: "name", filter: "text", sortable: true },
        // "auto" derives the choices from the data (frontend tier).
        {
          key: "department.name",
          header: "Department",
          filter: { type: "select", options: "auto" },
        },
        // Async options — usually `async () => (await fetch("/api/statuses")).json()`.
        {
          key: "status",
          filter: {
            type: "multiSelect",
            options: async () => [
              { value: "active", label: "Active" },
              { value: "onleave", label: "On leave" },
              { value: "left", label: "Left" },
            ],
          },
        },
        { key: "salary", filter: "numberRange", sortable: true },
        { key: "hiredAt", filter: "dateRange" },
      ]}
      features={[
        filters<Person>(
          [
            {
              key: "tenure",
              type: "numberRange",
              label: "Tenure (years)",
              getValue: (r) =>
                (Date.now() - new Date(r.hiredAt).getTime()) / 31_557_600_000,
            },
          ],
          { mode: "popover" }
        ), // the default; "drawer" or "header" — one mode, never stacked
      ]}
    />
  );
}
```

Import `filters` from `@adapttable/<kit>/filters` — the import is the switch.
Column `filter` declarations still need that feature: pass `filters([])` when
every filter lives on a column, or pass standalone defs as above. See
[feature composition](./features.md).

## How it works

- Two declaration sites, merged column-first: the column `filter` shorthand
  (a bare type like `"dateRange"`, or a definition without `key`/`label` —
  both inherited from the column) and standalone entries passed to
  `filters([…])` for filters with no column. On a key collision the standalone
  definition wins and a development warning points at the duplicate.
- Seven built-in types (`FILTER_TYPES`): `text`, `select` (equals),
  `multiSelect` (wrapping multi-value chips),
  `checklist` (Excel-style distinct values with search, select-all and
  counts — from `source.facets` when present, otherwise
  `source.allFilteredRows`; a server page that omits both does not offer
  the widget), `boolean` (any / true / false — never a checkbox),
  `dateRange`, `numberRange`.
- Widgets are operator-first. Text offers equals / not equals / contains /
  not contains / starts with / ends with / empty / not empty. Numbers offer
  `=` `≠` `>` `≥` `<` `≤` between / in / not in. Dates offer before / after /
  on / on-or-after / on-or-before / between / relative / empty. The operator token is
  stored as `f_<key>Op` (readable, stable across releases) beside the value
  keys (`f_name`, `f_salaryMin`/`f_salaryMax`, `f_hiredAtFrom`/`f_hiredAtTo`).
  Links written before `Op` existed still work: text defaults to contains,
  and a Min/Max pair still infers at-least / at-most / between.
- `select`/`multiSelect` options come from a static `{ value, label }[]`,
  `"auto"` (distinct values derived from the frontend dataset, sorted,
  capped at `AUTO_OPTIONS_LIMIT` = 50, the same number as
  `FILTER_AI_OPTIONS_LIMIT`), or an async loader — one shared fetch
  serves both the form and the chip labels, and active chips re-label from
  raw values once it resolves.
- A definition's `key` doubles as the row's dot path for the client-side
  predicate (`"department.name"` reaches nested values); `getValue` overrides
  it for computed values.
- Active filters render as removable chips with a clear-all that resets every
  filter (and the page) while search and sort survive; `onClearFilters` is
  notified after the table clears them — supply `source.clearExtras` to replace
  the clear itself.

## Options

`FilterDef` (entries of `filters`, and the column `filter` object minus
`key`/`label`):

| Prop          | Type                                                        | Default               | Description                                                                                                                                                                                                                                                     |
| ------------- | ----------------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `key`         | `string`                                                    | —                     | State key and `f_<key>` URL param. Doubles as the row's dot path unless `getValue` overrides it.                                                                                                                                                                |
| `type`        | `string`                                                    | —                     | Built-in `FilterType` or a custom type registered on `filterTypes`.                                                                                                                                                                                             |
| `label`       | `string`                                                    | humanized `key`       | Widget and chip label (`hiredAt` → "Hired At").                                                                                                                                                                                                                 |
| `options`     | `FilterOption[] \| "auto" \| () => Promise<FilterOption[]>` | —                     | Choices for `select` / `multiSelect`.                                                                                                                                                                                                                           |
| `getValue`    | `(row) => unknown`                                          | reads `key` as a path | Row-value extractor for the client-side predicate.                                                                                                                                                                                                              |
| `placeholder` | `string`                                                    | —                     | Placeholder for text-like inputs.                                                                                                                                                                                                                               |
| `column`      | `string`                                                    | `key`                 | Column whose header filter shows this widget.                                                                                                                                                                                                                   |
| `external`    | `boolean`                                                   | `false`               | Leave the filter out of the table's own filter UI, to draw it yourself with `useFilter`.                                                                                                                                                                        |
| `ai`          | `false \| FilterAiOptions`                                  | visible, options ≤ 50 | Assistant catalog. `false` hides the filter. `{ options: false }` keeps it and omits values. A number sends values only when the static list is that long or shorter (`FILTER_AI_OPTIONS_LIMIT`). `"auto"` and async loaders are never fetched into the prompt. |

| Factory / prop                     | Type                                | Default     | Description                                                                                                                                                                                          |
| ---------------------------------- | ----------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `filters([…])`                     | `FilterDef[] \| ReactNode`          | —           | Declarative array → the adapter builds the form; JSX → you draw it (escape hatch). Use `filters([])` when every filter is on a column.                                                               |
| `filters(defs, { mode })`          | `"popover" \| "drawer" \| "header"` | `"popover"` | One container. Popover: anchored card, no backdrop. Drawer: panel + backdrop. Header: the per-column funnel from `headerFilters()`, which alone already selects header mode.                         |
| `onClearFilters`                   | `() => void`                        | —           | Notification after the table clears the filters (drawer, chip strip, no-results action).                                                                                                             |
| `filters(defs, { filterLabels })`  | `Record<string, ChipLabelResolver>` | derived     | Per-key chip label resolvers. Derived automatically by declarative filters; needed only for JSX filters (or to override a derived label).                                                            |
| `filters(defs, { extraChips })`    | `ActiveFilterChip[]`                | —           | Extra chips driven by non-URL state, merged with the derived chips.                                                                                                                                  |
| `headerFilters({ closeOnSelect })` | `boolean`                           | `false`     | Close a header-filter overlay after a finished single-control write (select/boolean, or a valueless operator). Off by default.                                                                       |
| `filters(defs, { fields })`        | `boolean`                           | `true`      | Mount the per-field form inside Filters; `false` leaves only the AND/OR tree. With `headerFilters()` the fields leave the panel while the table draws header cells, and `true` keeps them there too. |
| `filterTypes([…])`                 | `FilterTypeSpec[]`                  | built-ins   | Factory from `@adapttable/<kit>/filters`; extra or replacement filter types merged onto `defaultFilterRegistry`. Same `type` replaces.                                                               |
| `headerFilters()`                  | factory                             | off         | Factory from `@adapttable/<kit>/header-filters`; per-column header filter funnel. Composing it selects header mode. Desktop only. Never stacked with the popover or drawer.                          |

## Draw only the widgets you use

`filters` draws every built-in widget, because filter types are data the
table reads at runtime. When a table only ever shows some of them, compose
`filtersWith` from the same entry with those widgets, and the rest stay out of
the bundle:

```tsx
import {
  filtersWith,
  rangeFilterWidget,
  textFilterWidget,
} from "@adapttable/mui/filters";

const filters = filtersWith([textFilterWidget, rangeFilterWidget]);

const features = [
  filters<Person>([
    { key: "name", type: "text" },
    { key: "salary", type: "numberRange" },
  ]),
];
// <DataTable data={people} columns={columns} rowKey={(row) => row.id} features={features} />
```

Every kit's filters entry exports `filtersWith` and the six widgets:
`textFilterWidget`, `booleanFilterWidget`, `selectFilterWidget`,
`multiSelectFilterWidget`, `checklistFilterWidget` and `rangeFilterWidget`
(both `dateRange` and `numberRange`). A filter whose widget was not composed
throws when its field draws, naming the filter and the widget to add. A type
registered with its own `render` draws that, whatever was composed. Measured
2026-12-24 on Unstyled, a table with text filters only is 5.1 KiB (min+gzip)
lighter than one with every widget.

`filtersDeclared(widgets, specs)` builds the engine from the specs you pass
and nothing else. `filters` and `filtersWith` keep the engines they already
use. Vue and Angular keep the complete registry on both. React unstyled
`filtersWith` already follows the specs carried on the widgets you pass; the
other React kits' `filtersWith` stays on the complete engine.
`filtersDeclared` is the named opt-in on every kit.

```tsx
import { textFilterSpecs } from "@adapttable/react/adapter";
import {
  filtersDeclared,
  textFilterWidget,
} from "@adapttable/unstyled/filters";

const filters = filtersDeclared([textFilterWidget], textFilterSpecs());
```

Vue imports `textFilterSpecs`, `rangeFilterSpecs` and
`filterEngineForDeclared` from `@adapttable/vue/adapter`, and `filtersOn`
from the same entry builds the feature on that engine. Angular
imports the same spec lists, `filterEngineForDeclared` and `coreFiltersOn`
from `@adapttable/angular/adapter`. React kits read `textFilterSpecs` from
`@adapttable/react/adapter`, which also exports `filterEngineForDeclared`.

A spec with no `render` whose widget kind none of the composed widgets draw
throws when `filtersDeclared` is called, naming the type and the kind. A
filter whose type is missing from `specs` warns once, matches every row,
draws no field and shows no chip. Specs carried on a widget are not added.
A spec that supplies its own `render` does not need a matching widget. Host
`filterTypes` still layer on top.

A widget is a `FilterWidget`: the `kinds` it draws and the component that
draws them, which receives `FilterWidgetProps` (`def`, `source`, `labels`).
A kit hands its own extras to every field as well, such as an accent color or
its class overrides, and a widget that draws them reads them from its props.
Adapter authors draw one field
with `FilterWidgetField` (`FilterWidgetFieldProps`: `field`, `registry`,
`widgets`) from `@adapttable/react/adapter`; it runs a registered `render`
first, then the widget composed for the kind, through core's
`filterWidgetFor` over a `FilterWidgetOf<TRender>` list.

## Headless filter primitives

The pieces behind the auto-built forms are exported for custom filter UIs:

- **Count filters** (the numeric operator + value pair, committed stable in
  [Versioning & stability](./versioning.md)): `COUNT_OPERATORS` is the operator
  list and `COUNT_OPERATOR_SYMBOL` the display symbol per `CountOperator`;
  `CountFilterState` is the widget state; `countFilterExtra` /
  `countFilterStateFromExtra` convert state to and from the filter bag;
  `isCountFilterComplete`, `clearCountFilterExtra`,
  `sanitizeCountFilterParams` and `countFilterChipLabel` handle validation,
  reset, outgoing params, and the chip text.
- **Operators**: `TEXT_OPS` / `NUMBER_OPS` / `DATE_OPS` are the stable URL
  tokens (`FilterOp`, `TextOp`, `NumberOp`, `DateOp`). `filterOpKey` /
  `FILTER_OP_SUFFIX` name the `f_<key>Op` slot; `parseTextOp` /
  `parseNumberOp` / `parseDateOp` / `readFilterOp` read it;
  `isValuelessFilterOp` / `isListFilterOp` / `isBetweenFilterOp` classify
  operand shape. `TEXT_OP_LABEL_KEYS` /
  `NUMBER_OP_LABEL_KEYS` / `DATE_OP_LABEL_KEYS` map each token to a
  `TableLabels` key. `formatFilterChip` / `filterOpLabel` / `isEmptyRowValue`
  / `parseListOperand` / `parseNumberList` / `isFilterOpKey` are the
  helpers. `useTextFilterWidget` returns a `TextFieldWidget`. Relative
  windows: `RELATIVE_NAMED` / `RELATIVE_PRESETS` /
  `RELATIVE_PRESET_LABEL_KEYS` / `RelativeDateToken` / `RelativeDateRange` /
  `RelativePreset` / `parseRelativeToken` / `isRelativeDateToken` /
  `countedRelativeToken` / `splitRelativeToken` / `joinRelativeToken` /
  `relativeTokenLabel` / `resolveRelativeRange`. AND/OR groups:
  `FILTER_TREE_PARAM` / `FILTER_TREE_VERSION` / `parseFilterTree` /
  `serializeFilterTree` / `isActiveFilterTree` / `evaluateFilterTree` /
  `conditionToExtra` over a `QueryFilterGroup` of `QueryCondition`s
  (`isFilterGroup` narrows a child). Each adapter's `FilterTreeBuilder`
  sits at the top of the Filters form when `source.setFilterTree` is
  set; `toolbarShowsFilters` keeps the toolbar button in header mode
  for that tree. The engine stores `ft=1.{…}` and evaluates the tree
  on the frontend tier (ANDed with the flat extra bag). `useTableData`
  wires `evaluateFilterTree` itself; a host that calls `useFrontendData`
  directly passes `filterTreeFn` over the same defs as `filterFn`. A
  server that declares `supports.filterTree` receives the same tree on
  `query.filterTree`. Tree leaves become chips via `useFilterTreeChips`;
  Clear all drops `ft`. See [filter-tree](./filter-tree.md).
- **Facet counts**: `computeFilterFacets` / `rowsExcludingFilter` /
  `FacetMap` / `FacetCounts` count what selecting a value _would_ keep —
  the filtered set with that facet's own filter removed. Frontend
  `useTableData` computes them from `allSearchedRows` (after search,
  before extras). A server that declares `supports.facets` receives
  `query.facets` (checklist keys) and returns the same map on the page;
  `useQuerySource` / `useServerData` surface it as `source.facets`.
  `useChecklistFilter` prefers that map over `allFilteredRows`.
- **Type registry**: `FilterTypeSpec` is one type — widget kind, operators,
  predicate, chips, tree projection, optional `render`. Built-ins
  (`builtInFilterSpecs` / `defaultFilterRegistry`) are the first
  consumers; `filterTypes([…])` (from `@adapttable/<kit>/filters`) merges extras via
  `resolveFilterRegistry` / `createFilterRegistry`. A custom type registers
  through `TableFeatureHost.registerFilterType` / `extendFilterType` in
  `feature.setup(host)`, or `features={[filterTypes(specs)]}`. `filterWidgetKind` / `filterTypeOps` /
  `filterTypeDefaultOp` / `filterTypeSpec` / `renderRegisteredFilter`
  look a spec up. A custom type with `widget: "text"` draws the text
  widget; `host.extendFilterType("text", { ops })` in a feature's `setup` adds
  operators to the AND/OR builder for that type; the field widgets keep their
  own operator menus. See [custom filter types](./custom-filter-types.md). `urlArray` persists a custom type's value as a
  comma-separated array in the URL; `urlNumberKeys` persists its range bounds
  as numbers.
  `emptyFilterRegistry` seeds a registry from scratch.
  `FilterTypeRegistry` / `FilterWidgetKind` / `FilterWidgetRenderProps`
  are the types.
- **Header filters**: compose `headerFilters()` and each filterable column
  header gains a funnel that opens that column's field; composing it selects
  header mode on its own and hides the toolbar Filters button beside the header
  cells unless the AND/OR tree needs it (`resolveFilterMode` /
  `FilterChromeMode`). Cards have no header cells, so the button stays and the
  panel holds the fields. When no row matches, the header and its open filter
  stay, with the empty view in the place of the rows. See
  [header filters](./header-filters.md). `FilterHeaderRow` /
  `FilterHeaderControl` over `FilterHeaderChrome` / `FilterHeaderControlChrome`
  are the building blocks for a custom header. Helpers `filterDefForColumn`
  (`@adapttable/react/adapter`) and `headerFilterStickTop` (`@adapttable/react`). A def whose bag key
  differs from the column key sets `column` (`key: "name"` under
  `column: "person"`). Checklist / multiSelect open a closed menu of
  checkboxes, not a native `<select multiple>`. The funnel overlay stays open
  while you fill a multi-input field; nested kit dropdowns are not treated as
  outside clicks. Pass `headerFilters({ closeOnSelect: true })` to dismiss after a finished
  single-control write (`useHeaderFilterOverlay` /
  `bindHeaderFilterDismiss` / `headerFilterFieldIsComplete` /
  `usePointerDismiss` / `HeaderFilterSessionProps` /
  `HeaderFilterOpenProvider` / `HeaderFilterOpenContext` /
  `HeaderFilterOpenHost`).
- **Range widgets**: `useRangeFilterWidget` is the kit-agnostic logic behind
  `numberRange` / `dateRange` fields — it returns a `RangeWidgetState` whose
  `RangeFieldWidget` entries carry the visible bounds, the active
  `RangeOp`, and a `RangeOpArity` (`none` / `one` / `two` / `list`);
  `RANGE_SUFFIXES` names the persisted key pair per type (`Min` / `Max` for
  `numberRange`, `From` / `To` for `dateRange`),
  `RANGE_OPS` is the historical four-operator set (`eq` / `gte` / `lte` /
  `between`), and `RANGE_OP_LABEL_KEYS` / `RangeOpLabelKeys` map each
  operator to its `TableLabels` key. `writeRangeFilter` persists the pair
  plus `f_<key>Op`.
- **Definitions and state**: `filterStateKeys` lists the state keys a
  definition reads and writes; `scalarFilterText` renders a scalar filter
  value as input text; `listFilterValues` normalizes a multi-select value
  list; `isDeclarativeFilters` narrows a `filters(…)` argument to its array form;
  `FilterFormSource` is the minimal source shape a filter form needs;
  `ResolvedFilterOptions` is the loaded state of a `filter`'s options
  (including `options: "auto"`); `FilterRuntime` is everything the engine
  derives from the resolved definitions (defs, chip labels, URL keys,
  predicate).
- **Search** ([page](./search.md)): `defaultSearchText` is the default searchable-text projector —
  it flattens a row's own values into the string the search box matches
  against. Replace it per source with `getSearchText`:

  ```tsx
  const source = useFrontendData({
    data: people,
    columns,
    // search the full name and the city, and nothing else
    getSearchText: (row) => `${row.firstName} ${row.lastName} ${row.city}`,
  });
  ```

  It is one projector for the whole row, not a per-column setting: search
  asks "does this row match?", so the row is what gets projected. Include a
  computed value here to make it searchable, or leave a field out to exclude
  it — an id column nobody searches by, say.

## Notes

- `"auto"` needs the full dataset, so it only works on the frontend tier
  (`data`). With a `source` it dev-warns
  and resolves to no options — pass an array or an async loader instead.
- The `dateRange` upper bound is inclusive end-of-day: "On or before
  2026-01-31" keeps that day's rows.
- Relative date filters (`DATE_OPS` token `relative`) store a **token**
  (`today`, `yesterday`, `tomorrow`, `thisWeek`, `thisMonth`,
  `previousMonth`, `last:N`, `next:N`) in `${key}From` plus
  `f_<key>Op=relative`. The URL and Saved Views never hold a resolved
  calendar day — a shared "last 7 days" link stays the last 7 days
  tomorrow. `resolveRelativeRange` is the only resolver; the frontend
  predicate and a server query both call it so they agree. Weeks are ISO
  (Monday–Sunday, local time).
- `Equal` writes the same value to both range keys; clearing a field clears
  its key, so half-filled widgets never leak stale bounds.
- Async loaders run once (the promise is cached); until they resolve, chips
  label with the raw value. A failed load yields no options, and the filter
  says so in the words of `labels.errorMessage`, in the panel and in the header
  (part `filter-options-error`). The reason goes to the development log.
- Passing JSX to `filters(…)` switches off every derivation — your controls
  update table state themselves (live by default), and you supply
  `filterLabels` / `extraChips` in its options for the chips.
- Changing any filter resets the page to 1. `multiSelect` URL values are
  comma-separated with each entry encoded, so values containing commas
  round-trip safely. With `urlKey="left"`, params become `left.f_status`, ….

To draw a filter in your page's own controls instead, mark it `external` and
bind it with `useFilter` — see [host-drawn controls](./host-controls.md).

See it live in the [demo](https://adapttable.orwamahmoud.com/react/demo/).
