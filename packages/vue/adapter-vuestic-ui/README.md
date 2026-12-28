# @adapttable/vuestic-ui

A data table for Vuestic UI. It is drawn with Vuestic components on Vuestic's own colour
preset, so your colours and your dark preset carry through.

**[Live demo](https://adapttable.orwamahmoud.com/vue/demo/vuestic-ui/)** · **[Guide](https://adapttable.orwamahmoud.com/vue/vuestic-ui/)** · **[All features](https://adapttable.orwamahmoud.com/vue/features/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: vue/vuestic-ui tour -->

[![Vuestic UI data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/vue/vuestic-ui/tour-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/vuestic-ui/)

<!-- /clips -->

```bash
pnpm add @adapttable/vuestic-ui vuestic-ui@^1.10.3 vue@^3.5.0
```

With npm, write `npm install` in place of `pnpm add`. Current pnpm ends the install with
`ERR_PNPM_IGNORED_BUILDS` until the application decides on the install script of `vue-demi`,
which Vuestic UI brings: add `--allow-build=vue-demi` to the command.

## Quickstart

Install Vuestic UI and load the styles once, in `main.ts`:

```ts
import "vuestic-ui/dist/vuestic-ui.css";
import "@adapttable/vuestic-ui/styles.css";
import { createVuestic } from "vuestic-ui";
import { createApp } from "vue";
import App from "./App.vue";

createApp(App).use(createVuestic()).mount("#app");
```

```vue
<script setup lang="ts">
import { DataTable, type ColumnDef } from "@adapttable/vuestic-ui";
import { standardFeatures } from "@adapttable/vuestic-ui/preset";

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
`@adapttable/vuestic-ui/filters`.

`data` holds rows in memory; `source` takes rows [from a server](https://adapttable.orwamahmoud.com/vue/data-tiers/). The rows
stay yours: edits, reorders and row actions call your code.

Vuestic UI draws its own icons, such as a select's arrow, from the Material
Icons font. Load the font in the `<head>` of `index.html`:

```html
<link
  href="https://fonts.googleapis.com/icon?family=Material+Icons"
  rel="stylesheet"
/>
```

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/vue/vuestic-ui/#every-feature-recorded) plays a clip of every feature.

<!-- clips: vue/vuestic-ui grouping mobile-cards editing filtering columns pivot -->

**Grouping**: fold the groups and change their order

[![Vuestic UI data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/vue/vuestic-ui/grouping-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/vuestic-ui/grouping/)

**Mobile cards**: rows become cards on a phone

[![Vuestic UI data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/vue/vuestic-ui/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/vue/demo/vuestic-ui/mobile-cards/)

**Editing**: double-click a cell, change it, undo it

[![Vuestic UI data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/vue/vuestic-ui/editing-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/vuestic-ui/editing/)

**Filtering**: filter the rows, then remove the filter by its chip

[![Vuestic UI data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/vue/vuestic-ui/filtering-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/vuestic-ui/filtering/)

**Columns**: hide a column, show it again, drag another one wider

[![Vuestic UI data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/vue/vuestic-ui/columns-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/vuestic-ui/columns/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![Vuestic UI data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/vue/vuestic-ui/pivot-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/vuestic-ui/pivot/)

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

Each visible control is a Vuestic UI component. Browser fullscreen depends on
browser support; resize handles and header filters belong to desktop headers.
Optional writers, assistant surfaces and feature entries stay outside the
base entry. See the [Vue feature guide](https://adapttable.orwamahmoud.com/vue/features/#styled-adapter-feature-entries)
for imports and preset composition.

## Row types and controlled state

Generic row types flow into column renderers, slots, row keys and update events.
Compose `selection({ selectedIds, onSelectionChange })`. A controlled host
can reject an update by leaving `selectedIds` unchanged, without the checkbox
showing an unaccepted state.

## Rendering and styling

The table sits in a `VaCard`; mobile rows are `VaCard` cards. Every colour comes
from Vuestic's `--va-*` properties, which `createVuestic()` sets from the colour
preset, so a host's colours and its dark preset restyle the table and its
overlays with the rest of the page. Vuestic UI's global config sets colours and
component defaults, not a direction, a locale or a size, so pass `dir`,
`locale` and `density` to `DataTable` to set them. `classNames` attaches custom
classes to the corresponding semantic parts.

Popups, drawers and dialogs open on Vuestic's teleport layer,
`--va-z-index-teleport-overlay`, above the table's sticky header and pinned
cells; raise that property to lift them above the rest of a page.

Vuestic UI's fields keep fall-through attributes on their wrapper and render
their native input on the server without them. The table gives each native
input its name, description and listeners once it mounts; checkbox parts and
classes sit on the `VaCheckbox` host around its input, and a select's part sits
on its focusable combobox.

## Component mapping

- Buttons: `VaButton`; text, number, date and search fields: `VaInput`;
  multi-line editors: `VaTextarea`
- Choices: `VaSelect`, single or multiple
- Selection and boolean fields: `VaCheckbox`; density: `VaRadio`
- Row action, row move, context and examples menus: `VaDropdown` with
  `VaMenuItem`
- Column menu, header filter and filters popovers: non-modal `VaDropdown`
  with `VaDropdownContent` or `VaCard`
- Filters drawer, the assistant sheet, confirmations, the command palette and
  row-move confirmation: `VaModal`
- Chips: `VaChip`; loading rows: `VaSkeleton`; busy marks: `VaProgressCircle`
- Export progress: `VaProgressBar`; download link: `VaButton`
- Filter tree disclosure: `VaCollapse`; separators: `VaDivider`

Vuestic UI has no text component; secondary text uses its `va-text-secondary`
utility, and icons are inline SVG drawn in `currentColor`.

## Editing

Import `editing`, `rowEditing` or `batchEditing` from
`@adapttable/vuestic-ui/editing` and provide the host write callback. Text,
number, date and time editors use `VaInput`; boolean editors use `VaCheckbox`;
single and multiple choices use `VaSelect`, which opens with Arrow Down while
Enter commits the edit. The binding owns drafts, validation, cancellation, save
state and focus return. Row and batch changes are written only through their
explicit Save controls.

## Navigation and status

`cellNavigation()` reuses the binding's keyboard and range controller;
`columnSelectionCheckbox()` adds `VaCheckbox` controls to the column headers.
`selectionStats()` and `statusBar()` share one localized statistics strip.
`findInTable({ button: true })` adds the optional search action and find bar.
Sparklines and host-owned row streams come from `@adapttable/vue/sparkline` and
`@adapttable/vue/stream`, without adding another table controller.

## Host-owned actions and exports

`bulkActions()` keeps writes behind the host's callbacks and confirmation
handler. `print()` calls the supplied print action. `exportCsv()` supports
current selection and server-built jobs, rendered with `VaProgressBar` and
localized cancel, retry, download and dismiss controls. PDF and XLSX writers
are separate `/export-pdf` and `/export-xlsx` imports.

## Menus and keyboard

Menus open with their first enabled item focused. The table adds Home and End,
wraps the arrow keys at either end, and decides Escape where it was pressed: an
Escape an inner control or an input method has handled stays there, an open
select inside a popup closes first, and the popup closes and returns focus to
its trigger otherwise. Disabled actions cannot execute, and a control that has
left the page takes no more clicks. Host callbacks continue to own writes.

## Commands, settings, grouping, and row moves

`commandPalette()` renders a `VaModal` with a `VaInput` and option controls.
`sidePanel()` uses `VaCard` with button tabs; tab changes and closing remain
controlled by the host. `groupingPanel()` supplies `VaSelect` and `VaCheckbox`
controls. `rowReorder()` renders a keyboard grip on desktop and move buttons in
mobile cards; cross-group and tree destinations use a `VaSelect`, and
confirmation uses a `VaModal`. Every accepted move is a request to the host,
which continues to own row data.

`standardFeatures()` composes the ordinary toolbar and navigation features.
Optional filters, saved views, grouping, and bulk actions can be supplied through
its options. Individual entry points remain available for smaller bundles.

## Optional assistant and pivot controls

The `assistant` entry provides `TableAssistant`, `AgentApproval`,
`tableAssistant()`, and `agentApproval()` using the binding's conversation and
approval contracts. Its sheet is a `VaModal` drawn against the inline end edge,
examples use a `VaDropdown`, and speech language choices use `VaSelect`. The
`pivot` entry provides a controlled `PivotPanel` with `VaSelect` and `VaButton`
controls.

## Upstream

- [Vuestic UI documentation](https://ui.vuestic.dev/)
- [Vuestic UI source and MIT license](https://github.com/epicmaxco/vuestic-ui)

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/vue/getting-started/) · [API](https://adapttable.orwamahmoud.com/vue/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/)

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
