# @adapttable/reka-ui

An accessible data table built on Reka UI. Its checkboxes, selects, popovers, dialogs
and menus are real Reka primitives, in a compact neutral theme you change with CSS custom
properties.

**[Live demo](https://adapttable.orwamahmoud.com/vue/demo/reka-ui/)** · **[Guide](https://adapttable.orwamahmoud.com/vue/reka-ui/)** · **[All features](https://adapttable.orwamahmoud.com/vue/features/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

<!-- clips: vue/reka-ui tour -->

[![Reka UI data table: a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected](https://adapttable-media.orwamahmoud.com/vue/reka-ui/tour-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/reka-ui/)

<!-- /clips -->

```bash
pnpm add @adapttable/reka-ui reka-ui@^2.11.0 vue@^3.5.22
```

With npm, write `npm install` in place of `pnpm add`.

## Quickstart

```vue
<script setup lang="ts">
import { DataTable, type ColumnDef } from "@adapttable/reka-ui";
import { standardFeatures } from "@adapttable/reka-ui/preset";
import "@adapttable/reka-ui/styles.css";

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
`@adapttable/reka-ui/filters`.

`data` holds rows in memory; `source` takes rows [from a server](https://adapttable.orwamahmoud.com/vue/data-tiers/). The rows
stay yours: edits, reorders and row actions call your code.

## See it work

Each clip is this kit's own table, recorded on its demo page. The [guide](https://adapttable.orwamahmoud.com/vue/reka-ui/#every-feature-recorded) plays a clip of every feature.

<!-- clips: vue/reka-ui filtering mobile-cards editing grouping columns pivot accessibility -->

**Filtering**: filter the rows, then remove the filter by its chip

[![Reka UI data table: a filter narrows the rows to one person, and removing its chip brings them back](https://adapttable-media.orwamahmoud.com/vue/reka-ui/filtering-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/reka-ui/filtering/)

**Mobile cards**: rows become cards on a phone

[![Reka UI data table: a card is selected, and a search narrows the cards to one person](https://adapttable-media.orwamahmoud.com/vue/reka-ui/mobile-cards-v2.gif)](https://adapttable.orwamahmoud.com/vue/demo/reka-ui/mobile-cards/)

**Editing**: double-click a cell, change it, undo it

[![Reka UI data table: a budget and a name are edited in place, and both edits are undone](https://adapttable-media.orwamahmoud.com/vue/reka-ui/editing-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/reka-ui/editing/)

**Grouping**: fold the groups and change their order

[![Reka UI data table: a group of rows folds and opens, and the two grouped columns swap places](https://adapttable-media.orwamahmoud.com/vue/reka-ui/grouping-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/reka-ui/grouping/)

**Columns**: hide a column, show it again, drag another one wider

[![Reka UI data table: the Email column is hidden and shown from the column menu, and the Person column is dragged wider](https://adapttable-media.orwamahmoud.com/vue/reka-ui/columns-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/reka-ui/columns/)

**Pivot**: add a field to the rows, fold a group, remove the field

[![Reka UI data table: Role is added to the pivot's rows, one of its groups folds, and Role is removed](https://adapttable-media.orwamahmoud.com/vue/reka-ui/pivot-v1.gif)](https://adapttable.orwamahmoud.com/vue/demo/reka-ui/pivot/)

**Accessibility**: move through the cells with the arrow keys

[![Reka UI data table: the focus walks the cells while the page lists each screen reader announcement](https://adapttable-media.orwamahmoud.com/vue/reka-ui/accessibility-v2.gif)](https://adapttable.orwamahmoud.com/vue/demo/reka-ui/accessibility/)

<!-- /clips -->

## Features

- Feature composition with focused imports from individual feature entries
  and the `standardFeatures()` preset.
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

Each visible control uses Reka primitives. Browser fullscreen depends on browser
support; resize handles and header filters belong to desktop headers. Optional
writers, assistant surfaces and feature entries stay outside the base entry.
See the [Vue feature guide](https://adapttable.orwamahmoud.com/vue/features/#reka-ui-feature-entries)
for imports and preset composition.

## Row types and controlled state

Generic row types flow into column renderers, slots, row keys and update events.
Compose `selection({ selectedIds, onSelectionChange })`. A controlled host
can reject an update by leaving `selectedIds` unchanged, without the checkbox
showing an unaccepted state.

## Rendering and styling

Reka does not supply a table or card widget. The adapter deliberately uses the
binding's semantic table/card Chrome and fills its controls with real Reka
primitives. `DataTableSurfaceChrome` is an optional assembly helper. Applications
can use `useDataTableShell` from `@adapttable/vue/adapter` or the headless composables from `@adapttable/vue` and
render their own layout without this helper or this adapter.

The stylesheet provides CSS custom properties including `--at-reka-background`,
`--at-reka-border`, `--at-reka-text`, `--at-reka-muted` and `--at-reka-accent`.
`classNames` attaches custom classes to the corresponding semantic parts. Portal
surfaces have their own `at-reka-surface`, `at-reka-select-content` and
`at-reka-menu` classes, so theme overrides can also target content outside the
root table. RTL uses logical spacing and Reka's direction provider.

## Component mapping

- Selection and boolean fields: `CheckboxRoot` and `CheckboxIndicator`
- Choices: `SelectRoot`, `SelectTrigger`, `SelectContent` and related primitives
- Row action menus: `DropdownMenuRoot`, trigger, portal, content and items
- Filter popovers: non-modal `PopoverRoot`, `PopoverAnchor.reference`,
  `PopoverContent` and `PopoverPortal`
- Filter drawers: modal `DialogRoot`, content, title, overlay and portal
- Advanced-filter disclosure: controlled `CollapsibleRoot`, trigger and content
- Plain buttons and text inputs: Reka `Primitive` with their native tags

Reka has no separate Button or TextField widget. Native button and input
semantics remain intact. Overlays retain the library's portals, focus scopes,
keyboard handling and outside/Escape dismissal.

## Editing

Import `editing`, `rowEditing` or `batchEditing` from
`@adapttable/reka-ui/editing` and provide the host write callback. Text, number,
date and time editors use native Reka Primitive inputs; boolean editors use
CheckboxRoot. Single choices use Select, and multiple choices use Listbox.
The binding owns drafts, validation, cancellation, save state and focus return.
Row and batch changes are written only through their explicit Save controls.

## Navigation and status

`cellNavigation()` reuses the binding's keyboard and range controller;
`columnSelectionCheckbox()` adds real Reka checkboxes to the column headers.
`selectionStats()` and `statusBar()` share one localized statistics strip.
`findInTable({ button: true })` adds the optional search action and find bar.
These features are separate imports from their matching package subpaths.
Sparklines and host-owned row streams are available through `/sparkline` and
`/stream` without adding another table controller.

## Host-owned actions and exports

`bulkActions()` keeps writes behind the host's callbacks and confirmation
handler. `print()` calls the supplied print action. `exportCsv()` supports
current selection and server-built jobs, rendered with Reka Progress and
localized cancel, retry, download and dismiss controls.

PDF and XLSX writers are separate `/export-pdf` and `/export-xlsx` imports.
They reuse the binding's optional integrations; ordinary table and CSV imports
do not load those writer entry points.

## Attribute and ref ownership

Selection markers, classes, ARIA and DOM refs target the `CheckboxRoot` button.
The filter-checkbox styling marker belongs to its `Label` host; its inner
checkbox owns state and keyboard behavior.

Select markers, classes, labels and DOM refs belong to `SelectTrigger`, the
focusable combobox. Value, disabled state and form participation belong to
`SelectRoot`. Empty-string choices are encoded at the boundary because Reka
reserves an empty item value for clearing.

Refs use public `$el` forwarding. The external filter trigger is positioned via
the documented virtual-anchor API. Escape and Done restore it; pointer dismissal
keeps the new focus target. No private instance access or post-render attribute
patching is used.

## Column menus, saved views, and context actions

The `column-menu` and `saved-views` entries use Reka Popover with genuine
Primitive controls. The `context-menu` entry uses controlled ContextMenu
Root, Trigger, Portal, Content, Item, and Separator primitives. Its documented
trigger is mounted into the binding's zero-size coordinate anchor; Reka owns
menu focus and dismissal, while the binding owns opening gestures and restores
the invoking cell before running an action. Disabled actions remain announced
and cannot execute. Host callbacks continue to own writes.

## Commands, settings, grouping, and row moves

`commandPalette()` renders a Reka Dialog with Primitive input and option
controls. The Vue binding supplies command matching and navigation, including
announcing a disabled active command without executing it. `sidePanel()` uses
compound Reka Tabs; tab changes and closing remain controlled by the host.

`groupingPanel()` supplies Reka Select and Checkbox controls plus Primitive
grouping handles. `rowReorder()` renders a keyboard grip on desktop and move
buttons in mobile cards. Cross-group and tree destinations use DropdownMenu;
confirmation uses AlertDialog. Every accepted move is a request to the host,
which continues to own row data.

`standardFeatures()` composes the ordinary toolbar and navigation features.
Optional filters, saved views, grouping, and bulk actions can be supplied through
its options. Individual entry points remain available for smaller bundles.

## Optional assistant and pivot controls

The `assistant` entry provides `TableAssistant`, `AgentApproval`,
`tableAssistant()`, and `agentApproval()` using the binding's conversation and
approval contracts. Its sheet is a Reka Dialog, examples use DropdownMenu, and
speech language choices use Select. It does not import an AI transport or own
approval decisions. The `pivot` entry provides a controlled `PivotPanel` with
Reka Select and Primitive controls.

## Upstream

- [Reka documentation](https://reka-ui.com/docs/overview/introduction)
- [Composition](https://reka-ui.com/docs/guides/composition)
- [Reka source and MIT license](https://github.com/unovue/reka-ui)

## Documentation

[Getting started](https://adapttable.orwamahmoud.com/vue/getting-started/) · [API](https://adapttable.orwamahmoud.com/vue/api/) · [FAQ](https://adapttable.orwamahmoud.com/faq/)

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
