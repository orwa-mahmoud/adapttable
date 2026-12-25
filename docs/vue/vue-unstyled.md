# Unstyled Vue table

`@adapttable/vue-unstyled` draws AdaptTable's Vue binding with native HTML and
ships no theme. Style the parts with `classNames`, or with CSS that selects
their `data-adapttable-part` names.

## Install

```sh
pnpm add @adapttable/vue-unstyled vue@^3.5.0
```

With npm, write `npm install` in place of `pnpm add`. The kit installs its
matching binding and core. Peers: Vue `^3.5.0`. Node.js 22.12.0 or newer.

## Application setup

A table with filter drawers needs the kit's small stylesheet, which gives the
drawer its panel and its backdrop. Load it once from the client entry:

```ts
import "@adapttable/vue-unstyled/styles.css";
```

## A first table

```vue
<script setup lang="ts">
import { shallowRef } from "vue";
import { DataTable, type ColumnDef } from "@adapttable/vue-unstyled";
import { selection } from "@adapttable/vue-unstyled/selection";

interface Person {
  id: string;
  name: string;
  score: number;
}
const rows = shallowRef<readonly Person[]>([
  { id: "ada", name: "Ada", score: 10 },
]);
const selectedIds = shallowRef<string[]>([]);
function changeSelection(ids: string[]) {
  selectedIds.value = ids;
}
const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true },
  { key: "score", sortable: true },
];
const rowKey = (person: Person) => person.id;
</script>
<template>
  <DataTable
    :data="rows"
    :columns="columns"
    :row-key="rowKey"
    :url-sync="false"
    table-label="People"
    :features="[selection({ selectedIds, onSelectionChange: changeSelection })]"
  />
</template>
```

Import each feature from its own entry and add it to `features`. The
[Vue feature guide](./features.md) covers composition, and the
[package README](../../packages/vue/adapter-vue-unstyled/README.md) lists every
part, slot and entry.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/vue/demo/unstyled/).

<!-- kit-clips: vue/unstyled -->

## Try it

[Live demo](https://adapttable.orwamahmoud.com/vue/demo/unstyled/), with a page
for each feature.
