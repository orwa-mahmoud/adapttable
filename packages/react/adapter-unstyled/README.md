# @adapttable/unstyled

A complete data table with no styles of its own. It renders semantic HTML, and every
part has a `classNames` key and a `data-adapttable-part` name, for Tailwind or your
own CSS.

**[Live demo](https://adapttable.orwamahmoud.com/react/demo/tailwind/)** · **[Guide](https://adapttable.orwamahmoud.com/react/unstyled/)** · **[Try in StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/unstyled)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: react/tailwind tour -->

[![Tailwind data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/react/tailwind/tour-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/tailwind/)

<!-- /clips -->

```bash
pnpm add @adapttable/unstyled @adapttable/core
```

With npm, write `npm install` in place of `pnpm add`. Works with React 18 or 19.

## Quickstart

```tsx
import { DataTable, type ColumnDef } from "@adapttable/unstyled";
import { standardFeatures } from "@adapttable/unstyled/preset";

interface Person {
  id: string;
  name: string;
  team: string;
  budget: number;
}

const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true },
  { key: "team", filter: { type: "select", options: "auto" } },
  { key: "budget", sortable: true, filter: "numberRange" },
];

const features = standardFeatures<Person>({ filters: [] });

export function PeopleTable({ people }: { people: Person[] }) {
  return (
    <DataTable
      data={people}
      columns={columns}
      rowKey={(person) => person.id}
      features={features}
      classNames={{
        table: "w-full text-sm",
        headerCell: "px-3 py-2 text-start font-medium text-zinc-500",
        row: "border-b hover:bg-zinc-50 data-[selected]:bg-blue-50",
        cell: "px-3 py-2",
      }}
    />
  );
}
```

That is search, sorting, filters with removable chips, a column menu, resizing, CSV export, links that reopen the same view, and cards on a phone. `standardFeatures()` is that whole set in one import. To ship only what a table uses, [import its features one by one](https://adapttable.orwamahmoud.com/react/features/), such as `filters` from `@adapttable/unstyled/filters`.

Rows can also come [from a server](https://adapttable.orwamahmoud.com/data-tiers/): the columns and the features stay the same.

## Native HTML, your styles

- The markup is a semantic `<table>`, with native inputs, selects and checkboxes.
- Filters open in a popover or a drawer, with removable chips and a count on the button.
- Below the mobile breakpoint each row is a card.
- State is on the elements too: `data-selected`, `data-sorted`, `data-density`, `data-mobile`.
- Dark mode is whatever your CSS says.

## Styling hooks

Every node carries:

- `data-adapttable-part="…"` — `root`, `toolbar`, `search-field`,
  `search-icon`, `search`, `filters-button`, `filters-icon`, `column-menu`,
  `table`, `row`, `cell`, `header-cell`, `sort-button`, `chips`, `chip`,
  `bulk-bar`, `footer`, `empty`, `loading`, `error`, `card`, …
- `data-*` state — `data-selected` on selected rows/cards, `data-sorted`
  (`asc`/`desc`) on the active header, `data-mobile` on the root, and
  `data-density` (`comfortable`/`compact`) on the root. The adapter ships no
  density styles — drive spacing yourself, e.g.
  `[data-density="compact"] [data-adapttable-part="cell"] { padding: 4px 8px; }`.
- A per-part `className` from the `classNames` prop.

Target them with attribute selectors (`[data-adapttable-part="row"]`),
Tailwind data variants (`data-[selected]:bg-blue-50`), or class overrides.

The leading search/funnel glyphs render as inline `currentColor` SVGs in the
`search-icon` / `filters-icon` slots, so you can restyle or hide them via the
`searchIcon` / `filtersIcon` class names (or the matching `data-adapttable-part`
selectors). `SearchIcon` and `FiltersIcon` are also exported for reuse.

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/react/unstyled/#every-feature-recorded) plays a clip of every feature.

<!-- clips: react/tailwind grouping mobile-cards filtering editing columns pivot -->

**Grouping**: fold the groups and change their order

[![Tailwind data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/react/tailwind/grouping-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/tailwind/grouping/)

**Mobile cards**: rows become cards on a phone

[![Tailwind data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/react/tailwind/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/react/demo/tailwind/mobile-cards/)

**Filtering**: filter the rows, then remove the filter by its chip

[![Tailwind data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/react/tailwind/filtering-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/tailwind/filtering/)

**Editing**: double-click a cell, change it, undo it

[![Tailwind data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/react/tailwind/editing-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/tailwind/editing/)

**Columns**: hide a column, show it again, drag another one wider

[![Tailwind data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/react/tailwind/columns-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/tailwind/columns/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![Tailwind data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/react/tailwind/pivot-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/tailwind/pivot/)

<!-- /clips -->

**RTL**: the whole table mirrors for Arabic, not just the text

[![unstyled data table in Arabic: the columns, filters and menus mirror right to left](https://adapttable.orwamahmoud.com/media/adapters/unstyled/parts/rtl.gif)](https://adapttable.orwamahmoud.com/react/demo/tailwind/rtl/)

## Features

All of it is ready: import a feature from `@adapttable/unstyled/<name>`, add it to `features`, and it is drawn with this kit. `standardFeatures()` from `@adapttable/unstyled/preset` adds the usual set in one line.

- **AI assistant** (`tableAssistant()`): ask for a view or a change in plain words, with [approval before a write](https://adapttable.orwamahmoud.com/ai-integrations/).
- **Global search box** (`search()`): [one box over every column](https://adapttable.orwamahmoud.com/react/search/), kept in a shared link with `urlState()`.
- **Sorting** (`multiSort()`): [one column or several](https://adapttable.orwamahmoud.com/react/sorting/), from the headers.
- **Filtering** (`filters(...)`): [a drawer or a popover](https://adapttable.orwamahmoud.com/react/filtering/), with removable chips and a count on the button.
- **AND/OR filter tree**: [nested conditions](https://adapttable.orwamahmoud.com/react/filter-tree/) in the same panel.
- **Header filters** (`headerFilters()`): [a filter in each column header](https://adapttable.orwamahmoud.com/react/header-filters/).
- **Custom filter types** (`filterTypes([...])`): [your own widget, operators and predicate](https://adapttable.orwamahmoud.com/react/custom-filter-types/).
- **Selection and bulk actions** (`selection()`, `bulkActions(...)`): [select across pages](https://adapttable.orwamahmoud.com/react/selection/), then act on all of it.
- **Row actions** (`rowActions(...)`): [hidden, disabled or confirmed](https://adapttable.orwamahmoud.com/react/row-actions/) for each row.
- **Inline cell editing** (`editing(...)`): [text, number, select and date editors](https://adapttable.orwamahmoud.com/react/cell-editing/); Enter commits, Escape cancels, Tab moves on.
- **Row and batch editing** (`rowEditing(...)`, `batchEditing(...)`): a whole row as a form, or many edits saved together, with validation.
- **Undo and redo** (`editHistory()`, `undoRedoButtons()`): take back an edit, a paste or a fill.
- **Keyboard navigation** (`cellNavigation()`): [arrow keys, cell ranges, copy, paste and fill](https://adapttable.orwamahmoud.com/react/cell-navigation/), announced to screen readers.
- **Find in table** (`findInTable()`): jump from match to match.
- **Row grouping** (`grouping(...)`, `groupingPanel(...)`): [one column or several](https://adapttable.orwamahmoud.com/react/row-grouping/), with a panel to drag columns into.
- **Aggregation**: [sum, average, min, max, count or your own](https://adapttable.orwamahmoud.com/react/aggregation/), for each group and the footer.
- **Pivot tables** (`pivot(...)`): [rows, columns and measures](https://adapttable.orwamahmoud.com/react/pivot/), with subtotals and a panel to arrange them.
- **Formula engine**: [spreadsheet formulas](https://adapttable.orwamahmoud.com/react/formulas/) over rows and aggregates.
- **Tree data** (`tree(...)`): [hierarchical rows](https://adapttable.orwamahmoud.com/react/tree-data/) on a desktop and on cards.
- **Column management** (`columnMenu()`, `resizableColumns()`): [show, hide, reorder, pin and resize](https://adapttable.orwamahmoud.com/react/column-management/).
- **Column groups** (`columnGroups(...)`): [nested headers](https://adapttable.orwamahmoud.com/react/column-groups/) that collapse to a summary.
- **Sparkline columns**: [bar, line and area charts](https://adapttable.orwamahmoud.com/react/sparkline/) inside a cell.
- **Row expansion** (`rowDetail(...)`): [details under a row](https://adapttable.orwamahmoud.com/react/row-expansion/), opened in place.
- **Nested tables** (`nestedTable(...)`): [a full table inside a row](https://adapttable.orwamahmoud.com/react/nested-tables/).
- **Row reordering** (`rowReorder(...)`): [drag a row, or move it with the keyboard](https://adapttable.orwamahmoud.com/react/row-reordering/).
- **Row pinning** (`rowPinning(...)`): [rows that stay](https://adapttable.orwamahmoud.com/react/row-pinning/) at the top or the bottom.
- **Pinned summary rows** (`pinnedSummaryRows(...)`): [totals](https://adapttable.orwamahmoud.com/react/pinned-summary-rows/) that stay in view.
- **Row and column spanning** (`cellSpan(...)`): [merged cells](https://adapttable.orwamahmoud.com/react/row-spanning/) in both directions.
- **Full-width and separator rows** (`extraRows(...)`): [your own content](https://adapttable.orwamahmoud.com/react/full-width-rows/) between the rows.
- **Row styling and heights** (`rowAppearance(...)`): [a style and a height](https://adapttable.orwamahmoud.com/react/row-styling/) for each row.
- **Automatic mobile cards** (`cards()`): [rows become cards on a phone](https://adapttable.orwamahmoud.com/react/mobile/), with the same filters, selection and editing.
- **Client or server data**: [rows in memory or from your backend](https://adapttable.orwamahmoud.com/react/pagination/), and the columns stay the same.
- **Pagination**: [numbered pages or infinite scroll](https://adapttable.orwamahmoud.com/react/pagination/), by offset or by cursor.
- **Live updates**: [row patches over a WebSocket or server-sent events](https://adapttable.orwamahmoud.com/react/realtime/), with the changed cells marked.
- **Virtualization** (`virtualize(...)`): [only the rows on screen](https://adapttable.orwamahmoud.com/react/virtualization/). A long plain list does it by itself.
- **URL-synced state** (`urlState()`): [search, sort, filters and page in the address](https://adapttable.orwamahmoud.com/react/url-state/), so a link reopens the same view.
- **Saved views** (`savedViews(...)`): [name a view and come back to it](https://adapttable.orwamahmoud.com/react/saved-views/).
- **CSV and XLSX export** (`exportCsv(...)`): [the page, the filtered rows or the selection](https://adapttable.orwamahmoud.com/react/exporting/), as CSV or a real [`.xlsx` workbook](https://adapttable.orwamahmoud.com/react/export-xlsx/).
- **PDF export and print layout** (`print(...)`): [a PDF file or a clean printed page](https://adapttable.orwamahmoud.com/react/export-pdf/).
- **Command palette and context menus** (`commandPalette()`, `contextMenu()`): [Cmd/Ctrl+K](https://adapttable.orwamahmoud.com/react/command-palette/) for every action, and a right-click menu.
- **View controls** (`densityChooser()`, `fullscreen()`, `statusBar()`, `selectionStats()`, `sidePanel(...)`): [the toolbar your readers need](https://adapttable.orwamahmoud.com/react/toolbar-and-view-controls/).
- **Host-drawn controls**: [your page's own filter, sort and search inputs](https://adapttable.orwamahmoud.com/react/host-controls/), bound to the table.
- **Custom layouts**: [your own list or grid](https://adapttable.orwamahmoud.com/react/custom-layouts/) in place of the table body.
- **Languages and RTL**: [20 locales](https://adapttable.orwamahmoud.com/react/i18n-rtl/), and the whole table mirrors with `dir`.
- **Dark mode**: follows your own CSS.
- **Accessibility**: [accessible markup](https://adapttable.orwamahmoud.com/react/accessibility/), audited with axe.
- **Loading, empty and error states**: ready-made, or [your own](https://adapttable.orwamahmoud.com/react/customization/).
- **Server rendering**: it renders with no DOM and works with [server components](https://adapttable.orwamahmoud.com/react/ssr-rsc/) in the Next.js App Router.
- **Feature composition**: [your own plugin](https://adapttable.orwamahmoud.com/react/features/) is the same kind of object as a built-in feature.

## Empty and loading states

Replace the empty state or the first-load skeleton with `slots`:

```tsx
<DataTable
  data={people}
  columns={columns}
  rowKey={(person) => person.id}
  slots={{ empty: <MyEmpty />, skeleton: <MySkeleton /> }}
/>
```

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/react/getting-started/) · [Customization](https://adapttable.orwamahmoud.com/react/customization/) · [API](https://adapttable.orwamahmoud.com/react/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/) · [Comparison with AG Grid, MUI X and TanStack Table](https://adapttable.orwamahmoud.com/react/comparison/)

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
