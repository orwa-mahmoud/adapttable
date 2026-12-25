# @adapttable/base-ui

A data table on Base UI's unstyled components: `Popover`, `Drawer`, `Select`,
`Checkbox`, `Input` and `Tooltip`. It adds a small neutral stylesheet by itself,
and every part has a name you can restyle.

**[Live demo](https://adapttable.orwamahmoud.com/react/demo/base-ui/)** · **[Guide](https://adapttable.orwamahmoud.com/react/base-ui/)** · **[Try in StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/base-ui)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: react/base-ui tour -->

[![Base UI data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/react/base-ui/tour-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/base-ui/)

<!-- /clips -->

```bash
pnpm add @adapttable/base-ui @adapttable/core @base-ui/react
```

With npm, write `npm install` in place of `pnpm add`. Works with [Base UI](https://base-ui.com/) 1.6 or newer, and React 18 or 19.

## Quickstart

```tsx
import { DataTable, type ColumnDef } from "@adapttable/base-ui";
import { standardFeatures } from "@adapttable/base-ui/preset";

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
    />
  );
}
```

That is search, sorting, filters with removable chips, a column menu, resizing, CSV export, links that reopen the same view, and cards on a phone. `standardFeatures()` is that whole set in one import. To ship only what a table uses, [import its features one by one](https://adapttable.orwamahmoud.com/react/features/), such as `filters` from `@adapttable/base-ui/filters`.

There is no provider and no stylesheet to add. An app that loads its CSS from files can import the same rules from `@adapttable/base-ui/styles.css`.

Rows can also come [from a server](https://adapttable.orwamahmoud.com/data-tiers/): the columns and the features stay the same.

## Base UI components throughout

- Filters open in a `Popover` or a `Drawer`, with removable chips and a count on the button.
- Selection uses `Checkbox`, and choices use `Select`.
- Below the mobile breakpoint each row is a card.
- Dark mode follows your theme tokens.
- Every part has a `data-adapttable-part` name; `slots`, `classNames`, `accentColor` and `size` change single parts.

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/react/base-ui/#every-feature-recorded) plays a clip of every feature.

<!-- clips: react/base-ui columns mobile-cards filtering editing grouping pivot accessibility -->

**Columns**: hide a column, show it again, drag another one wider

[![Base UI data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/react/base-ui/columns-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/base-ui/columns/)

**Mobile cards**: rows become cards on a phone

[![Base UI data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/react/base-ui/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/react/demo/base-ui/mobile-cards/)

**Filtering**: filter the rows, then remove the filter by its chip

[![Base UI data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/react/base-ui/filtering-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/base-ui/filtering/)

**Editing**: double-click a cell, change it, undo it

[![Base UI data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/react/base-ui/editing-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/base-ui/editing/)

**Grouping**: fold the groups and change their order

[![Base UI data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/react/base-ui/grouping-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/base-ui/grouping/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![Base UI data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/react/base-ui/pivot-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/base-ui/pivot/)

**Accessibility**: move through the cells with the arrow keys

[![Base UI data table: the focus walks the cells while the page lists each screen reader announcement](https://adapttable-media.orwamahmoud.com/react/base-ui/accessibility-v2.gif)](https://adapttable.orwamahmoud.com/react/demo/base-ui/accessibility/)

<!-- /clips -->

## Features

Everything below is optional except the table itself: each feature is an import and one entry in `features`.

- **Search, sorting and filtering.** A global search box, multi-column sorting, and a filter panel or drawer with removable chips. [Header filters](https://adapttable.orwamahmoud.com/react/header-filters/), a nested [AND/OR filter tree](https://adapttable.orwamahmoud.com/react/filter-tree/) and [custom filter types](https://adapttable.orwamahmoud.com/react/custom-filter-types/) use the same state.
- **Selection and row actions.** [Bulk actions](https://adapttable.orwamahmoud.com/react/selection/) over the selected rows, and [row actions](https://adapttable.orwamahmoud.com/react/row-actions/) with a confirmation, hidden or disabled per row.
- **Editing.** [Inline cell editing](https://adapttable.orwamahmoud.com/react/cell-editing/) with text, number, select and date editors, whole-row and batch editing, validation, undo and redo. Your handler saves the change.
- **Keyboard navigation.** [Arrow keys, ranges, copy, paste and fill](https://adapttable.orwamahmoud.com/react/cell-navigation/), with ARIA grid semantics and screen-reader announcements.
- **Grouping and totals.** [Row grouping](https://adapttable.orwamahmoud.com/react/row-grouping/) by one column or several, with [aggregation](https://adapttable.orwamahmoud.com/react/aggregation/) for each group and for the footer.
- **Pivot tables and formulas.** [Pivot tables](https://adapttable.orwamahmoud.com/react/pivot/) with subtotals, a [spreadsheet formula engine](https://adapttable.orwamahmoud.com/react/formulas/) and [sparkline columns](https://adapttable.orwamahmoud.com/react/sparkline/).
- **Column management.** [Show, hide, reorder, pin and resize](https://adapttable.orwamahmoud.com/react/column-management/), plus collapsible [column groups](https://adapttable.orwamahmoud.com/react/column-groups/).
- **Rows your way.** [Row expansion](https://adapttable.orwamahmoud.com/react/row-expansion/), [nested tables](https://adapttable.orwamahmoud.com/react/nested-tables/), [tree data](https://adapttable.orwamahmoud.com/react/tree-data/), [row reordering](https://adapttable.orwamahmoud.com/react/row-reordering/), [row pinning](https://adapttable.orwamahmoud.com/react/row-pinning/), [pinned summary rows](https://adapttable.orwamahmoud.com/react/pinned-summary-rows/), [row and column spanning](https://adapttable.orwamahmoud.com/react/row-spanning/), [full-width rows](https://adapttable.orwamahmoud.com/react/full-width-rows/) and [row styling](https://adapttable.orwamahmoud.com/react/row-styling/).
- **Saved links and saved views.** The [address](https://adapttable.orwamahmoud.com/react/url-state/) holds the search, filters, sort and page, so a link reopens the same view. [Saved views](https://adapttable.orwamahmoud.com/react/saved-views/) keep the ones you name.
- **Automatic mobile cards.** Rows become [cards on a phone](https://adapttable.orwamahmoud.com/react/mobile/), with the same filters, selection and editing.
- **Client or server data.** Rows in memory or from [your backend](https://adapttable.orwamahmoud.com/react/pagination/), with pagination or infinite scroll. The columns stay the same.
- **Virtualization.** A long plain list draws only the rows on screen by itself; [`virtualize()`](https://adapttable.orwamahmoud.com/react/virtualization/) does the same for grouped, tree and wide tables.
- **Export and print.** [CSV](https://adapttable.orwamahmoud.com/react/exporting/) and [XLSX](https://adapttable.orwamahmoud.com/react/export-xlsx/) files, [PDF export](https://adapttable.orwamahmoud.com/react/export-pdf/) and a print layout.
- **Command palette and context menus.** [Cmd/Ctrl+K](https://adapttable.orwamahmoud.com/react/command-palette/) lists the table's actions; right-click opens a menu for a header, a row or a cell.
- **View controls.** [Density, fullscreen, print, a status bar, selection statistics and side panels](https://adapttable.orwamahmoud.com/react/toolbar-and-view-controls/).
- **Your own layout.** [Host-drawn controls](https://adapttable.orwamahmoud.com/react/host-controls/) bind your page's inputs to the table, and [custom layouts](https://adapttable.orwamahmoud.com/react/custom-layouts/) replace the body with your own list or grid.
- **Languages, RTL and access.** [20 locales and full RTL](https://adapttable.orwamahmoud.com/react/i18n-rtl/), and [accessible markup](https://adapttable.orwamahmoud.com/react/accessibility/) audited with axe.
- **Server rendering.** It renders with no DOM and works with [server components](https://adapttable.orwamahmoud.com/react/ssr-rsc/) in the Next.js App Router.
- **Feature composition.** [Your own plugin](https://adapttable.orwamahmoud.com/react/features/) is the same kind of object as a built-in feature.

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/react/getting-started/) · [Customization](https://adapttable.orwamahmoud.com/react/customization/) · [API](https://adapttable.orwamahmoud.com/react/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/) · [Comparison with AG Grid, MUI X and TanStack Table](https://adapttable.orwamahmoud.com/react/comparison/)

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
