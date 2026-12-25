# @adapttable/shadcn

A finished data table for shadcn/ui in one import. It wears shadcn's classes and
design tokens, so it looks like the rest of your app from the first render, and you
override only the parts you name.

**[Live demo](https://adapttable.orwamahmoud.com/react/demo/shadcn/)** · **[Guide](https://adapttable.orwamahmoud.com/react/shadcn/)** · **[Try in StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/shadcn)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: react/shadcn tour -->

[![shadcn data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/react/shadcn/tour-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/shadcn/)

<!-- /clips -->

```bash
pnpm add @adapttable/shadcn @adapttable/core
```

With npm, write `npm install` in place of `pnpm add`. Works with React 18 or 19, Tailwind CSS, and shadcn/ui's CSS variables.

Let Tailwind scan the package, in the CSS file that loads it:

```css
@source "../node_modules/@adapttable/shadcn/dist/**/*.js";
```

## Quickstart

```tsx
import { DataTable, type ColumnDef } from "@adapttable/shadcn";
import { standardFeatures } from "@adapttable/shadcn/preset";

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

That is search, sorting, filters with removable chips, a column menu, resizing, CSV export, links that reopen the same view, and cards on a phone. `standardFeatures()` is that whole set in one import. To ship only what a table uses, [import its features one by one](https://adapttable.orwamahmoud.com/react/features/), such as `filters` from `@adapttable/shadcn/filters`.

Rows can also come [from a server](https://adapttable.orwamahmoud.com/data-tiers/): the columns and the features stay the same.

## Your shadcn/ui theme

- The table reads shadcn's tokens: `bg-card`, `text-muted-foreground`, `border-border`, `bg-primary`.
- Filters open in a popover or a drawer, with removable chips and a count on the button.
- Below the mobile breakpoint each row is a shadcn-styled card.
- Dark mode follows your Tailwind `dark:` strategy.

## Customizing

Restyle any part by passing your own `classNames` — they're merged **over** the
preset, per part, so you only override what you name:

```tsx
<DataTable
  data={people}
  columns={columns}
  rowKey={(person) => person.id}
  classNames={{ root: "rounded-2xl border-2 border-primary" }} // only the root changes
/>
```

Need the raw class map (e.g. to spread into your own `@adapttable/unstyled`
table)? It's exported:

```tsx
import { shadcnClassNames } from "@adapttable/shadcn";
```

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/react/shadcn/#every-feature-recorded) plays a clip of every feature.

<!-- clips: react/shadcn filtering mobile-cards columns editing grouping pivot -->

**Filtering**: filter the rows, then remove the filter by its chip

[![shadcn data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/react/shadcn/filtering-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/shadcn/filtering/)

**Mobile cards**: rows become cards on a phone

[![shadcn data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/react/shadcn/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/react/demo/shadcn/mobile-cards/)

**Columns**: hide a column, show it again, drag another one wider

[![shadcn data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/react/shadcn/columns-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/shadcn/columns/)

**Editing**: double-click a cell, change it, undo it

[![shadcn data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/react/shadcn/editing-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/shadcn/editing/)

**Grouping**: fold the groups and change their order

[![shadcn data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/react/shadcn/grouping-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/shadcn/grouping/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![shadcn data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/react/shadcn/pivot-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/shadcn/pivot/)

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
