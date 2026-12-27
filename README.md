<div align="center">

# <img src="./apps/docs/public/favicon.svg" width="44" height="44" alt="" align="center"> AdaptTable

<p align="center">
  <b>
    One contract to rule them all, one contract to unite them,<br>
    One contract to bring them all, and in TypeScript bind them.
  </b>
</p>

<a href="https://adapttable.orwamahmoud.com/react/demo/"><img src="https://cdn.simpleicons.org/react/61DAFB" width="16" height="16" alt=""> <b>React</b></a>
&nbsp;·&nbsp;
<a href="https://adapttable.orwamahmoud.com/angular/demo/"><img src="https://cdn.simpleicons.org/angular/DD0031" width="16" height="16" alt=""> <b>Angular</b></a>
&nbsp;·&nbsp;
<a href="https://adapttable.orwamahmoud.com/vue/demo/"><img src="https://cdn.simpleicons.org/vuedotjs/4FC08D" width="16" height="16" alt=""> <b>Vue</b></a>

[![npm version](https://img.shields.io/npm/v/@adapttable/core.svg)](https://www.npmjs.com/package/@adapttable/core)
[![downloads](https://img.shields.io/npm/dm/@adapttable/core.svg)](https://www.npmjs.com/package/@adapttable/core)
[![coverage](https://codecov.io/gh/orwa-mahmoud/adapttable/graph/badge.svg)](https://codecov.io/gh/orwa-mahmoud/adapttable)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6.svg)](./tsconfig.base.json)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)
[![Documentation](https://img.shields.io/badge/docs-website-6c5ce7.svg)](https://adapttable.orwamahmoud.com/)

</div>

AdaptTable is a TypeScript data grid for React, Angular, and Vue. Its headless
core processes rows and manages view state, while 30 ready-made adapters render filters,
editors, and menus with each UI kit’s own components. Desktop tables and mobile
cards share the same filters, sorting, and selection. An optional AI assistant
can query and edit rows through the actions and permissions the application
exposes.

Ask the table a question and watch it work: in 48 seconds the assistant filters
rows, groups them, calculates aggregates, and pins a column.

https://github.com/user-attachments/assets/a6433115-2185-478c-8ee6-ddd64bc1e0f9

The 70-second feature tour shows eight kits across React, Angular, and Vue.

https://github.com/user-attachments/assets/2896fd69-9463-4000-8871-f78d08055a84

## Get started

From your application directory, run the CLI to detect the framework and UI
kit, scaffold a starter table, and print the dependency install command.

```sh
npx @adapttable/cli init
```

For manual setup, follow the guide for your framework. Nuxt applications use
the Vue guide for module and provider setup.
[React setup](https://adapttable.orwamahmoud.com/react/getting-started/) ·
[Angular setup](https://adapttable.orwamahmoud.com/angular/getting-started/) ·
[Vue setup](https://adapttable.orwamahmoud.com/vue/getting-started/)

The core and framework bindings require Node.js 22.12 or later. Supported
framework versions are React 18 or 19, Angular 20–22, and Vue 3.5 or later
within Vue 3. Individual adapters can require newer versions. For example, the
NG-ZORRO adapter requires Angular 22 and specifies its supported Node versions
in its [package manifest](./packages/angular/adapter-ng-zorro/package.json).

With the Mantine provider configured, this React table supports sorting by
name and filtering by email.

```tsx
import { DataTable } from "@adapttable/mantine";
import { filters } from "@adapttable/mantine/filters";

<DataTable
  data={rows}
  rowKey={(row) => row.id}
  columns={[
    { key: "name", sortable: true },
    { key: "email", filter: "text" },
  ]}
  features={[filters([])]}
/>;
```

[Try a live starter](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/mantine) ·
[Browse examples](./examples) · [All npm packages](https://www.npmjs.com/org/adapttable)

## Features

- **AI assistant and agent integrations.** The assistant discovers actions from
  the table’s enabled features, columns, and callbacks. It can apply filters,
  change grouping, or edit cells. The application controls row access and can
  require approval for writes.
  [Agent integrations](https://adapttable.orwamahmoud.com/ai-integrations/)
- **Kit-native tables and mobile cards.** Desktop rows turn into cards at the
  configured breakpoint, keeping filters and selection as the layout changes.
  Both layouts use the UI kit’s controls and follow its light or dark theme.
  Horizontal scrolling is also available for side-by-side column comparisons.
  [Mobile demo](https://adapttable.orwamahmoud.com/react/demo/mantine/mobile-cards/) ·
  [UI adapters](#one-core-three-frameworks-30-adapters)
- **URL sync and saved views.** A shared link restores search, filters, sorting,
  grouping, and pagination. Column layout can also be included. Named views
  capture recurring configurations, and each table on a dashboard can keep
  its own state in the URL.
  [URL state](https://adapttable.orwamahmoud.com/react/url-state/) ·
  [Saved views](https://adapttable.orwamahmoud.com/react/saved-views/)
- **Pivot tables and spreadsheet tools.** Group by multiple columns, choose
  aggregations, and display totals in group footers or pinned summary rows.
  Add calculated columns with the spreadsheet formula engine, show trends with
  sparklines, or copy, paste, and fill a range of cells.
  [Pivot tables](https://adapttable.orwamahmoud.com/react/pivot/) ·
  [Formulas](https://adapttable.orwamahmoud.com/react/formulas/)
- **Inline cell editing and live updates.** Validate changes to individual cells,
  row forms, or batches of edits. Edits can be undone or redone. WebSocket
  and server-sent event streams apply row patches and can highlight changed
  cells. If a remote update reaches an open editor, the table can prompt the
  user to resolve the conflict.
  [Editing](https://adapttable.orwamahmoud.com/react/cell-editing/) ·
  [Realtime rows](https://adapttable.orwamahmoud.com/react/realtime/)
- **Client and server data.** Run queries in memory or use a server-backed
  source with pagination or infinite scrolling. The server helper parses the
  table’s query against the columns, filter types, and page limits you allow.
  [Data sources](https://adapttable.orwamahmoud.com/data-tiers/) ·
  [Server queries](https://adapttable.orwamahmoud.com/server-queries/)
- **Row and column virtualization.** Render a window of rows or cards and,
  for wide tables, a window of columns. In the 10,000-row benchmark, row
  virtualization mounted **10 DOM rows** and reduced retained JavaScript heap
  from **202 MB to 11 MB**.
  [Virtualization benchmark](https://adapttable.orwamahmoud.com/react/virtualization/#benchmark)
- **Search, filtering, and sorting.** Global search narrows the dataset, while
  find-in-table jumps between matches. Use header filters, custom filter types,
  nested AND/OR filter trees, and multi-column sorting.
  [Filtering](https://adapttable.orwamahmoud.com/react/filtering/) ·
  [Advanced filters](https://adapttable.orwamahmoud.com/react/filter-tree/)
- **Your own controls and layouts.** Draw filter, sort and search controls
  anywhere on the page and bind them to the table, or replace the body with
  your own list or grid, keeping keyboard navigation, selection and windowing.
  [Host-drawn controls](https://adapttable.orwamahmoud.com/react/host-controls/) ·
  [Custom layouts](https://adapttable.orwamahmoud.com/react/custom-layouts/)
- **Selection and row actions.** Inspect selection statistics or run bulk
  actions from a context menu or the command palette. Add, duplicate, and
  delete rows through application callbacks.
  [Selection and bulk actions](https://adapttable.orwamahmoud.com/react/selection/)
- **Column pinning and grouped headers.** Pin columns to the start or end edge
  as the table scrolls horizontally, including in RTL layouts. Nest related
  columns under a shared header and collapse column groups to a summary.
  Columns can also be reordered, resized, hidden, or auto-fitted.
  [Column management](https://adapttable.orwamahmoud.com/react/column-management/) ·
  [Column groups](https://adapttable.orwamahmoud.com/react/column-groups/)
- **Row pinning and hierarchy.** Pin rows to the top or bottom of the table.
  Load tree data on demand or use row expansion to reveal nested tables and
  row details. Customize row styles and heights, with row reordering,
  cell spanning, and full-width rows.
  [Row pinning](https://adapttable.orwamahmoud.com/react/row-pinning/) ·
  [Tree data](https://adapttable.orwamahmoud.com/react/tree-data/)
- **Export and print.** Export CSV, Excel (XLSX), or PDF files, or print the
  table with a dedicated print layout.
  [Exporting](https://adapttable.orwamahmoud.com/react/exporting/)
- **Accessibility, localization, and view controls.** The table supports
  keyboard navigation, screen-reader announcements, RTL, and 20 locales.
  View controls include density, fullscreen, the status bar, and the side panel.
  [Accessibility](https://adapttable.orwamahmoud.com/react/accessibility/) ·
  [Localization and RTL](https://adapttable.orwamahmoud.com/react/i18n-rtl/)

Use **feature composition** to import individual features or start with a kit
preset. The framework integrations support server rendering and, where
applicable, server components.

**Feature guides by framework** ·
[React](https://adapttable.orwamahmoud.com/react/features/) ·
[Angular](https://adapttable.orwamahmoud.com/angular/features/) ·
[Vue](https://adapttable.orwamahmoud.com/vue/features/)

## One core, three frameworks, 30 adapters

| Framework       | Native adapters                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **React · 8**   | [Mantine](https://www.npmjs.com/package/@adapttable/mantine), [MUI](https://www.npmjs.com/package/@adapttable/mui), [Chakra UI](https://www.npmjs.com/package/@adapttable/chakra), [Ant Design](https://www.npmjs.com/package/@adapttable/antd), [Radix](https://www.npmjs.com/package/@adapttable/radix), [Base UI](https://www.npmjs.com/package/@adapttable/base-ui), [shadcn](https://www.npmjs.com/package/@adapttable/shadcn), [Tailwind/Unstyled](https://www.npmjs.com/package/@adapttable/unstyled)                                                                                                                                                                                                                                                                                                                                                                                                      |
| **Angular · 9** | [NG-ZORRO](https://www.npmjs.com/package/@adapttable/ng-zorro), [Angular Material](https://www.npmjs.com/package/@adapttable/angular-material), [Spartan](https://www.npmjs.com/package/@adapttable/spartan), [Taiga UI](https://www.npmjs.com/package/@adapttable/taiga-ui), [ng-bootstrap](https://www.npmjs.com/package/@adapttable/ng-bootstrap), [ngx-bootstrap](https://www.npmjs.com/package/@adapttable/ngx-bootstrap), [Angular Aria](https://www.npmjs.com/package/@adapttable/angular-aria), [Angular CDK](https://www.npmjs.com/package/@adapttable/angular-cdk), [Unstyled](https://www.npmjs.com/package/@adapttable/angular-unstyled)                                                                                                                                                                                                                                                              |
| **Vue · 13**    | [Ant Design Vue](https://www.npmjs.com/package/@adapttable/ant-design-vue), [Element Plus](https://www.npmjs.com/package/@adapttable/element-plus), [Naive UI](https://www.npmjs.com/package/@adapttable/naive-ui), [Vuetify](https://www.npmjs.com/package/@adapttable/vuetify), [Quasar](https://www.npmjs.com/package/@adapttable/quasar), [Nuxt UI](https://www.npmjs.com/package/@adapttable/nuxt-ui), [Reka UI](https://www.npmjs.com/package/@adapttable/reka-ui), [Headless UI](https://www.npmjs.com/package/@adapttable/vue-headless-ui), [Ark UI](https://www.npmjs.com/package/@adapttable/vue-ark-ui), [BootstrapVue Next](https://www.npmjs.com/package/@adapttable/bootstrap-vue-next), [Vuestic UI](https://www.npmjs.com/package/@adapttable/vuestic-ui), [shadcn-vue](https://www.npmjs.com/package/@adapttable/shadcn-vue), [Unstyled](https://www.npmjs.com/package/@adapttable/vue-unstyled) |

Each adapter supplies its kit’s controls. For custom markup, render the
headless model directly. For a custom design system, implement an adapter.
[Headless rendering](https://adapttable.orwamahmoud.com/react/headless/) ·
[Building an adapter](https://adapttable.orwamahmoud.com/react/building-an-adapter/)

## Agent integration

Connect the included assistant to your model or agent backend, or use the
session API from your own interface. `catalog()` lists the actions available
on the current table, `describe()` returns an action’s schema, and `execute()`
runs it. The application sets row-access and approval policies and handles
writes through its own callbacks. Integrations include HTTP, MCP, AG-UI,
AI SDK, and OpenAI tools. With voice input enabled, users can dictate a
request and review it before sending.
[Integration guide](https://adapttable.orwamahmoud.com/ai-integrations/)

## Documentation

- [Core concepts](https://adapttable.orwamahmoud.com/concepts/) · [Customization](https://adapttable.orwamahmoud.com/react/customization/) · [Comparison](https://adapttable.orwamahmoud.com/react/comparison/) · [Limitations](https://adapttable.orwamahmoud.com/limitations/)
- [Versioning](https://adapttable.orwamahmoud.com/versioning/) · [Migrate from v4](https://adapttable.orwamahmoud.com/react/migrate-from-v4/) · [Migrate from v3](https://adapttable.orwamahmoud.com/react/migrate-from-v3/) · [Migrate from v2](https://adapttable.orwamahmoud.com/react/migrate-from-v2/) · [FAQ](https://adapttable.orwamahmoud.com/faq/)
- Documentation for language models is available as an [index](https://adapttable.orwamahmoud.com/llms.txt) or [full text](https://adapttable.orwamahmoud.com/llms-full.txt).

## Contributing

[Contributing guide](./CONTRIBUTING.md) · [Issues & roadmap](https://github.com/orwa-mahmoud/adapttable/issues) · [Discussions](https://github.com/orwa-mahmoud/adapttable/discussions)

## License

[MIT](./LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
