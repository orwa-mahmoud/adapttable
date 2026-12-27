# @adapttable/bootstrap-vue-next

A data table for BootstrapVue Next. It is drawn with BootstrapVue Next components and
Bootstrap's own theme variables, so your Bootstrap theme and its dark mode carry through.

**[Live demo](https://adapttable.orwamahmoud.com/vue/demo/bootstrap-vue-next/)** · **[Guide](https://adapttable.orwamahmoud.com/vue/bootstrap-vue-next/)** · **[All features](https://adapttable.orwamahmoud.com/vue/features/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: vue/bootstrap-vue-next tour -->

[![BootstrapVue Next data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/vue/bootstrap-vue-next/tour-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/bootstrap-vue-next/)

<!-- /clips -->

```bash
pnpm add @adapttable/bootstrap-vue-next bootstrap-vue-next@^1.5.0 bootstrap@^5.3.9 vue@^3.5.13
```

With npm, write `npm install` in place of `pnpm add`.

## Quickstart

Install BootstrapVue Next and load the styles once, in `main.ts`:

```ts
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-vue-next/dist/bootstrap-vue-next.css";
import "@adapttable/bootstrap-vue-next/styles.css";
import { createBootstrap } from "bootstrap-vue-next";
import { createApp } from "vue";
import App from "./App.vue";

createApp(App).use(createBootstrap()).mount("#app");
```

```vue
<script setup lang="ts">
import { DataTable, type ColumnDef } from "@adapttable/bootstrap-vue-next";
import { standardFeatures } from "@adapttable/bootstrap-vue-next/preset";

interface Person {
  id: string;
  name: string;
  team: string;
  budget: number;
}

const people: Person[] = [
  { id: "1", name: "Ada Lovelace", team: "Core", budget: 72600 },
  { id: "2", name: "Grace Hopper", team: "Data", budget: 65300 },
];
const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true },
  { key: "team", filter: { type: "select", options: "auto" } },
  { key: "budget", sortable: true, filter: "numberRange" },
];
const features = standardFeatures<Person>({ filters: [] });
</script>

<template>
  <DataTable
    :data="people"
    :columns="columns"
    :row-key="(person) => person.id"
    :features="features"
  />
</template>
```

That is search, sorting, filters with removable chips, a column menu, resizing, CSV
export, links that reopen the same view, and cards on a phone. `standardFeatures()` is
that whole set in one import. To ship only what a table uses,
[import its features one by one](https://adapttable.orwamahmoud.com/vue/features/), such as `filters` from
`@adapttable/bootstrap-vue-next/filters`.

`data` holds rows in memory; `source` takes rows [from a server](https://adapttable.orwamahmoud.com/vue/data-tiers/). The rows
stay yours: edits, reorders and row actions call your code.

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/vue/bootstrap-vue-next/#every-feature-recorded) plays a clip of every feature.

<!-- clips: vue/bootstrap-vue-next filtering mobile-cards grouping columns editing pivot -->

**Filtering**: filter the rows, then remove the filter by its chip

[![BootstrapVue Next data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/vue/bootstrap-vue-next/filtering-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/bootstrap-vue-next/filtering/)

**Mobile cards**: rows become cards on a phone

[![BootstrapVue Next data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/vue/bootstrap-vue-next/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/vue/demo/bootstrap-vue-next/mobile-cards/)

**Grouping**: fold the groups and change their order

[![BootstrapVue Next data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/vue/bootstrap-vue-next/grouping-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/bootstrap-vue-next/grouping/)

**Columns**: hide a column, show it again, drag another one wider

[![BootstrapVue Next data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/vue/bootstrap-vue-next/columns-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/bootstrap-vue-next/columns/)

**Editing**: double-click a cell, change it, undo it

[![BootstrapVue Next data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/vue/bootstrap-vue-next/editing-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/bootstrap-vue-next/editing/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![BootstrapVue Next data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/vue/bootstrap-vue-next/pivot-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/bootstrap-vue-next/pivot/)

<!-- /clips -->

## Features

- Feature composition with focused imports, individual feature entries and the
  `standardFeatures()` preset.
- Sorting, multi-sort, pagination, global search and selection with controlled
  updates; keyboard navigation, range selection, Find and selection statistics.
- Filtering, custom filter types, the AND/OR filter tree and header filters.
- Host-drawn controls: `useFilter`, `useSort` and `useSearch` from `@adapttable/vue/features` bind your page's own filter, sort and search controls with `v-model`; a filter marked `external` leaves the built-in filter UI.
- Custom layouts with `views()`: your own list or grid in place of the body, with keyboard navigation, an active row and windowing; the `cards` mode shows this kit's cards at every width.
- Cell editing, row editing, batch editing, dirty indicators, undo/redo and
  host-owned save callbacks.
- Column management, column groups, resizing, fit-to-width and visibility.
- Grouping and aggregation, tree data, row expansion, nested tables and a
  controlled pivot panel.
- Row reordering, row pinning, pinned summary rows, row and column spanning,
  full-width separator rows, row styling and virtualization.
- A spreadsheet formula engine, sparklines and host-owned row streams.
- CSV export, optional PDF export and XLSX writers, plus host-owned print layout.
- Saved views, row actions, bulk actions, a command palette, context menus and
  side-panel view controls.
- Mobile card layouts, localized labels, RTL and server-side rendering (SSR).
- Optional assistant and approval surfaces with host-owned transport and decisions.

Each visible control is a BootstrapVue Next component. Browser fullscreen depends
on browser support; resize handles and header filters belong to desktop headers.
Optional writers, assistant surfaces and feature entries stay outside the
base entry. See the [Vue feature guide](https://adapttable.orwamahmoud.com/vue/features/#styled-adapter-feature-entries)
for imports and preset composition.

## Row types and controlled state

Generic row types flow into column renderers, slots, row keys and update events.
Compose `selection({ selectedIds, onSelectionChange })`. A controlled host
can reject an update by leaving `selectedIds` unchanged, without the checkbox
showing an unaccepted state.

## Rendering and styling

The table sits in a `BCard`; mobile rows are `BCard` cards. Every colour, radius,
font and shadow is one of Bootstrap's `--bs-*` variables, so a host theme and
`data-bs-theme="dark"` restyle the table and its overlays with the rest of the
page. Bootstrap reads direction from the page (`dir`); BootstrapVue Next has no
provider for a locale or a size, so pass `dir`, `locale` and `density` to
`DataTable` to set them. `classNames` attaches custom classes to the
corresponding semantic parts.

## Component mapping

- Buttons: `BButton`; text, number, date and search fields: `BFormInput`;
  multi-line editors: `BFormTextarea`
- Choices: `BFormSelect`, a native select, single or multiple
- Selection and boolean fields: `BFormCheckbox`; density: `BFormRadioGroup`
  of button radios
- Row action, row move, context and examples menus: `BDropdown` with
  `BDropdownItemButton`
- Column menu, header filter and filters popovers: non-modal `BPopover`
- Filters drawer and the assistant sheet: `BOffcanvas`
- Confirmations, the command palette and row-move confirmation: `BModal`
- Chips: `BBadge`; loading rows: `BPlaceholder`; busy marks: `BSpinner`
- Export progress: `BProgress`; download link: `BLink`
- Filter tree disclosure: `BButton` with `BCollapse`

BootstrapVue Next has no text or icon component; secondary text uses
Bootstrap's `text-body-secondary` utility and icons are inline SVG drawn in
`currentColor`.

## Editing

Import `editing`, `rowEditing` or `batchEditing` from
`@adapttable/bootstrap-vue-next/editing` and provide the host write callback.
Text, number, date and time editors use `BFormInput`; boolean editors use
`BFormCheckbox`; single and multiple choices use `BFormSelect`. The binding
owns drafts, validation, cancellation, save state and focus return. Row and
batch changes are written only through their explicit Save controls.

## Navigation and status

`cellNavigation()` reuses the binding's keyboard and range controller;
`columnSelectionCheckbox()` adds `BFormCheckbox` controls to the column headers.
`selectionStats()` and `statusBar()` share one localized statistics strip.
`findInTable({ button: true })` adds the optional search action and find bar.
Sparklines and host-owned row streams come from `@adapttable/vue/sparkline` and
`@adapttable/vue/stream`, without adding another table controller.

## Host-owned actions and exports

`bulkActions()` keeps writes behind the host's callbacks and confirmation
handler. `print()` calls the supplied print action. `exportCsv()` supports
current selection and server-built jobs, rendered with `BProgress` and
localized cancel, retry, download and dismiss controls. PDF and XLSX writers
are separate `/export-pdf` and `/export-xlsx` imports.

## Menus and keyboard

Menus open with their first enabled item focused. The table adds Home and End,
wraps the arrow keys at either end, and decides Escape where it was pressed: an
Escape an inner control or an input method has handled stays there, one from a
nested menu stays with that menu, and the menu closes and returns focus to its
trigger otherwise. Choosing an item closes its menu before the action opens
anything else. Disabled actions cannot execute. Host callbacks continue to own
writes.

## Commands, settings, grouping, and row moves

`commandPalette()` renders a `BModal` with a `BFormInput` and option controls.
`sidePanel()` uses `BCard` with button tabs; tab changes and closing remain
controlled by the host. `groupingPanel()` supplies `BFormSelect` and
`BFormCheckbox` controls. `rowReorder()` renders a keyboard grip on desktop and
move buttons in mobile cards; cross-group and tree destinations use a
`BDropdown`, and confirmation uses a `BModal`. Every accepted move is a request
to the host, which continues to own row data.

`standardFeatures()` composes the ordinary toolbar and navigation features.
Optional filters, saved views, grouping, and bulk actions can be supplied through
its options. Individual entry points remain available for smaller bundles.

## Optional assistant and pivot controls

The `assistant` entry provides `TableAssistant`, `AgentApproval`,
`tableAssistant()`, and `agentApproval()` using the binding's conversation and
approval contracts. Its sheet is a `BOffcanvas`, examples use a `BDropdown`, and
speech language choices use `BFormSelect`. The `pivot` entry provides a
controlled `PivotPanel` with `BFormSelect` and `BButton` controls.

## Upstream

- [BootstrapVue Next documentation](https://bootstrap-vue-next.github.io/bootstrap-vue-next/)
- [Bootstrap documentation](https://getbootstrap.com/docs/5.3/)
- [BootstrapVue Next source and MIT license](https://github.com/bootstrap-vue-next/bootstrap-vue-next)

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/vue/getting-started/) · [API](https://adapttable.orwamahmoud.com/vue/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/)

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
