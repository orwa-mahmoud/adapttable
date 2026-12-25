# BootstrapVue Next table

`@adapttable/bootstrap-vue-next` renders AdaptTable's Vue binding with
BootstrapVue Next components on Bootstrap's own theme variables. The binding
owns table state, feature lifetimes and host-write callbacks; this kit supplies
buttons, fields, checkboxes, selects, dropdowns, popovers, offcanvas drawers and
modals.

## Availability and versions

This is a public package. Install `@adapttable/bootstrap-vue-next` and its
UI-kit peers using [Get started with Vue](./getting-started.md#choose-a-ui-kit),
then complete the application setup below.

Peers: Vue `^3.5.13`, BootstrapVue Next `^1.5.0` and Bootstrap `^5.3.0`.
Node.js 22.12.0 or newer. A table needs no router.

## Application setup

Load Bootstrap's stylesheet, BootstrapVue Next's and the kit's once, and install
BootstrapVue Next:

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
import { DataTable, type ColumnInput } from "@adapttable/bootstrap-vue-next";
import { filters } from "@adapttable/bootstrap-vue-next/filters";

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

Every colour, radius and font comes from Bootstrap's `--bs-*` variables, so a
host theme and `data-bs-theme="dark"` restyle the table and its overlays with
the page. Bootstrap reads direction from the page; pass `dir`, `locale` and
`density` to `DataTable` to set them for the table.

## Kit components

| Component           | Entry points                 | Renders                                                      |
| ------------------- | ---------------------------- | ------------------------------------------------------------ |
| `BvnEditableCell`   | `/editing`                   | A cell editor with BootstrapVue Next fields and selects.     |
| `BvnRowEditActions` | `/editing`                   | Save and cancel buttons for a row in edit mode.              |
| `BvnBatchEditBar`   | `/batch-editing`, `/editing` | The pending-changes bar with save and discard.               |
| `FilterField`       | `/filters`                   | A filter definition's field with BootstrapVue Next controls. |
| `BvnHeaderFilter`   | `/header-filters`            | A column header filter button and its BootstrapVue popover.  |

## Controls

- Buttons: `BButton`; fields: `BFormInput` and `BFormTextarea`
- Choices: `BFormSelect`, a native select; checkboxes: `BFormCheckbox`
- Density: `BFormRadioGroup` of button radios
- Menus: `BDropdown` with `BDropdownItemButton`
- Popovers: `BPopover`; filters drawer and assistant sheet: `BOffcanvas`
- Confirmations and the command palette: `BModal`
- Chips: `BBadge`; loading rows: `BPlaceholder`; export progress: `BProgress`

The [Vue feature guide](./features.md#styled-adapter-feature-entries) lists the
feature entries and preset composition.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/vue/demo/bootstrap-vue-next/).

<!-- kit-clips: vue/bootstrap-vue-next -->
