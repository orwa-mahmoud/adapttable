# @adapttable/antd

<!-- clips: react/antd tour -->

[![Ant Design data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/react/antd/tour-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/antd/)

<!-- /clips -->

**[📖 Documentation](https://adapttable.orwamahmoud.com/)** · **[🚀 Live demo](https://adapttable.orwamahmoud.com/react/demo/)** · **[Get started](https://adapttable.orwamahmoud.com/react/getting-started/)** · **[⚡ Try in StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/antd)**

The **Ant Design adapter** for [AdaptTable](https://github.com/orwa-mahmoud/adapttable) —
a batteries-included antd data table with sorting, filtering, URL-synced
state, selection + bulk actions, RTL, and dark mode. It drives antd's
high-level `<Table>` from the headless `@adapttable/core` engine, so you get
the antd look-and-feel wired to a shareable, server-or-client data source.

```bash
pnpm add @adapttable/antd @adapttable/core antd react react-dom
```

With npm, write `npm install` in place of `pnpm add`.

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## Quickstart

```tsx
import { DataTable, useFrontendData, type ColumnDef } from "@adapttable/antd";

interface Person {
  id: string;
  name: string;
  city: string;
}

const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true },
  { key: "city" },
];

export function People({ data }: { data: Person[] }) {
  const source = useFrontendData({ data, columns });
  return <DataTable source={source} columns={columns} rowKey={(r) => r.id} />;
}
```

Wrap your app in antd's `ConfigProvider` to control the theme (including
`theme.darkAlgorithm`) and `direction="rtl"`, as usual. Swap `useFrontendData`
for `useQuerySource` to drive the table from a server-paginated query — the
component doesn't change.

## Features

- **Automatic mobile cards** — a horizontally-scrollable `<Table>` on desktop becomes a `Card` + `Descriptions` list below the mobile breakpoint (same filters, search, selection and URL state); tune per column with `mobileLabel` / `hideOnMobile`, pin either layout with `forceMobile`. [See it flip live](https://adapttable.orwamahmoud.com/react/demo/mantine/mobile-cards/).
- **Client or server data** through one `TableSource` contract — same props either way.
- **Global search box** — debounced; matches each row's searchable text on client data and hands the term to the backend on a server tier. Turn it off with `searchable={false}`.
- **URL-synced** search / sort / filters / page — shareable, deep-linkable links.
- **Sorting** via native antd `<Table>` header sort carets.
- **Filtering** — a `Drawer` or `Popover` of filters plus removable `Tag` chips, with a filter count on the trigger. Nested AND/OR filter tree in the same panel.
- **Header filters** (`headerFilters()`) — a funnel in each filtered column's header opens the same field as the Filters panel, bound to the same state, URL params and chips.
- **Host-drawn controls** — `useFilter`, `useSort` and `useSearch` from `@adapttable/react/features` bind your page's own filter, sort and search controls to the table; a filter marked `external` leaves the built-in filter UI.
- **Custom layouts** (`views()`) — your own list or grid in place of the body, with keyboard navigation, an active row in the URL and windowing; the `cards` mode shows this kit's cards at every width.
- **Custom filter types** (`filterTypes([...])`) — register a `FilterTypeSpec` with its own widget, operators and predicate; it gets the form field, header funnel, URL params and chips.
- **Selection + bulk actions** using antd `Checkbox`es (with indeterminate select-all), composed with `bulkActions(...)`.
- **Row actions** with optional confirm, `isHidden` / `isDisabled` per row.
- **Row expansion** — inline detail panels via `rowDetail(...)`.
- **Nested tables** (`nestedTable(...)`) — a full `DataTable` with its own columns, sorting and paging inside an expanded row.
- **Inline cell editing** (`editing(handler)` + `editable` columns) — text, number and select
  editors; Enter commits, Escape cancels, Tab moves on. Omit the handler and no cell opens.
- **Row reordering** (`rowReorder(handler)`) — drag handle, Space-lift keyboard, dataset-relative indices.
- **Row pinning** (`rowPinning(...)`) — sticky top and bottom rows outside the virtual window.
- **Pinned summary rows** (`pinnedSummaryRows(...)`) — host-owned totals stuck outside sort, filter, grouping, pagination and selection, including on grouped and tree tables.
- **Row and column spanning** (`cellSpan(...)`) — one cell list per row; covered cells are omitted.
- **Full-width and separator rows** (`extraRows(...)`) — host-injected slots spliced in by `beforeRowId`.
- **Row styling and heights** (`rowAppearance(...)`) — conditional inline style and per-row height.
- **Keyboard cell navigation** (`cellNavigation()`) — one tab stop, arrow keys,
  ARIA grid semantics and screen-reader announcements. It is also the gate for
  cell-range selection, clipboard copy/paste of a range, and the fill handle.
- **Row grouping** (`grouping(...)` or `groupingPanel(...)`) — one column key or an ordered list to nest, with per-group aggregates.
- **Aggregation** — a footer `summaryRow`, group subtotals from `aggregatable` columns, and built-in or custom `aggregate()` operations; totals recompute from the filtered rows.
- **Pivot tables** — rows, columns and measures with subtotals, from the optional
  `@adapttable/core/pivot` entry.
- **Tree data** (`tree(...)`) — hierarchical rows with expand/collapse, on desktop and on cards.
- **Column management** — show/hide, reorder, pin (sticky) and resize, plus collapsible column groups.
- **Sparkline columns** (`@adapttable/react/sparkline`) — bar, line and area as inline SVG. The base bundle never pays for it.
- **PDF export and print layout** (`@adapttable/core/pdf`) — optional entry; `pdfWriter()` on `exportCsv`, `printTable` for the browser dialog.
- **Formula engine** (`@adapttable/core/formula`) — spreadsheet formulas over rows and aggregates; circular refs report `#CYCLE!`.
- **Feature composition** (`features={[rowReorder(fn)]}`) from `@adapttable/antd/row-reorder`-style subpaths — the import is the switch, and `standardFeatures()` on the `/preset` entry is the one-import path. Host plugins share the same `setup(host)` surface.
- **Saved views** — name a filter/sort/column arrangement and switch between them.
- **CSV export** (`exportCsv(...)`) — current page, the full filtered set, or the
  selected rows; choose the columns, or hand the whole thing to your backend.
- **XLSX export** (`@adapttable/core/xlsx`) — optional entry; `xlsxWriter()` on `exportCsv` writes a real `.xlsx` workbook with no extra dependency.
- **Command palette and context menus** (`commandPalette()`, `contextMenu()`) — Cmd/Ctrl+K opens a searchable list of table actions; right-click opens a menu for the header, row or cell.
- **View controls** — `densityChooser()`, `fullscreen()`, `print(...)`, `statusBar()`, `selectionStats()`, `sidePanel(...)` and `undoRedoButtons()`, each an opt-in toolbar control from its own subpath.
- **Virtualization** (`virtualize(...)`) — opt-in row/card windowing for very large lists.
- **Pagination** — antd `Pagination` with page-size changer, or infinite scroll (IntersectionObserver auto-load plus a "Load more" fallback).
- **SSR & server components** — renders with no DOM; the client boundary is already in the build, so it drops straight into the Next.js App Router. [Docs](https://adapttable.orwamahmoud.com/react/ssr-rsc/).
- **States** — antd `Skeleton` (honouring `skeletonRows`), `Alert` error with retry, and `Empty`.
- **RTL** via `dir`-aware logical column alignment; **dark mode** via antd's algorithm.
- **Customisation** — `slots` (skeleton, empty), `className`, `size`, `bordered`, injectable `confirm`, and the full headless escape hatch via `@adapttable/react`.

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/react/antd/#every-feature-recorded) plays a clip of every feature.

<!-- clips: react/antd filtering grouping editing columns pivot -->

**Filtering**: filter the rows, then remove the filter by its chip

[![Ant Design data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/react/antd/filtering-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/antd/filtering/)

**Grouping**: fold the groups and change their order

[![Ant Design data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/react/antd/grouping-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/antd/grouping/)

**Editing**: double-click a cell, change it, undo it

[![Ant Design data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/react/antd/editing-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/antd/editing/)

**Columns**: hide a column, show it again, drag another one wider

[![Ant Design data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/react/antd/columns-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/antd/columns/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![Ant Design data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/react/antd/pivot-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/antd/pivot/)

<!-- /clips -->

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/react/getting-started/) · [Live demo](https://adapttable.orwamahmoud.com/react/demo/) · [Comparison vs ag-Grid · MUI X · TanStack](https://adapttable.orwamahmoud.com/react/comparison/)

- **Data** — [client vs server tiers](https://adapttable.orwamahmoud.com/data-tiers/) · [pagination & infinite scroll](https://adapttable.orwamahmoud.com/react/pagination/) · [URL-synced state](https://adapttable.orwamahmoud.com/react/url-state/)
- **Interaction** — [filtering](https://adapttable.orwamahmoud.com/react/filtering/) · [sorting](https://adapttable.orwamahmoud.com/react/sorting/) · [selection & bulk actions](https://adapttable.orwamahmoud.com/react/selection/) · [row expansion](https://adapttable.orwamahmoud.com/react/row-expansion/) · [inline cell editing](https://adapttable.orwamahmoud.com/react/cell-editing/)
- **Columns** — [show/hide · reorder · pin · resize](https://adapttable.orwamahmoud.com/react/column-management/) · [row grouping & aggregates](https://adapttable.orwamahmoud.com/react/row-grouping/) · [CSV export](https://adapttable.orwamahmoud.com/react/customization/#export)
- **More** — [i18n & RTL](https://adapttable.orwamahmoud.com/react/i18n-rtl/) · [virtualization](https://adapttable.orwamahmoud.com/react/virtualization/) · [customization](https://adapttable.orwamahmoud.com/react/customization/) · [API](https://adapttable.orwamahmoud.com/react/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/)

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
