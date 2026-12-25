# Vuestic UI table

`@adapttable/vuestic-ui` renders AdaptTable's Vue binding with Vuestic UI
components on Vuestic's own colour preset. The binding owns table state, feature
lifetimes and host-write callbacks; this kit supplies buttons, fields,
checkboxes, selects, radios, dropdowns, cards and modals.

## Availability and versions

This is a public package. Install `@adapttable/vuestic-ui` and its UI-kit peers
using [Get started with Vue](./getting-started.md#choose-a-ui-kit), then complete
the application setup below.

Peers: Vue `^3.5.0` and Vuestic UI `^1.10.3`. Node.js 22.12.0 or newer.

## Application setup

Install Vuestic UI's plugin, and load its stylesheet and the adapter's once:

```ts
import "vuestic-ui/dist/vuestic-ui.css";
import "@adapttable/vuestic-ui/styles.css";
import { createVuestic } from "vuestic-ui";
import { createApp } from "vue";
import App from "./App.vue";

createApp(App).use(createVuestic()).mount("#app");
```

Vuestic UI draws its own icons, such as a select's arrow, from the Material
Icons font. Load the font in the `<head>` of `index.html`:

```html
<link
  href="https://fonts.googleapis.com/icon?family=Material+Icons"
  rel="stylesheet"
/>
```

```vue
<script setup lang="ts">
import { DataTable, type ColumnInput } from "@adapttable/vuestic-ui";
import { filters } from "@adapttable/vuestic-ui/filters";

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

Every colour comes from Vuestic's `--va-*` properties, which `createVuestic()`
sets from the colour preset, so a host's colours and its dark preset restyle the
table and its overlays with the page. Vuestic UI's config holds no direction,
locale or size; pass `dir`, `locale` and `density` to `DataTable` to set them.
Popups, drawers and dialogs open on Vuestic's teleport layer,
`--va-z-index-teleport-overlay`, above the table's sticky header and pinned
cells.

## Kit components

| Component               | Entry points                 | Renders                                                 |
| ----------------------- | ---------------------------- | ------------------------------------------------------- |
| `VuesticEditableCell`   | `/editing`                   | A cell editor with Vuestic UI fields and selects.       |
| `VuesticRowEditActions` | `/editing`                   | Save and cancel buttons for a row in edit mode.         |
| `VuesticBatchEditBar`   | `/batch-editing`, `/editing` | The pending-changes bar with save and discard.          |
| `FilterField`           | `/filters`                   | A filter definition's field with Vuestic UI controls.   |
| `VuesticHeaderFilter`   | `/header-filters`            | A column header filter button and its Vuestic dropdown. |

## Controls

- Buttons: `VaButton`; fields: `VaInput` and `VaTextarea`
- Choices: `VaSelect`; checkboxes: `VaCheckbox`; density: `VaRadio`
- Menus: `VaDropdown` with `VaMenuItem`; popovers: `VaDropdown`
- Filters drawer, assistant sheet, confirmations and the command palette:
  `VaModal`
- Chips: `VaChip`; loading rows: `VaSkeleton`; busy marks: `VaProgressCircle`;
  export progress: `VaProgressBar`

Vuestic UI's fields render their native input on the server without
fall-through attributes; the table names each native input once it mounts.
Checkbox parts sit on the `VaCheckbox` host around its input, and a select's
part sits on its focusable combobox.

The [Vue feature guide](./features.md#styled-adapter-feature-entries) lists the
feature entries and preset composition.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/vue/demo/vuestic-ui/).

<!-- kit-clips: vue/vuestic-ui -->
