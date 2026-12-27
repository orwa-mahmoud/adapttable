# Ark UI Vue table

`@adapttable/vue-ark-ui` is a Vue data table with accessible Ark UI controls and
a compact, neutral theme. AdaptTable owns the data models and interactions; the
host owns the data. Ark UI provides real selection, choices, popovers, dialogs,
menus and tabs.

## Availability and versions

This is a public package. Install `@adapttable/vue-ark-ui` and its UI-kit peers
using [Get started with Vue](./getting-started.md#choose-a-ui-kit), then complete
the application setup below.

Peers: Vue `^3.5.0` and Ark UI `^5.40.3`. Node.js 22.12.0 or newer.

## Application setup

Load the kit's stylesheet once:

```vue
<script setup lang="ts">
import { DataTable, type ColumnInput } from "@adapttable/vue-ark-ui";
import { filters } from "@adapttable/vue-ark-ui/filters";
import "@adapttable/vue-ark-ui/styles.css";

interface Person {
  id: string;
  name: string;
  team: string;
}

const rows: Person[] = [{ id: "ada", name: "Ada", team: "Engineering" }];
const columns: readonly ColumnInput<Person>[] = [
  { key: "name", sortable: true },
  { key: "team" },
];
const features = [filters<Person>([{ key: "name", type: "text" }])];
</script>

<template>
  <DataTable
    :data="rows"
    :columns="columns"
    :features="features"
    :row-key="(row) => row.id"
  />
</template>
```

Ark UI reads direction and language from its `LocaleProvider`. A table inside
one takes its direction and language from that provider.

## Kit components

| Component        | Entry points                 | Renders                                                   |
| ---------------- | ---------------------------- | --------------------------------------------------------- |
| `EditableCell`   | `/editing`                   | A cell editor with Ark UI fields, selects and checkboxes. |
| `RowEditActions` | `/editing`                   | Save and cancel buttons for a row in edit mode.           |
| `BatchEditBar`   | `/batch-editing`, `/editing` | The pending-changes bar with save and discard.            |
| `FilterField`    | `/filters`                   | A filter definition's field with Ark UI controls.         |
| `HeaderFilter`   | `/header-filters`            | A column header filter button and its Ark UI popover.     |

## Controls and styling

Ark UI does not supply a table or card widget, so the kit uses the binding's
semantic table and card Chrome and fills its controls with Ark UI parts:

- Selection and Boolean fields: `Checkbox.Root`, `Control`, `Indicator` and
  `HiddenInput`.
- Choices: `Select.Root`, `Trigger`, `Positioner`, `Content` and `Item`; multi-value
  cell editors: `Listbox`.
- Density: `RadioGroup`. Side panel tabs: `Tabs`.
- Row action, row move and context menus: `Menu`.
- Filter popovers and managed panels: a non-modal `Popover`; filter drawers,
  the command palette, the assistant and confirmations: a modal `Dialog`.
- Plain buttons and text inputs: Ark's `ark.button` element factory and
  `Field.Input`.

The stylesheet provides custom properties including
`--adapttable-ark-ui-background`, `--adapttable-ark-ui-border`,
`--adapttable-ark-ui-text`, `--adapttable-ark-ui-muted` and
`--adapttable-ark-ui-accent`. Portal surfaces carry `adapttable-ark-ui-surface`,
`adapttable-ark-ui-select-content` and `adapttable-ark-ui-menu` classes so
overrides, including a dark theme, reach content outside the table root. RTL
uses logical spacing and Ark's locale direction.

The [Vue feature guide](./features.md#styled-adapter-feature-entries) lists the
feature entries and preset composition.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/vue/demo/ark-ui/).

<!-- kit-clips: vue/ark-ui -->
