# @adapttable/core

The engine behind AdaptTable: filtering, sorting, paging, grouping, pivot tables and
formulas over your rows, in plain TypeScript with no framework and no UI in its import
graph. One engine draws the same table through 30 UI kits in React, Angular and Vue.

**[Live demo](https://adapttable.orwamahmoud.com/react/demo/)** · **[Concepts](https://adapttable.orwamahmoud.com/concepts/)** · **[API](https://adapttable.orwamahmoud.com/react/api/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

[![AdaptTable: one headless engine, the same table drawn by Mantine, MUI, Chakra, Ant Design, Radix, shadcn and Tailwind](https://adapttable.orwamahmoud.com/media/core/tour.gif)](https://adapttable.orwamahmoud.com/react/demo/)

```bash
pnpm add @adapttable/core
```

With npm, write `npm install` in place of `pnpm add`.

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

## Features

The engine holds the state and the rules. A binding and a kit draw them.

- **Search, sorting and filtering**: a global search, sorting by several columns, typed operators, a nested AND/OR filter tree, custom filter types, and the models behind header filters.
- **Grouping and totals**: row grouping by several columns, aggregation with your own operations, pivot tables with subtotals, and tree data.
- **Formula engine**: spreadsheet formulas over rows and aggregates; a circular reference reports `#CYCLE!`.
- **Client or server data**: one `TableSource` contract, with pagination or infinite scroll.
- **Shared links**: the search, sort, filters, grouping and page as URL parameters, and saved views with a name.
- **Column management**: show, hide, reorder, pin and resize, with collapsible column groups.
- **Rows**: selection and bulk actions, row actions, row expansion, nested tables, row reordering, row pinning, pinned summary rows, row and column spanning, full-width rows and row styling.
- **Editing**: the state behind inline cell editing, row and batch editing, validation, undo and redo.
- **Keyboard navigation**: the active cell, cell ranges, copy, paste and fill.
- **Virtualization**: the window of rows and columns to draw.
- **Export**: CSV, XLSX, PDF export and a print layout.
- **View controls and menus**: the models of the command palette, context menus, density, fullscreen and the status bar.
- **Your own layout**: host-drawn controls and custom layouts read the same state as a kit's.
- **Mobile cards and sparkline columns**: one row model for a table and for cards; the bindings draw the charts.
- **Languages and RTL**: labels from any i18n library, with 20 ready sets in `@adapttable/i18n`.
- **Server rendering**: no DOM dependency, so it runs in a server component, a worker or Node.
- **Feature composition**: the `TableFeature` contract that built-in features and your own plugins share.

## Documentation

[Concepts](https://adapttable.orwamahmoud.com/concepts/) · [Client and server data](https://adapttable.orwamahmoud.com/data-tiers/) · [API](https://adapttable.orwamahmoud.com/react/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/) · [Building an adapter](https://adapttable.orwamahmoud.com/react/building-an-adapter/) · [Moving from TanStack Table](https://adapttable.orwamahmoud.com/react/migrate-from-tanstack-table/)

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
