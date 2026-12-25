# Base UI React data table

`@adapttable/base-ui` draws AdaptTable over Base UI's unstyled components:
`Popover`, `Drawer`, `Select`, `Checkbox`, `Input` and `Tooltip`. It adds a small
neutral stylesheet that you can restyle part by part.

## Install

```bash
pnpm add @adapttable/base-ui @adapttable/core @base-ui/react
```

With npm, write `npm install` in place of `pnpm add`. It works with
Base UI 1.6 or newer, with React 18 or 19.

## Application setup

There is no provider to add. The table adds its stylesheet to the page when it
loads. An application that loads its CSS from files can import the same rules
once:

```ts
import "@adapttable/base-ui/styles.css";
```

## A first table

```tsx
import { DataTable, type ColumnDef } from "@adapttable/base-ui";
import { filters } from "@adapttable/base-ui/filters";
import { selection } from "@adapttable/base-ui/selection";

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

- Dark mode follows your theme tokens.
- `dir="rtl"` on the table mirrors its layout, its drawers and its icons.
- Below the mobile breakpoint each row is a card.
- `slots` replaces the skeleton and the empty state, and every part has a
  `data-adapttable-part` name for your CSS.

## Every feature, recorded

Each clip is this kit's own table, recorded on its [demo pages](https://adapttable.orwamahmoud.com/react/demo/base-ui/).

<!-- kit-clips: react/base-ui -->

## Try it

- [Live demo](https://adapttable.orwamahmoud.com/react/demo/base-ui/), with a page for each feature.
- [Starter project on StackBlitz](https://stackblitz.com/github/orwa-mahmoud/adapttable/tree/main/starters/base-ui).
