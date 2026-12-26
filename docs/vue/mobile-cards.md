# Responsive Vue tables and mobile cards

Render responsive Vue table cards with native controls, shared columns, editing, selection and RTL across every Vue kit.

Compose `cards()` and the table shows one card per row below `mobileBreakpoint`
(768px by default). `standardFeatures()` includes it. A table without the feature
is a table at every width, and scrolls sideways on a phone. Columns, selection and
query state are shared across both layouts.

```vue
<script setup lang="ts">
import { shallowRef } from "vue";
import { DataTable, type ColumnDef } from "@adapttable/vue-unstyled";
import { urlState } from "@adapttable/vue-unstyled/url-state";
import { cards } from "@adapttable/vue-unstyled/cards";

interface Person {
  id: string;
  name: string;
  score: number;
}
const rows = shallowRef<readonly Person[]>([
  { id: "ada", name: "Ada", score: 10 },
  { id: "grace", name: "Grace", score: 20 },
]);
const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true },
  { key: "score", sortable: true },
];
const rowKey = (row: Person) => row.id;
const features = [urlState({ key: "people" }), cards()];
</script>

<template>
  <DataTable
    :data="rows"
    :columns="columns"
    :row-key="rowKey"
    table-label="People"
    :mobile-breakpoint="768"
    locale="ar"
    dir="rtl"
    :features="features"
  />
</template>
```

Each adapter owns its card presentation and native controls. The built-in card
lists one field to a line, the label beside its value. The first column with
`mobileLabel: ""` is the card's title. A column renderer can supply the kit's
avatar, status badge or progress indicator; cards preserve that renderer instead
of converting it to plain text. Long values wrap, and a wide table puts several
cards on a line.

Sorting, filtering, selection, row actions and composed editing continue to use
the same models. With `paginationMode="auto"`, cards use infinite loading and
the desktop table uses pages. Set the pagination mode explicitly to keep it
independent of presentation.

## Keep horizontal scrolling on phones

Leave `cards()` out, or pick a layout yourself with `forceMobile`: `true` always
shows cards, `false` always shows the table.

Wide columns scroll inside the table. This presentation suits comparisons
across rows; cards suit reading and acting on individual records. The mobile
demo offers Automatic, Phone cards and Scrollable table choices without
remounting the table.

Use `locale` for translated labels and `dir` for reading direction; changing direction alone does not translate text. `classNames` exposes semantic card parts in the Unstyled adapter, where the host supplies appearance. Follow the chosen kit’s provider and stylesheet setup for styled adapters. See [getting started](./getting-started.md#choose-a-ui-kit) and [editing](./cell-editing.md).

## Custom card bodies

All thirteen kits accept the `card` slot. It replaces only the fields inside the
native card; selection, expansion, row actions and Save/Cancel remain owned by
the table. The context contains `row`, `index`, `selected`, `expanded`, and
`fields`. Each field provides its `column`, resolved `label`, and prepared
Vue `value`. Render that value to preserve the column's native cell and editor.

```vue
<script setup lang="ts">
import type { VNodeChild } from "vue";
import { DataTable, type ColumnDef } from "@adapttable/vue-unstyled";
import { cards } from "@adapttable/vue-unstyled/cards";

interface Person {
  id: string;
  name: string;
}
const rows: Person[] = [{ id: "ada", name: "Ada" }];
const columns: ColumnDef<Person>[] = [{ key: "name" }];
const rowKey = (row: Person) => row.id;
const FieldValue = (props: { value: VNodeChild }) => props.value;
const features = [cards()];
</script>

<template>
  <DataTable
    :data="rows"
    :columns="columns"
    :row-key="rowKey"
    :features="features"
  >
    <template #card="{ fields }">
      <div class="profile-fields">
        <div v-for="field in fields" :key="field.column.key">
          <strong v-if="field.label">{{ field.label }}</strong>
          <FieldValue :value="field.value" />
        </div>
      </div>
    </template>
  </DataTable>
</template>
```

Keep field keys stable and allow values to wrap. A custom body should render
each prepared value once; recreating raw values would bypass its editor.

## Editing and difficult states

Row drafts, selection, filters and expanded rows share the same state across
cards and tables. Viewport changes restore the active native editor and its
text selection when the editor inventory stays the same. Choosing a layout
button explicitly leaves focus on that button. A custom editor must attach its
provided focus ref to its native input to participate in focus management.

Use `:max-height="360"` (pixels) or `max-height="60vh"` to bound the scroll
body while keeping toolbar and pagination visible.

The mobile examples offer editing, custom bodies, bounded scrolling, paged or
infinite presentation, and empty/loading/error scenarios. Use `isLoading` with
empty `data` for initial loading, `isFetching` while retaining rows for refresh,
and `error` for a failed request. The host owns recovery and every saved edit.

To offer these cards at every width, compose `views()` and switch to its
`cards` mode; a layout of your own goes beside it as another mode. See
[custom layouts](./custom-layouts.md).

## Try the native adapters

Use the [live demo](/vue/demo/) or [Feature Lab](/vue/demo/all-options/) to switch all thirteen Vue kits. Dedicated kit examples show the same feature with each UI kit’s controls.
