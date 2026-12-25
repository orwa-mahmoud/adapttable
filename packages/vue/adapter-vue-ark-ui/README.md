# @adapttable/vue-ark-ui

An accessible data table built on Ark UI. Its checkboxes, selects, popovers, dialogs,
menus and tabs are Ark UI parts, in a compact neutral theme you change with CSS custom
properties.

**[Live demo](https://adapttable.orwamahmoud.com/vue/demo/ark-ui/)** · **[Guide](https://adapttable.orwamahmoud.com/vue/ark-ui/)** · **[All features](https://adapttable.orwamahmoud.com/vue/features/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: vue/ark-ui tour -->

[![Ark UI data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/vue/ark-ui/tour-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/ark-ui/)

<!-- /clips -->

```bash
pnpm add @adapttable/vue-ark-ui @ark-ui/vue@^5.40.3 vue@^3.5.0
```

With npm, write `npm install` in place of `pnpm add`.

## Quickstart

```vue
<script setup lang="ts">
import { DataTable, type ColumnDef } from "@adapttable/vue-ark-ui";
import { standardFeatures } from "@adapttable/vue-ark-ui/preset";
import "@adapttable/vue-ark-ui/styles.css";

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
`@adapttable/vue-ark-ui/filters`.

`data` holds rows in memory; `source` takes rows [from a server](https://adapttable.orwamahmoud.com/vue/data-tiers/). The rows
stay yours: edits, reorders and row actions call your code.

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/vue/ark-ui/#every-feature-recorded) plays a clip of every feature.

<!-- clips: vue/ark-ui columns mobile-cards filtering grouping editing pivot accessibility -->

**Columns**: hide a column, show it again, drag another one wider

[![Ark UI data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/vue/ark-ui/columns-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/ark-ui/columns/)

**Mobile cards**: rows become cards on a phone

[![Ark UI data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/vue/ark-ui/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/vue/demo/ark-ui/mobile-cards/)

**Filtering**: filter the rows, then remove the filter by its chip

[![Ark UI data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/vue/ark-ui/filtering-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/ark-ui/filtering/)

**Grouping**: fold the groups and change their order

[![Ark UI data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/vue/ark-ui/grouping-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/ark-ui/grouping/)

**Editing**: double-click a cell, change it, undo it

[![Ark UI data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/vue/ark-ui/editing-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/ark-ui/editing/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![Ark UI data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/vue/ark-ui/pivot-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/ark-ui/pivot/)

**Accessibility**: move through the cells with the arrow keys

[![Ark UI data table: the focus walks the cells while the page lists each screen reader announcement](https://adapttable-media.orwamahmoud.com/vue/ark-ui/accessibility-v2.gif)](https://adapttable.orwamahmoud.com/vue/demo/ark-ui/accessibility/)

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

Each visible control is an Ark UI part. Browser fullscreen depends on browser
support; resize handles and header filters belong to desktop headers. Optional
writers, assistant surfaces and feature entries stay outside the base entry.
See the [Vue feature guide](https://adapttable.orwamahmoud.com/vue/features/#styled-adapter-feature-entries)
for imports and preset composition.

## Row types and controlled state

Generic row types flow into column renderers, slots, row keys and update events.
Compose `selection({ selectedIds, onSelectionChange })`. A controlled host
can reject an update by leaving `selectedIds` unchanged, without the checkbox
showing an unaccepted state.

## Rendering and styling

Ark UI does not supply a table or card widget. The adapter uses the binding's
semantic table and card Chrome and fills its controls with Ark UI parts.
`DataTableSurfaceChrome` is an optional assembly helper. Applications can use
`useDataTableShell` from `@adapttable/vue/adapter` or the headless composables from `@adapttable/vue` and
render their own layout without this helper or this adapter.

The stylesheet provides CSS custom properties including
`--adapttable-ark-ui-background`, `--adapttable-ark-ui-border`,
`--adapttable-ark-ui-text`, `--adapttable-ark-ui-muted` and
`--adapttable-ark-ui-accent`; a dark theme sets those properties.
`classNames` attaches custom classes to the corresponding semantic parts. Portal
surfaces carry `adapttable-ark-ui-surface`, `adapttable-ark-ui-select-content`
and `adapttable-ark-ui-menu` classes, so theme overrides also reach content
outside the root table. RTL uses logical spacing; Ark UI reads direction and
language from its `LocaleProvider`.

## Component mapping

- Selection and boolean fields: `Checkbox.Root`, `Control`, `Indicator`,
  `Label` and `HiddenInput`
- Choices: `Select.Root`, `Trigger`, `Positioner`, `Content` and `Item`;
  multiple-choice editors: `Listbox`
- Density: `RadioGroup`; side panel tabs: `Tabs`
- Row action, row move, context and examples menus: `Menu`
- Filter popovers and managed panels: non-modal `Popover`
- Filter drawers, the command palette, the assistant sheet and confirmations:
  modal `Dialog`
- Filter tree disclosure: `Collapsible`; export progress: `Progress`
- Plain buttons and text inputs: the `ark.button` element factory and
  `Field.Input`

Ark UI has no Button or TextField component; its element factory keeps native
button semantics. Overlays keep Ark's portals, focus handling, keyboard
handling and outside and Escape dismissal.

## Editing

Import `editing`, `rowEditing` or `batchEditing` from
`@adapttable/vue-ark-ui/editing` and provide the host write callback. Text,
number, date and time editors use `Field.Input`; boolean editors use
`Checkbox`. Single choices use `Select`, and multiple choices use `Listbox`.
The binding owns drafts, validation, cancellation, save state and focus return.
Row and batch changes are written only through their explicit Save controls.

## Navigation and status

`cellNavigation()` reuses the binding's keyboard and range controller;
`columnSelectionCheckbox()` adds Ark checkboxes to the column headers.
`selectionStats()` and `statusBar()` share one localized statistics strip.
`findInTable({ button: true })` adds the optional search action and find bar.
These features are separate imports from their matching package subpaths.
Sparklines and host-owned row streams are available through `/sparkline` and
`/stream` without adding another table controller.

## Host-owned actions and exports

`bulkActions()` keeps writes behind the host's callbacks and confirmation
handler. `print()` calls the supplied print action. `exportCsv()` supports
current selection and server-built jobs, rendered with Ark `Progress` and
localized cancel, retry, download and dismiss controls.

PDF and XLSX writers are separate `/export-pdf` and `/export-xlsx` imports.
They reuse the binding's optional integrations; ordinary table and CSV imports
do not load those writer entry points.

## Attribute and ref ownership

Selection markers, classes and DOM refs target the checkbox's real input, which
owns state and keyboard behavior. Select markers, classes, labels and DOM refs
belong to `Select.Trigger`, the focusable combobox; value, disabled state and
form participation belong to `Select.Root`. Empty-string choices are encoded at
the boundary because Ark UI reads an empty value as no selection.

Refs use public `$el` forwarding. A binding-owned id on an overlay is passed to
Ark's `ids`, so Ark still finds the content to focus and dismiss. Escape and
Done return focus to the trigger; a pointer dismissal keeps the new focus
target.

## Column menus, saved views, and context actions

The `column-menu` and `saved-views` entries use Ark `Popover` with Ark
controls. The `context-menu` entry uses a controlled Ark `Menu` placed against
the binding's zero-size coordinate anchor; Ark owns menu focus and dismissal,
while the binding owns opening gestures and restores the invoking cell before
running an action. Disabled actions remain announced and cannot execute. Host
callbacks continue to own writes.

## Commands, settings, grouping, and row moves

`commandPalette()` renders an Ark `Dialog` with an Ark input and option
controls. The Vue binding supplies command matching and navigation, including
announcing a disabled active command without executing it. `sidePanel()` uses
Ark `Tabs`; tab changes and closing remain controlled by the host.

`groupingPanel()` supplies Ark `Select` and `Checkbox` controls. `rowReorder()`
renders a keyboard grip on desktop and move buttons in mobile cards. Cross-group
and tree destinations use an Ark `Menu`; confirmation uses an alert `Dialog`.
Every accepted move is a request to the host, which continues to own row data.

`standardFeatures()` composes the ordinary toolbar and navigation features.
Optional filters, saved views, grouping, and bulk actions can be supplied through
its options. Individual entry points remain available for smaller bundles.

## Optional assistant and pivot controls

The `assistant` entry provides `TableAssistant`, `AgentApproval`,
`tableAssistant()`, and `agentApproval()` using the binding's conversation and
approval contracts. Its sheet is an Ark `Dialog`, examples use an Ark `Menu`,
and speech language choices use `Select`. It does not import an AI transport or
own approval decisions. The `pivot` entry provides a controlled `PivotPanel`
with Ark `Select` and Ark buttons.

## Upstream

- [Ark UI documentation](https://ark-ui.com/docs/overview/introduction)
- [Composition](https://ark-ui.com/docs/guides/composition)
- [Ark UI source and MIT license](https://github.com/chakra-ui/ark)

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/vue/getting-started/) · [API](https://adapttable.orwamahmoud.com/vue/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/)

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
