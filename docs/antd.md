# Ant Design React data table

`@adapttable/antd` draws AdaptTable with Ant Design's own components: `Table`,
`Card`, `Popover`, `Drawer`, `Checkbox` and `Select`. It drives antd's `Table`
from one data source, in the browser or on a server.

## Install

```bash
pnpm add @adapttable/antd @adapttable/core antd
```

With npm, write `npm install` in place of `pnpm add`. It works with
Ant Design 6, with React 18 or 19.

## Application setup

The table works without a provider. Add `ConfigProvider` for a theme or a
locale:

```tsx
import { ConfigProvider } from "antd";

<ConfigProvider>
  <App />
</ConfigProvider>;
```

## A first table

```tsx
import { DataTable, type ColumnDef } from "@adapttable/antd";
import { filters } from "@adapttable/antd/filters";
import { selection } from "@adapttable/antd/selection";

interface Person {
  id: string;
  name: string;
  team: string;
}

const PEOPLE: Person[] = [
  { id: "1", name: "Ada Lovelace", team: "Core" },
  { id: "2", name: "Grace Hopper", team: "Data" },
];

const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true },
  { key: "team", filter: { type: "select", options: "auto" } },
];

const features = [filters<Person>([]), selection()];

export function PeopleTable() {
  return (
    <DataTable
      data={PEOPLE}
      columns={columns}
      rowKey={(person) => person.id}
      features={features}
    />
  );
}
```

Search, sorting, pages, URL state and the phone layout are built in. Filters,
selection and every other feature are imports you add to `features`:
[feature composition](./features.md) explains how. For rows that come from a
server, see [data tiers](./data-tiers.md).

## Theme, direction and phones

- Dark mode follows antd's `theme.darkAlgorithm`.
- Set `direction="rtl"` on `ConfigProvider` and `dir="rtl"` on the table for a
  right-to-left page.
- Below the mobile breakpoint each row is an antd `Card`.
- `slots` replaces the skeleton and the empty state, and `size` and `bordered`
  reach antd's `Table`.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/react/demo/antd/).

<!-- kit-clips: react/antd -->

## Try it

- [Live demo](https://adapttable.orwamahmoud.com/react/demo/antd/), with a page for each feature.
- [Starter project on StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/antd).
