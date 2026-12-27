# @adapttable/core

[![AdaptTable's assistant at work: it filters people to two teams, groups them, switches the salary from average to minimum, hides a column and shows it again, then pins Salary](https://adapttable.orwamahmoud.com/media/ai/assistant.gif)](https://adapttable.orwamahmoud.com/react/demo/mantine/ai/)

The engine behind AdaptTable: filtering, sorting, paging, grouping, pivot tables and
formulas over your rows, in plain TypeScript with no framework and no UI in its import
graph. One engine draws the same table through 30 UI kits in React, Angular and Vue.

**[Live demo](https://adapttable.orwamahmoud.com/react/demo/)** · **[Concepts](https://adapttable.orwamahmoud.com/concepts/)** · **[API](https://adapttable.orwamahmoud.com/react/api/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

```bash
pnpm add @adapttable/core
```

With npm, write `npm install` in place of `pnpm add`.

## See it work

One engine, drawn by the UI kit your app already uses:

[![AdaptTable: one headless engine, the same table drawn by Mantine, MUI, Chakra, Ant Design, Radix, shadcn and Tailwind](https://adapttable.orwamahmoud.com/media/core/tour.gif)](https://adapttable.orwamahmoud.com/react/demo/)

Each clip below is a different kit: MUI, Vuetify, Angular Material, Element Plus, shadcn/ui, Chakra UI and
Base UI.

<!-- clips: react/mui filtering -->

**Filtering**: filter the rows, then remove the filter by its chip

[![MUI data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/react/mui/filtering-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/mui/filtering/)

<!-- /clips -->

<!-- clips: vue/vuetify editing -->

**Editing**: double-click a cell, change it, undo it

[![Vuetify data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/vue/vuetify/editing-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/vuetify/editing/)

<!-- /clips -->

<!-- clips: angular/material grouping -->

**Grouping**: fold the groups and change their order

[![Angular Material data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/angular/material/grouping-v1.gif)](https://adapttable.orwamahmoud.com/angular/demo/material/grouping/)

<!-- /clips -->

<!-- clips: vue/element-plus pivot -->

**Pivot**: add a field to the rows, fold a group, remove the field

[![Element Plus data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/vue/element-plus/pivot-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/element-plus/pivot/)

<!-- /clips -->

<!-- clips: react/shadcn columns -->

**Columns**: hide a column, show it again, drag another one wider

[![shadcn data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/react/shadcn/columns-v1.gif)](https://adapttable.orwamahmoud.com/react/demo/shadcn/columns/)

<!-- /clips -->

<!-- clips: react/chakra mobile-cards -->

**Mobile cards**: rows become cards on a phone

[![Chakra data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/react/chakra/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/react/demo/chakra/mobile-cards/)

<!-- /clips -->

<!-- clips: react/base-ui accessibility -->

**Accessibility**: move through the cells with the arrow keys

[![Base UI data table: the focus walks the cells while the page lists each screen reader announcement](https://adapttable-media.orwamahmoud.com/react/base-ui/accessibility-v2.gif)](https://adapttable.orwamahmoud.com/react/demo/base-ui/accessibility/)

<!-- /clips -->

**RTL**: the whole table mirrors for Arabic, not just the text

[![AdaptTable in Arabic: the table, its filters and its menus mirror right to left](https://adapttable.orwamahmoud.com/media/core/parts/rtl.gif)](https://adapttable.orwamahmoud.com/react/demo/mantine/rtl/)

## Features

One model runs all of this. Import the features you want, and every kit draws them with its own components.

- **AI assistant**: ask for a view or a change in plain words, with approval before a write, through [`@adapttable/ai`](https://adapttable.orwamahmoud.com/ai-integrations/).
- **Global search**: [one search box](https://adapttable.orwamahmoud.com/react/search/) over every column, kept in a shared link.
- **Sorting**: [single and multi-column sorting](https://adapttable.orwamahmoud.com/react/sorting/), with a sort value of your own.
- **Filtering**: [typed operators, counts and removable chips](https://adapttable.orwamahmoud.com/react/filtering/), in a panel, a drawer or a popover.
- **AND/OR filter tree**: [nested conditions](https://adapttable.orwamahmoud.com/react/filter-tree/), as deep as the reader needs.
- **Header filters**: [a filter in each column header](https://adapttable.orwamahmoud.com/react/header-filters/).
- **Custom filter types**: [your own widget, operators, predicate and URL parameters](https://adapttable.orwamahmoud.com/react/custom-filter-types/).
- **Selection and bulk actions**: [select across pages](https://adapttable.orwamahmoud.com/react/selection/), then act on all of it.
- **Row actions**: [hidden, disabled or confirmed](https://adapttable.orwamahmoud.com/react/row-actions/) for each row.
- **Inline cell editing**: [text, number, select and date editors](https://adapttable.orwamahmoud.com/react/cell-editing/), with validation, undo and redo.
- **Row and batch editing**: a whole row as a form, or many edits saved together.
- **Keyboard navigation**: [arrow keys, cell ranges, copy, paste and fill](https://adapttable.orwamahmoud.com/react/cell-navigation/), announced to screen readers.
- **Row grouping**: [one column or several](https://adapttable.orwamahmoud.com/react/row-grouping/), with a panel to drag columns into.
- **Aggregation**: [sum, average, min, max, count or your own](https://adapttable.orwamahmoud.com/react/aggregation/), for each group and the footer.
- **Pivot tables**: [rows, columns and measures](https://adapttable.orwamahmoud.com/react/pivot/), with subtotals and groups that fold.
- **Formula engine**: [spreadsheet formulas](https://adapttable.orwamahmoud.com/react/formulas/) over rows and aggregates; a circular reference reports `#CYCLE!`.
- **Tree data**: [hierarchical rows](https://adapttable.orwamahmoud.com/react/tree-data/), with children loaded on demand.
- **Column management**: [show, hide, reorder, pin and resize](https://adapttable.orwamahmoud.com/react/column-management/).
- **Column groups**: [nested headers](https://adapttable.orwamahmoud.com/react/column-groups/) that collapse to a summary.
- **Sparkline columns**: [bar, line and area charts](https://adapttable.orwamahmoud.com/react/sparkline/) inside a cell.
- **Row expansion**: [details under a row](https://adapttable.orwamahmoud.com/react/row-expansion/), opened in place.
- **Nested tables**: [a full table inside a row](https://adapttable.orwamahmoud.com/react/nested-tables/).
- **Row reordering**: [drag a row, or move it with the keyboard](https://adapttable.orwamahmoud.com/react/row-reordering/).
- **Row pinning**: [rows that stay](https://adapttable.orwamahmoud.com/react/row-pinning/) at the top or the bottom.
- **Pinned summary rows**: [totals](https://adapttable.orwamahmoud.com/react/pinned-summary-rows/) that stay in view.
- **Row and column spanning**: [merged cells](https://adapttable.orwamahmoud.com/react/row-spanning/) in both directions.
- **Full-width and separator rows**: [your own content](https://adapttable.orwamahmoud.com/react/full-width-rows/) between the rows.
- **Row styling and heights**: [a class, a style or a height](https://adapttable.orwamahmoud.com/react/row-styling/) for each row.
- **Automatic mobile cards**: [rows become cards on a phone](https://adapttable.orwamahmoud.com/react/mobile/), with the same filters, selection and editing.
- **Client or server data**: [one `TableSource` contract](https://adapttable.orwamahmoud.com/data-tiers/), and the columns stay the same.
- **Pagination**: [pages or infinite scroll](https://adapttable.orwamahmoud.com/react/pagination/), by offset or by cursor.
- **Live updates**: [row patches over a WebSocket or server-sent events](https://adapttable.orwamahmoud.com/react/realtime/), with the changed cells marked.
- **Virtualization**: [only the rows and columns on screen](https://adapttable.orwamahmoud.com/react/virtualization/), up to very large lists.
- **URL-synced state**: [search, sort, filters, grouping and page in the address](https://adapttable.orwamahmoud.com/react/url-state/), so a link reopens the same view.
- **Saved views**: [name a view and come back to it](https://adapttable.orwamahmoud.com/react/saved-views/).
- **CSV and XLSX export**: [the page, the filtered rows or the selection](https://adapttable.orwamahmoud.com/react/exporting/), as CSV or a real [`.xlsx` workbook](https://adapttable.orwamahmoud.com/react/export-xlsx/) with no extra dependency.
- **PDF export and print layout**: [a PDF file or a clean printed page](https://adapttable.orwamahmoud.com/react/export-pdf/).
- **Command palette and context menus**: [Cmd/Ctrl+K](https://adapttable.orwamahmoud.com/react/command-palette/) for every action, and a right-click menu.
- **View controls**: [density, fullscreen, print, a status bar and side panels](https://adapttable.orwamahmoud.com/react/toolbar-and-view-controls/).
- **Host-drawn controls**: [your page's own inputs](https://adapttable.orwamahmoud.com/react/host-controls/), bound to the table.
- **Custom layouts**: [your own list or grid](https://adapttable.orwamahmoud.com/react/custom-layouts/) in place of the table body.
- **Languages and RTL**: [20 locales](https://adapttable.orwamahmoud.com/react/i18n-rtl/), and the whole table mirrors for Arabic, Hebrew, Persian and Urdu.
- **Accessibility**: [accessible markup](https://adapttable.orwamahmoud.com/react/accessibility/), audited with axe.
- **Server rendering**: no DOM dependency, so it runs in a [server component](https://adapttable.orwamahmoud.com/react/ssr-rsc/), a worker or Node.
- **Feature composition**: [your own plugin](https://adapttable.orwamahmoud.com/react/features/) is the same kind of object as a built-in feature.
- **Zero dependencies**: plain TypeScript, with no framework and no UI kit in its import graph.

## Which package do I need?

For a table on screen, install the package of your UI kit: it draws everything and brings
this engine with it.

- **React**: [`@adapttable/mantine`](https://www.npmjs.com/package/@adapttable/mantine), [`@adapttable/mui`](https://www.npmjs.com/package/@adapttable/mui), [`@adapttable/chakra`](https://www.npmjs.com/package/@adapttable/chakra), [`@adapttable/antd`](https://www.npmjs.com/package/@adapttable/antd), [`@adapttable/radix`](https://www.npmjs.com/package/@adapttable/radix), [`@adapttable/base-ui`](https://www.npmjs.com/package/@adapttable/base-ui), [`@adapttable/shadcn`](https://www.npmjs.com/package/@adapttable/shadcn), or [`@adapttable/unstyled`](https://www.npmjs.com/package/@adapttable/unstyled) for Tailwind and your own CSS.
- **Angular**: [`@adapttable/angular-material`](https://www.npmjs.com/package/@adapttable/angular-material), [`@adapttable/ng-zorro`](https://www.npmjs.com/package/@adapttable/ng-zorro), [`@adapttable/spartan`](https://www.npmjs.com/package/@adapttable/spartan), [`@adapttable/taiga-ui`](https://www.npmjs.com/package/@adapttable/taiga-ui) and five more in the [Angular guide](https://adapttable.orwamahmoud.com/angular/getting-started/).
- **Vue**: [`@adapttable/element-plus`](https://www.npmjs.com/package/@adapttable/element-plus), [`@adapttable/vuetify`](https://www.npmjs.com/package/@adapttable/vuetify), [`@adapttable/quasar`](https://www.npmjs.com/package/@adapttable/quasar), [`@adapttable/nuxt-ui`](https://www.npmjs.com/package/@adapttable/nuxt-ui) and nine more in the [Vue guide](https://adapttable.orwamahmoud.com/vue/getting-started/).
- **Your own markup**: [`@adapttable/react`](https://www.npmjs.com/package/@adapttable/react), [`@adapttable/angular`](https://www.npmjs.com/package/@adapttable/angular) or [`@adapttable/vue`](https://www.npmjs.com/package/@adapttable/vue) connect the engine to the framework and draw nothing.

`npx @adapttable/cli init` finds the kit in your project and writes a first table.

Use this package by itself for a server, a worker, a test, or a binding for another framework.

## The engine by itself

```ts
import { createTableEngine } from "@adapttable/core/engine";

const engine = createTableEngine({
  data: people,
  columns: [{ key: "name" }, { key: "budget" }],
  rowKey: (person) => person.id,
  defaults: { limit: 25 },
});

engine.subscribe(["view"], () => render(engine.rows("page")));

engine.dispatch({ type: "setSearch", search: "ada" });
engine.dispatch({
  type: "setSortLevels",
  levels: [{ key: "budget", dir: "desc" }],
});
```

`rows("page")` is what the current page shows, and `rows("full")` is every row the query
keeps. `snapshot()` reads the state, the page and the total.

## Entries

Each part is an entry of its own, so an app loads what it imports.

| Entry                             | What it holds                                                                                                                                |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `@adapttable/core`                | Models, state, filters, sources and their types                                                                                              |
| `/engine`                         | `createTableEngine` and its evaluators                                                                                                       |
| `/grouping`, `/pivot`, `/formula` | Grouped rows and totals, pivot tables, the spreadsheet formula engine                                                                        |
| `/export`, `/xlsx`, `/pdf`        | CSV, Excel and PDF files, and the print layout                                                                                               |
| `/query`                          | The URL codecs, for a route handler that reads a shared link                                                                                 |
| `/stream`                         | Live row patches over a WebSocket or server-sent events                                                                                      |
| `/conformance`                    | The DOM assertions every built-in kit passes, for [a kit of your own](https://adapttable.orwamahmoud.com/react/building-an-adapter/#testing) |

## Documentation

[Concepts](https://adapttable.orwamahmoud.com/concepts/) · [Client and server data](https://adapttable.orwamahmoud.com/data-tiers/) · [API](https://adapttable.orwamahmoud.com/react/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/) · [Building an adapter](https://adapttable.orwamahmoud.com/react/building-an-adapter/) · [Moving from TanStack Table](https://adapttable.orwamahmoud.com/react/migrate-from-tanstack-table/)

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
